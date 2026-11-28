"""Vista previa 3D del diorama con la MISMA proyección afín de partitura.tsx (pose de reposo).
Uso: python3 -I diorama_previa.py paths.json salida.svg W H [rx ry]"""
import json, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from construir import km
D = json.load(open(sys.argv[1])); W, H = int(sys.argv[3]), int(sys.argv[4])
RX, RY, RZ = (float(sys.argv[5]), float(sys.argv[6]), -4) if len(sys.argv) > 6 else (35, -8, -4)
E, Z = D["estado"], D["zm"]
G = 16            # grosor de las placas (unidades de plano)
# --- escena en coordenadas de plano: estado a escala 0.62 atrás-izquierda; lupa escala 1 adelante-derecha, levantada
DISP = os.environ.get("DISPOSICION", "lupa_izq")
if DISP == "lupa_der":
    EST = {"X0": 0, "Y0": 0, "s": 0.62, "z": 0}; LUP = {"X0": 760, "Y0": 120, "s": 1.0, "z": 70}
else:  # lupa adelante-izquierda, estado atrás-derecha: el recuadro (SO del estado) queda junto a la lupa
    EST = {"X0": 1060, "Y0": -330, "s": 0.62, "z": 0}; LUP = {"X0": 0, "Y0": 0, "s": 1.0, "z": 40}
ZW, ZH = Z["vista"]["W"], Z["vista"]["H"]

def proyector(rx, ry, rz, k, ox, oy):
    rx, ry, rz = map(math.radians, (rx, ry, rz))
    sx, cx, sy, cy, sz, cz = math.sin(rx), math.cos(rx), math.sin(ry), math.cos(ry), math.sin(rz), math.cos(rz)
    a1 = cz*cy + sz*sx*sy; a2 = -sz*cy + cz*sx*sy; a3 = cx*sy
    b1 = sz*cx; b2 = cz*cx; b3 = -sx
    p = lambda x, y, z: (ox + k*(a1*x + a2*y + a3*z), oy + k*(b1*x + b2*y + b3*z))
    m = lambda L, zz: (k*a1*L["s"], k*b1*L["s"], k*a2*L["s"], k*b2*L["s"], *p(L["X0"], L["Y0"], zz))
    return p, m

def pts_estado():
    import re
    nums = [float(v) for v in re.findall(r"-?\d+\.?\d*", E["contorno"])]
    out = []; x = y = 0
    toks = re.findall(r"[Ml]|-?\d+\.?\d*", E["contorno"])
    i = 0; cmd = None
    while i < len(toks):
        if toks[i] in "Ml": cmd = toks[i]; i += 1; continue
        a, b = float(toks[i]), float(toks[i+1]); i += 2
        if cmd == "M": x, y = a, b
        else: x += a; y += b
        out.append((x, y))
    return out
CONT = pts_estado()

def plano(L, u, v): return (L["X0"] + L["s"]*u, L["Y0"] + L["s"]*v)

base_p, _ = proyector(RX, RY, RZ, 1, 0, 0)
q = []
for (u, v) in CONT[::10]:
    X, Y = plano(EST, u, v)
    for z in (0, G): q.append(base_p(X, Y, z))
for u, v in ((0, 0), (ZW, 0), (ZW, ZH), (0, ZH)):
    X, Y = plano(LUP, u, v)
    for z in (LUP["z"], LUP["z"] + G + 130): q.append(base_p(X, Y, z))
mnx, mxx = min(a for a, _ in q), max(a for a, _ in q); mny, mxy = min(b for _, b in q), max(b for _, b in q)
k = min(W/(mxx-mnx), H/(mxy-mny)) * 0.97
ox = (W - (mxx-mnx)*k)/2 - mnx*k; oy = (H - (mxy-mny)*k)/2 - mny*k
P, M = proyector(RX, RY, RZ, k, ox, oy)
mat = lambda t: "matrix(" + " ".join(f"{v:.4f}" for v in t) + ")"

SEDES = {"SEJUVE*": (20.6200, -100.4100), "Registro Civil*": (20.5931, -100.3920), "CEA*": (20.5740, -100.3670),
         "Finanzas*": (20.7000, -100.4470), "Directorio*": (20.5380, -100.4430)}
def sede_lupa(la, lo):
    v = Z["vista"]; kx, ky = km(la, lo); return (v["ox"] + kx*v["esc"], v["oy"] - ky*v["esc"])
