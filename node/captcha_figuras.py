"""The objects of the image CAPTCHA (#91): our own drawings, as plain geometry.

Each object lives in a 100 x 100 box (y down) and is a list of primitives, painted in order:
    {"r": role, "p": [[x, y], ...]}            filled polygon
    {"r": role, "w": width, "s": [[x, y], ...]}  round-capped polyline
`role` picks a colour of the tile's palette: a = body, b = darker body, c = lighter body,
d = second hue, k = near black, w = near white. Colours are chosen per tile, so colour never
tells one object from another.

node/captcha_png.py rasterises these on the server. The web's demonstration mode (no backend)
draws the same geometry as SVG from web/src/lib/arco/captcha-figuras.json, which is this module
dumped: `python -m node.captcha_figuras > web/src/lib/arco/captcha-figuras.json`. A test fails if
the two drift apart.
"""
import json
import math


def _r(points):
    return [[round(x, 1), round(y, 1)] for x, y in points]


def _arc(cx, cy, rx, ry, a0, a1, n=14):
    """Ellipse arc from a0 to a1 degrees (y down, so 270 is up)."""
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)),
             cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]


def poly(role, points):
    return {"r": role, "p": _r(points)}


def line(role, width, points):
    return {"r": role, "w": width, "s": _r(points)}


def disc(role, cx, cy, radius, n=26):
    return poly(role, _arc(cx, cy, radius, radius, 0, 360 - 360 / n, n - 1))


def rect(role, x0, y0, x1, y1):
    return poly(role, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])


def rounded(role, x0, y0, x1, y1, rad):
    pts = (_arc(x1 - rad, y0 + rad, rad, rad, 270, 360, 5) + _arc(x1 - rad, y1 - rad, rad, rad, 0, 90, 5)
           + _arc(x0 + rad, y1 - rad, rad, rad, 90, 180, 5) + _arc(x0 + rad, y0 + rad, rad, rad, 180, 270, 5))
    return poly(role, pts)


def _wave(y, x0=10, x1=90, amp=2.2, n=16):
    return [(x0 + (x1 - x0) * i / n, y + amp * math.sin(i * math.pi / 2)) for i in range(n + 1)]


# `giro`: how far the object may be rotated (degrees either way) and still read at a glance.
FIGURAS = {
    "llave": {"nombre": "una llave", "giro": 180, "prims": [
        line("a", 9, _arc(27, 50, 15, 15, 0, 360, 24)),
        line("a", 8, [(42, 50), (88, 50)]),
        rect("a", 66, 52, 73, 67),
        rect("a", 79, 52, 86, 62),
        line("c", 2.4, _arc(27, 50, 15, 15, 200, 290, 8)),
        line("c", 2.2, [(46, 48.2), (84, 48.2)]),
    ]},
    "candado": {"nombre": "un candado", "giro": 24, "prims": [
        line("d", 9, [(33, 50)] + _arc(50, 33, 17, 17, 180, 360, 14) + [(67, 50)]),
        rounded("a", 22, 46, 78, 90, 8),
        rounded("b", 22, 80, 78, 90, 5),
        disc("k", 50, 62, 6.5),
        poly("k", [(47, 64), (53, 64), (55.5, 78), (44.5, 78)]),
        line("c", 2.6, [(29, 54), (29, 70)]),
    ]},
    "casa": {"nombre": "una casa", "giro": 22, "prims": [
        rect("b", 62, 22, 71, 44),
        rect("a", 24, 48, 76, 88),
        poly("d", [(12, 52), (50, 16), (88, 52)]),
        rect("k", 44, 64, 57, 88),
        rect("w", 29, 57, 39, 68),
        rect("w", 62, 57, 71, 68),
        disc("c", 54, 77, 1.6, 8),
    ]},
    "arbol": {"nombre": "un árbol", "giro": 22, "prims": [
        poly("d", [(45, 58), (55, 58), (57, 92), (43, 92)]),
        disc("a", 33, 50, 17),
        disc("a", 67, 50, 17),
        disc("a", 50, 34, 23),
        disc("b", 58, 54, 10),
        disc("c", 42, 28, 8),
    ]},
    "sobre": {"nombre": "un sobre", "giro": 26, "prims": [
        rounded("a", 12, 28, 88, 76, 4),
        poly("c", [(12, 30), (50, 58), (88, 30), (86, 28), (14, 28)]),
        line("b", 3, [(13, 30), (50, 58), (87, 30)]),
        line("b", 2.6, [(13, 75), (41, 51)]),
        line("b", 2.6, [(87, 75), (59, 51)]),
    ]},
    "puente": {"nombre": "un puente", "giro": 16, "prims": [
        poly("a", [(6, 46), (94, 46), (94, 82), (87, 82)] + _arc(69, 82, 18, 22, 0, -180, 14)
             + _arc(31, 82, 18, 22, 0, -180, 14) + [(6, 82)]),
        rect("b", 4, 40, 96, 48),
        line("b", 2.6, [(6, 31), (94, 31)]),
        *[line("b", 2.6, [(x, 31), (x, 41)]) for x in (8, 22, 36, 50, 64, 78, 92)],
        line("c", 2.8, _wave(90)),
    ]},
    "reloj": {"nombre": "un reloj", "giro": 180, "prims": [
        disc("a", 50, 50, 36, 32),
        disc("w", 50, 50, 28, 30),
        *[line("b", 2.6, [(50 + 22 * math.cos(math.radians(a)), 50 + 22 * math.sin(math.radians(a))),
                          (50 + 26 * math.cos(math.radians(a)), 50 + 26 * math.sin(math.radians(a)))])
          for a in range(0, 360, 30)],
        line("k", 4.4, [(50, 50), (50, 30)]),
        line("k", 4.4, [(50, 50), (64, 58)]),
        disc("d", 50, 50, 4, 12),
    ]},
    "barco": {"nombre": "un barco", "giro": 18, "prims": [
        line("b", 3, [(47, 14), (47, 68)]),
        poly("w", [(51, 16), (51, 60), (84, 60)]),
        poly("d", [(43, 26), (43, 60), (20, 60)]),
        poly("a", [(10, 66), (90, 66), (76, 84), (24, 84)]),
        poly("b", [(13.5, 71), (86.5, 71), (84, 75), (16, 75)]),
        line("c", 2.8, _wave(92)),
    ]},
}

CATEGORIAS = tuple(FIGURAS)

if __name__ == "__main__":
    print(json.dumps(FIGURAS, ensure_ascii=False, separators=(",", ":")))
