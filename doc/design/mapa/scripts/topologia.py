"""Construye arcos compartidos a partir de los anillos municipales (estilo TopoJSON).
Uso: python3 -I topologia.py mgem.json mgee.json"""
import json, sys, math
from collections import defaultdict

def cargar(f):
    d = json.load(open(f))
    out = []
    for ft in d["features"]:
        g = ft["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        assert len(polys) == 1 and len(polys[0]) == 1, "se esperaba un solo anillo"
        ring = [tuple(p[:2]) for p in polys[0][0]]
        if ring[0] == ring[-1]: ring = ring[:-1]
        # quitar duplicados consecutivos
        r2 = [ring[0]]
        for p in ring[1:]:
            if p != r2[-1]: r2.append(p)
        out.append((ft["properties"], r2))
    return out

def arcos(anillos):
    uso = defaultdict(set)
    for i, (_, r) in enumerate(anillos):
        n = len(r)
        for k in range(n):
            a, b = r[k], r[(k + 1) % n]
            uso[frozenset((a, b))].add(i)
    arcmap = {}  # clave canónica -> índice
    lista = []
    refs = []    # por anillo: lista de (idx, invertido)
    for i, (_, r) in enumerate(anillos):
        n = len(r)
        ed = [frozenset(uso[frozenset((r[k], r[(k + 1) % n]))]) for k in range(n)]
        cortes = [k for k in range(n) if ed[k] != ed[k - 1]]
        if not cortes:
            m = min(range(n), key=lambda k: r[k]); cortes = [m]
        rr = []
        for j, c in enumerate(cortes):
            fin = cortes[(j + 1) % len(cortes)]
            seq = []
            k = c
            while True:
                seq.append(r[k % n]); k += 1
                if k % n == fin % n and len(seq) > 0:
                    seq.append(r[k % n]); break
            t = tuple(seq); tr = t[::-1]
            if t in arcmap: rr.append((arcmap[t], False))
            elif tr in arcmap: rr.append((arcmap[tr], True))
            else:
                arcmap[t] = len(lista); lista.append({"pts": list(t), "anillos": sorted(ed[c])}); rr.append((arcmap[t], False))
        refs.append(rr)
    return lista, refs, uso

if __name__ == "__main__":
    mun = cargar(sys.argv[1])
    lista, refs, uso = arcos(mun)
    e1 = sum(1 for v in uso.values() if len(v) == 1); e2 = sum(1 for v in uso.values() if len(v) == 2); e3 = sum(1 for v in uso.values() if len(v) > 2)
    print("aristas usadas por 1/2/>2 anillos:", e1, e2, e3)
    print("arcos:", len(lista), "exteriores:", sum(1 for a in lista if len(a["anillos"]) == 1), "compartidos:", sum(1 for a in lista if len(a["anillos"]) == 2))
    def lon(a):
        return sum(math.dist(a["pts"][k], a["pts"][k+1]) for k in range(len(a["pts"])-1))
    ext = sum(lon(a) for a in lista if len(a["anillos"]) == 1)
    est = cargar(sys.argv[2])[0][1]
    pe = sum(math.dist(est[k], est[(k+1)%len(est)]) for k in range(len(est)))
    print(f"perímetro exterior por municipios {ext:.4f}°, contorno estatal {pe:.4f}° ({len(est)} pts)")
    s_ext = set(p for a in lista if len(a["anillos"]) == 1 for p in a["pts"])
    print("vértices del contorno estatal que coinciden con los municipales:", sum(1 for p in est if p in s_ext), "/", len(est))