def P3(L, u, v, z): X, Y = plano(L, u, v); return P(X, Y, z)
f = lambda pt: f"{pt[0]:.1f},{pt[1]:.1f}"

o = [f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{W}" viewBox="0 {-(W-H)/2} {W} {W}" font-family="Helvetica"><rect y="{-(W-H)/2}" width="{W}" height="{W}" fill="#888"/>',
     f'<rect width="{W}" height="{H}" fill="#efede8"/>',
     f'<defs><path id="c" d="{E["contorno"]}"/><path id="u" d="{Z["urbano"]}" fill-rule="evenodd"/></defs>']
# placa estado: sombra, canto (pila de copias), cara
o.append(f'<use xlink:href="#c" transform="{mat(M({**EST, "X0": EST["X0"]+14, "Y0": EST["Y0"]+12}, 0))}" fill="#000" fill-opacity="0.07"/>')
for i in range(7):
    o.append(f'<use xlink:href="#c" transform="{mat(M(EST, EST["z"] + G*i/6))}" fill="#cfcac0" stroke="#cfcac0" stroke-width="3" vector-effect="non-scaling-stroke"/>')
o.append(f'<g transform="{mat(M(EST, EST["z"]+G))}"><use xlink:href="#c" fill="#fff" stroke="#bdb6a8" stroke-width="1.2" vector-effect="non-scaling-stroke"/>'
         f'<path d="{E["limites"]}" fill="none" stroke="#d8d2c6" stroke-width="1" vector-effect="non-scaling-stroke"/></g>')
(a, b) = E["caja_zm"]
box = [(a[0], b[1]), (b[0], b[1]), (b[0], a[1]), (a[0], a[1])]
o.append(f'<polygon points="{" ".join(f(P3(EST, u, v, G)) for u, v in box)}" fill="#1f4e79" fill-opacity="0.12" stroke="#1f4e79" stroke-width="1.5"/>')
o.append(f'<text x="{P3(EST, 500, 520, G)[0]:.0f}" y="{P3(EST, 500, 520, G)[1]:.0f}" font-size="{max(12, k*30):.0f}" fill="#8a8377" text-anchor="middle" font-weight="600" letter-spacing="2">QUERÉTARO</text>')
# lupa: rayos, sombra, canto, cara
lc = [(0, 0), (ZW, 0), (ZW, ZH), (0, ZH)]
for (u, v), (bu, bv) in zip(lc, box):
    o.append(f'<line x1="{P3(EST, bu, bv, G)[0]:.1f}" y1="{P3(EST, bu, bv, G)[1]:.1f}" x2="{P3(LUP, u, v, LUP["z"])[0]:.1f}" y2="{P3(LUP, u, v, LUP["z"])[1]:.1f}" stroke="#1f4e79" stroke-opacity="0.25" stroke-dasharray="4 5"/>')
o.append(f'<polygon points="{" ".join(f(P3({**LUP, "X0": LUP["X0"]+20, "Y0": LUP["Y0"]+16}, u, v, 0)) for u, v in lc)}" fill="#000" fill-opacity="0.08"/>')
fr = [P3(LUP, 0, ZH, LUP["z"]+G), P3(LUP, ZW, ZH, LUP["z"]+G), P3(LUP, ZW, ZH, LUP["z"]), P3(LUP, 0, ZH, LUP["z"])]
ld = [P3(LUP, ZW, 0, LUP["z"]+G), P3(LUP, ZW, ZH, LUP["z"]+G), P3(LUP, ZW, ZH, LUP["z"]), P3(LUP, ZW, 0, LUP["z"])]
o.append(f'<polygon points="{" ".join(map(f, fr))}" fill="#cfcac0"/><polygon points="{" ".join(map(f, ld))}" fill="#bdb6a8"/>')
o.append(f'<g transform="{mat(M(LUP, LUP["z"]+G))}"><rect width="{ZW}" height="{ZH}" fill="#fff" stroke="#bdb6a8" vector-effect="non-scaling-stroke"/>'
         f'<use xlink:href="#u" fill="#e6e0d3"/><path d="{Z["limites"]}" fill="none" stroke="#c9c2b4" stroke-width="1" vector-effect="non-scaling-stroke"/>'
         f'<path d="{Z["borde_estatal"]}" fill="none" stroke="#8a8377" stroke-width="2" vector-effect="non-scaling-stroke"/></g>')
