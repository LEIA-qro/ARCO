"""Simplifica y proyecta Querétaro. Uso:
python3 -I construir.py <mgem.json> <dir_salida> [tol_estado] [tol_zm]"""
import json, sys, math, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from topologia import cargar, arcos

R = 6371.0088                      # radio medio terrestre, km
LAT0, LON0 = 20.8425, -99.82       # centro del estado (punto medio de su caja)
COS0 = math.cos(math.radians(LAT0))
KM_GRADO = R * math.pi / 180       # 111.195 km por grado de latitud

def km(lat, lon):
    """equirectangular con paralelo estándar LAT0: (km al este, km al norte) desde el centro"""
    return ((lon - LON0) * COS0 * KM_GRADO, (lat - LAT0) * KM_GRADO)

# vista "estado": viewBox 0 0 1000 H, 1 km = ESC px
VISTAS = {
    "estado": {"esc": 5.6, "w": 1000},
    # zona metropolitana (lupa): caja en grados
    "zm": {"caja": (-100.52, 20.50, -100.24, 20.75), "w": 1000},
}

def vista_estado(pts_km):
    xs = [p[0] for p in pts_km]; ys = [p[1] for p in pts_km]
    esc = VISTAS["estado"]["esc"]; W = 1000
    cx = (min(xs) + max(xs)) / 2; cy = (min(ys) + max(ys)) / 2
    H = math.ceil((max(ys) - min(ys)) * esc + 2 * 24)
    return {"esc": esc, "ox": W / 2 - cx * esc, "oy": H / 2 + cy * esc, "W": W, "H": H}

def vista_zm():
    lo0, la0, lo1, la1 = VISTAS["zm"]["caja"]
    a = km(la0, lo0); b = km(la1, lo1)
    W = 1000; esc = W / (b[0] - a[0]); H = round((b[1] - a[1]) * esc)
    return {"esc": esc, "ox": -a[0] * esc, "oy": b[1] * esc, "W": W, "H": H}

def xy(v, p):  # km -> viewBox
    return (v["ox"] + p[0] * v["esc"], v["oy"] - p[1] * v["esc"])

def dp(pts, tol):
    if len(pts) < 3: return pts[:]
    if pts[0] == pts[-1]:  # arco cerrado: partir en el punto más lejano
        k = max(range(len(pts)), key=lambda i: math.dist(pts[0], pts[i]))
        return dp(pts[:k + 1], tol)[:-1] + dp(pts[k:], tol)
    keep = [False] * len(pts); keep[0] = keep[-1] = True
    pila = [(0, len(pts) - 1)]
    while pila:
        i, j = pila.pop()
        (x1, y1), (x2, y2) = pts[i], pts[j]
        dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy) or 1e-12
        mx, mk = -1, -1
        for k in range(i + 1, j):
            d = abs(dy * (pts[k][0] - x1) - dx * (pts[k][1] - y1)) / L
            if d > mx: mx, mk = d, k
        if mx > tol:
            keep[mk] = True; pila += [(i, mk), (mk, j)]
    return [p for p, k in zip(pts, keep) if k]

def fmt(n):
    s = f"{n:.1f}"
    return s[:-2] if s.endswith(".0") else s

def path_d(seqs, cerrar):
    out = []
    for s in seqs:
        if len(s) < 2: continue
        q = [(fmt(x), fmt(y)) for x, y in s]
        d = f"M{q[0][0]} {q[0][1]}"
        px, py = s[0]
        for (x, y) in s[1:]:
            d += f"l{fmt(x - px)} {fmt(y - py)}"
            px, py = x, y
        out.append(d + ("z" if cerrar else ""))
    return "".join(out)

def redondear(s):  # cuantiza a 0.1 para que la suma relativa no derive
    return [(round(x, 1), round(y, 1)) for x, y in s]

def anillo(refs, simp):
    r = []
    for idx, inv in refs:
        s = simp[idx][::-1] if inv else simp[idx]
        r += s if not r else s[1:]
    return r[:-1] if r and r[0] == r[-1] else r

def area_centroide(r):
    A = cx = cy = 0
    for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]):
        c = x1 * y2 - x2 * y1; A += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c
    A /= 2
    return A, (cx / (6 * A), cy / (6 * A))

