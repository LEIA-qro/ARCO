"""SVG de prueba plano: vista estado y lupa ZM lado a lado, con sedes ILUSTRATIVAS."""
import json, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from construir import km
d = json.load(open(sys.argv[1])); E, Z = d["estado"], d["zm"]
SEDES = {"Centro Histórico": (20.5931, -100.3920), "Centro Sur": (20.5740, -100.3670), "Av. 5 de Febrero": (20.6200, -100.4100),
         "Juriquilla": (20.7000, -100.4470), "El Pueblito": (20.5380, -100.4430), "San Juan del Río": (20.3889, -99.9961), "Jalpan": (21.2170, -99.4730)}
def p(v, la, lo):
    kx, ky = km(la, lo); return v["ox"] + kx * v["esc"], v["oy"] - ky * v["esc"]
ve, vz = E["vista"], Z["vista"]
W = ve["W"] + 60 + vz["W"]; H = max(ve["H"], vz["H"])
o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><rect width="100%" height="100%" fill="#f4f2ee"/>']
o.append(f'<path d="{E["contorno"]}" fill="#fff" stroke="#333" stroke-width="2.5"/>')
o.append(f'<path d="{E["limites"]}" fill="none" stroke="#999" stroke-width="1"/>')
for m in E["municipios"]:
    o.append(f'<text x="{m["centroide"][0]}" y="{m["centroide"][1]}" font-size="16" text-anchor="middle" font-family="Helvetica" fill="#555">{m["nombre"]}</text>')
(a, b) = E["caja_zm"]; o.append(f'<rect x="{a[0]}" y="{b[1]}" width="{b[0]-a[0]}" height="{a[1]-b[1]}" fill="none" stroke="#c33" stroke-width="2"/>')
for n, (la, lo) in SEDES.items():
    x, y = p(ve, la, lo); o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="#06c"/>')
o.append(f'<g transform="translate({ve["W"]+60} 0)"><rect width="{vz["W"]}" height="{vz["H"]}" fill="#fff" stroke="#c33" stroke-width="3"/>')
o.append(f'<path d="{Z["urbano"]}" fill="#e3ddd0" fill-rule="evenodd"/>'); o.append(f'<path d="{Z["borde_estatal"]}" fill="none" stroke="#333" stroke-width="3"/><path d="{Z["limites"]}" fill="none" stroke="#999" stroke-width="1.5"/>')
for m in Z["municipios"]:
    o.append(f'<text x="{m["ancla"][0]}" y="{m["ancla"][1]}" font-size="22" text-anchor="middle" font-family="Helvetica" fill="#777">{m["nombre"]}</text>')
pts = []
for n, (la, lo) in SEDES.items():
    x, y = p(vz, la, lo)
    if 0 <= x <= vz["W"] and 0 <= y <= vz["H"]:
        pts.append((n, x, y)); o.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="9" fill="#06c"/><text x="{x+14:.1f}" y="{y+7:.1f}" font-size="22" font-family="Helvetica">{n}</text>')
o.append('</g></svg>')
open(sys.argv[2], "w").write("".join(o))
for i in range(len(pts)):
    for j in range(i + 1, len(pts)):
        print(f"{pts[i][0]} – {pts[j][0]}: {math.dist(pts[i][1:], pts[j][1:]):.0f} u lupa")