# sedes y saltos (sobre la lupa)
zt = LUP["z"] + G
S = {n: sede_lupa(*c) for n, c in SEDES.items()}
def arco(A, B, s1=1.0, sombra=False):
    d = math.dist(A, B) or 1; Hh = 60 + 0.45*d
    bul = float(os.environ.get("COMBA", "0")) * d   # comba lateral en el plano, siempre hacia la derecha del trayecto
    nx, ny = (B[1]-A[1])/d, -(B[0]-A[0])/d
    out = []
    for i in range(29):
        s = i/28*s1; c = bul*4*s*(1-s); u = A[0] + (B[0]-A[0])*s + nx*c; v = A[1] + (B[1]-A[1])*s + ny*c
        out.append(P3(LUP, u, v, zt + (0 if sombra else Hh*4*s*(1-s))))
    return out
src = S["SEJUVE*"]
for n, dst in (("Registro Civil*", 1.0), ("CEA*", 0.7), ("Finanzas*", 1.0)):
    A, B = src, S[n]
    bloq = n == "Finanzas*"
    if bloq:  # se queda en el canto de un muro antes del destino
        B = (A[0] + (B[0]-A[0])*0.86, A[1] + (B[1]-A[1])*0.86)
    o.append(f'<polyline points="{" ".join(map(f, arco(A, B, dst, True)))}" fill="none" stroke="#000" stroke-opacity="0.15" stroke-width="5" stroke-linecap="round"/>')
    col = "#c0392b" if bloq else "#1f4e79"
    o.append(f'<polyline points="{" ".join(map(f, arco(A, B, dst)))}" fill="none" stroke="{col}" stroke-width="4" stroke-linecap="round"/>')
    if bloq:
        nx, ny = B[0]-A[0], B[1]-A[1]; L = math.hypot(nx, ny); px, py = -ny/L*40, nx/L*40
        wall = [P3(LUP, B[0]-px, B[1]-py, zt), P3(LUP, B[0]+px, B[1]+py, zt), P3(LUP, B[0]+px, B[1]+py, zt+60), P3(LUP, B[0]-px, B[1]-py, zt+60)]
        o.append(f'<polygon points="{" ".join(map(f, wall))}" fill="#c0392b" fill-opacity="0.85"/>')
fs = max(11, round(k*26))
for n, (u, v) in S.items():
    b0 = P3(LUP, u, v, zt); top = P3(LUP, u, v, zt + 34)
    o.append(f'<ellipse cx="{b0[0]:.1f}" cy="{b0[1]:.1f}" rx="{9*k*1.4:.1f}" ry="{5*k*1.4:.1f}" fill="#000" fill-opacity="0.18"/>')
    o.append(f'<line x1="{b0[0]:.1f}" y1="{b0[1]:.1f}" x2="{top[0]:.1f}" y2="{top[1]:.1f}" stroke="#2b2b2b" stroke-width="2"/>')
    o.append(f'<circle cx="{top[0]:.1f}" cy="{top[1]:.1f}" r="{max(4, 10*k):.1f}" fill="{"#1f4e79" if n.startswith("SEJUVE") else "#2b2b2b"}" stroke="#fff" stroke-width="2"/>')
    o.append(f'<text x="{top[0]+12:.0f}" y="{top[1]-8:.0f}" font-size="{fs}" font-weight="650" fill="#222" stroke="#efede8" stroke-width="4" paint-order="stroke">{n}</text>')
o.append(f'<text x="{W-8}" y="{H-8}" font-size="11" text-anchor="end" fill="#8a8377">Fuente: INEGI, Marco Geoestadístico, diciembre de 2025 (límites simplificados)</text>')
o.append(f'<text x="8" y="16" font-size="11" fill="#c0392b">{W}x{H} · rx {RX} ry {RY} · k {k:.3f} · {k*Z["vista"]["esc"]:.1f} px/km en lupa · {k*EST["s"]*E["vista"]["esc"]:.1f} px/km en estado · sedes ILUSTRATIVAS</text>')
o.append("</svg>")
open(sys.argv[2], "w").write("".join(o))
print(f"k={k:.3f}, px/km lupa={k*Z['vista']['esc']:.1f}, px/km estado={k*EST['s']*E['vista']['esc']:.1f}")