def dentro(p, r):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in zip(r, r[1:] + r[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

def recorte_seg(p, q, caja):  # Liang-Barsky
    x0, y0, x1, y1 = caja; dx, dy = q[0] - p[0], q[1] - p[1]
    t0, t1 = 0.0, 1.0
    for pp, qq in ((-dx, p[0] - x0), (dx, x1 - p[0]), (-dy, p[1] - y0), (dy, y1 - p[1])):
        if pp == 0:
            if qq < 0: return None
        else:
            t = qq / pp
            if pp < 0: t0 = max(t0, t)
            else: t1 = min(t1, t)
    if t0 > t1: return None
    return (p[0] + t0 * dx, p[1] + t0 * dy), (p[0] + t1 * dx, p[1] + t1 * dy)

def recortar(seq, caja):
    out, cur = [], []
    for a, b in zip(seq, seq[1:]):
        s = recorte_seg(a, b, caja)
        if s is None:
            if len(cur) > 1: out.append(cur)
            cur = []; continue
        if not cur or math.dist(cur[-1], s[0]) > 1e-9:
            if len(cur) > 1: out.append(cur)
            cur = [s[0]]
        cur.append(s[1])
        if s[1] != b:
            out.append(cur); cur = []
    if len(cur) > 1: out.append(cur)
    return out

def recortar_pol(r, caja):
    x0, y0, x1, y1 = caja
    for den, lim in ((lambda p: p[0] >= x0, lambda a, b: (x0, a[1] + (b[1]-a[1])*(x0-a[0])/(b[0]-a[0]))),
                     (lambda p: p[0] <= x1, lambda a, b: (x1, a[1] + (b[1]-a[1])*(x1-a[0])/(b[0]-a[0]))),
                     (lambda p: p[1] >= y0, lambda a, b: (a[0] + (b[0]-a[0])*(y0-a[1])/(b[1]-a[1]), y0)),
                     (lambda p: p[1] <= y1, lambda a, b: (a[0] + (b[0]-a[0])*(y1-a[1])/(b[1]-a[1]), y1))):
        if not r: return []
        out = []
        for a, b in zip(r, r[1:] + r[:1]):
            if den(b):
                if not den(a): out.append(lim(a, b))
                out.append(b)
            elif den(a): out.append(lim(a, b))
        r = out
    return r

def cargar_urbano(fs):
    out = []
    for f in fs:
        for ft in json.load(open(f))["features"]:
            if ft["properties"].get("ambito") != "URBANO": continue
            g = ft["geometry"]; polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
            for pl in polys:
                for k, ring in enumerate(pl):
                    out.append({"nombre": ft["properties"]["nom_loc"], "cvegeo": ft["properties"]["cvegeo"], "hueco": k > 0,
                                "pob": int(ft["properties"].get("pob_total") or 0), "ring": [tuple(q[:2]) for q in ring[:-1]]})
    return out

def main():
    src, dst = sys.argv[1], sys.argv[2]
    tol_e = float(sys.argv[3]) if len(sys.argv) > 3 else 0.6
    tol_z = float(sys.argv[4]) if len(sys.argv) > 4 else 0.8
    urb = cargar_urbano(sys.argv[5:])
    mun = cargar(src)
    lista, refs, _ = arcos(mun)
    allkm = [km(la, lo) for _, r in mun for lo, la in r]
    ve = vista_estado(allkm); vz = vista_zm()
    # --- vista estado
    arc_xy = [[xy(ve, km(la, lo)) for lo, la in a["pts"]] for a in lista]
    simp = [redondear(dp(s, tol_e)) for s in arc_xy]
    exteriores = [i for i, a in enumerate(lista) if len(a["anillos"]) == 1]
    internos = [i for i, a in enumerate(lista) if len(a["anillos"]) == 2]
    # contorno: encadenar los arcos exteriores en orden siguiendo anillos
    ext_ring = encadenar([simp[i] for i in exteriores])
    municipios = []
    for (props, _), rr in zip(mun, refs):
        r = anillo(rr, simp)
        A, c = area_centroide(r)
        if not dentro(c, r):
            c = min(r, key=lambda p: math.dist(p, c))
        municipios.append({"cvegeo": props["cvegeo"], "nombre": props["nomgeo"], "d": path_d([r], True),
                           "centroide": [round(c[0], 1), round(c[1], 1)], "area_km2": round(abs(A) / ve["esc"] ** 2, 1)})
    contorno = path_d([ext_ring], True)
    lim = path_d([simp[i] for i in internos], False)
    # --- vista zm (lupa): arcos con tolerancia propia, recortados a la caja
    arc_z = [[xy(vz, km(la, lo)) for lo, la in a["pts"]] for a in lista]
    caja = (0, 0, vz["W"], vz["H"])
    zl_int, zl_ext = [], []
    for i, s in enumerate(arc_z):
        sd = dp(s, tol_z)
        for tr in recortar(sd, caja):
            (zl_ext if len(lista[i]["anillos"]) == 1 else zl_int).append(redondear(tr))
    manchas = []
    for u in urb:
        rz = [xy(vz, km(la, lo)) for lo, la in u["ring"]]
        rz = recortar_pol(dp(rz + rz[:1], 2 * tol_z)[:-1], caja)
        if len(rz) >= 3 and abs(area_centroide(rz)[0]) > 40: manchas.append(redondear(rz))
    zm_urbano = path_d(manchas, True)
    # municipios presentes en la lupa con su centroide visible
    zm_mun = []
    for (props, r) in mun:
        pz = [xy(vz, km(la, lo)) for lo, la in r]
        dentro_caja = [p for p in pz if 0 <= p[0] <= vz["W"] and 0 <= p[1] <= vz["H"]]
        if dentro_caja:
            cx = sum(p[0] for p in dentro_caja) / len(dentro_caja); cy = sum(p[1] for p in dentro_caja) / len(dentro_caja)
            zm_mun.append({"cvegeo": props["cvegeo"], "nombre": props["nomgeo"], "ancla": [round(cx, 1), round(cy, 1)]})
    lo0, la0, lo1, la1 = VISTAS["zm"]["caja"]
    caja_en_estado = [xy(ve, km(la0, lo0)), xy(ve, km(la1, lo1))]
    meta = {
        "fuente": "INEGI. Marco Geoestadístico, diciembre de 2025 (servicio gaia.inegi.org.mx/wscatgeo/v2/geo/mgem/22)",
        "atribucion": "Fuente: INEGI, Marco Geoestadístico, diciembre de 2025. Límites simplificados por ARCO.",
        "proyeccion": {"tipo": "equirectangular, paralelo estándar = latitud media",
                       "lat0": LAT0, "lon0": LON0, "cos_lat0": round(COS0, 8), "km_por_grado": round(KM_GRADO, 6),
                       "formula": "kx=(lon-lon0)*cos_lat0*km_por_grado; ky=(lat-lat0)*km_por_grado; x=ox+kx*esc; y=oy-ky*esc"},
    }
    def r3(v): return {k: (round(x, 4) if isinstance(x, float) else x) for k, x in v.items()}
    paths = {**meta,
             "estado": {"viewBox": f"0 0 {ve['W']} {ve['H']}", "vista": r3(ve), "tolerancia_px": tol_e,
                        "contorno": contorno, "limites": lim, "municipios": municipios,
                        "caja_zm": [[round(a, 1) for a in caja_en_estado[0]], [round(a, 1) for a in caja_en_estado[1]]]},
             "zm": {"viewBox": f"0 0 {vz['W']} {vz['H']}", "vista": r3(vz), "caja_grados": VISTAS["zm"]["caja"], "tolerancia_px": tol_z,
                    "borde_estatal": path_d(zl_ext, False), "urbano": zm_urbano, "urbano_regla": "fill-rule evenodd (incluye huecos)", "limites": path_d(zl_int, False), "municipios": zm_mun}}
    os.makedirs(dst, exist_ok=True)
    with open(os.path.join(dst, "queretaro.paths.json"), "w") as f: json.dump(paths, f, ensure_ascii=False, separators=(",", ":"))
    # --- GeoJSON simplificado en WGS84 (vuelta inversa desde la vista estado, ya simplificada)
    def inv(p):
        kx = (p[0] - ve["ox"]) / ve["esc"]; ky = (ve["oy"] - p[1]) / ve["esc"]
        return [round(LON0 + kx / (COS0 * KM_GRADO), 5), round(LAT0 + ky / KM_GRADO, 5)]
    feats = []
    for (props, _), rr in zip(mun, refs):
        r = anillo(rr, simp); ring = [inv(p) for p in r]; ring.append(ring[0])
        if area_centroide(r)[0] > 0: ring.reverse()  # y-abajo positivo => horario en pantalla; RFC7946 pide antihorario en lon/lat
        feats.append({"type": "Feature", "properties": {"cvegeo": props["cvegeo"], "nombre": props["nomgeo"]},
                      "geometry": {"type": "Polygon", "coordinates": [ring]}})
    gj = {"type": "FeatureCollection", "metadatos": {"fuente": meta["fuente"], "atribucion": meta["atribucion"],
          "nota": f"Simplificado (Douglas-Peucker topológico, tolerancia {tol_e} px de la vista estado = {tol_e/ve['esc']*1000:.0f} m). WGS84 (el original viene en ITRF2008/EPSG:6365, diferencia < 1 m)."},
          "features": feats}
    with open(os.path.join(dst, "queretaro.geo.json"), "w") as f: json.dump(gj, f, ensure_ascii=False, separators=(",", ":"))
    tam = {k: len(v.encode()) for k, v in [("contorno", contorno), ("limites", lim), ("municipios", "".join(m["d"] for m in municipios)),
                                           ("zm_borde", paths["zm"]["borde_estatal"]), ("zm_limites", paths["zm"]["limites"]), ("zm_urbano", zm_urbano)]}
    print("vista estado", r3(ve)); print("vista zm", r3(vz))
    print("vértices estado:", sum(len(s) for s in simp), "de", sum(len(a["pts"]) for a in lista))
    print("bytes paths:", tam)
    for fn in ("queretaro.paths.json", "queretaro.geo.json"):
        print(fn, os.path.getsize(os.path.join(dst, fn)))

def encadenar(segs):
    segs = [list(s) for s in segs]; r = segs.pop(0)
    while segs:
        for i, s in enumerate(segs):
            if s[0] == r[-1]: r += s[1:]; segs.pop(i); break
            if s[-1] == r[-1]: r += s[::-1][1:]; segs.pop(i); break
        else: raise RuntimeError("contorno no cierra")
    return r[:-1] if r[0] == r[-1] else r

if __name__ == "__main__":
    main()
