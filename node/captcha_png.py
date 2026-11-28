"""The tiles of the image CAPTCHA, drawn as pixels with the standard library only (#91).

Each tile is a small colour PNG of one object from node/captcha_figuras.py, never the same twice:
random size, rotation, mirror, shear, position and vertex wobble; a palette of its own (colour is
not a clue: any object comes in any colour, on a light or a dark tile); a gradient background with
faint shapes behind, a soft shadow, a few strokes and dots crossing over it, and grain on top.

Nothing but pixels leaves the server. Every tile of a challenge is padded to the same number of
bytes, so the file size says nothing about what is drawn.

No imaging library: shapes are filled as spans into a 3x supersampled mask (slice assignment), the
mask is averaged down and blended with big-integer arithmetic over whole planes, so the per-pixel
work runs in C. A challenge of nine tiles costs a few tens of milliseconds; the tests bound it.

This is friction, not proof of a person: a vision model can name these objects.
"""
import base64
import colorsys
import math
import random
import secrets
import struct
import zlib

from .captcha_figuras import FIGURAS

SIZE = 120                # tile side, px
SS = 3                    # supersampling per axis
BIG = SIZE * SS
N = SIZE * SIZE
PAD_STEP = 1024           # tiles of a challenge are padded to a common multiple of this

_ONES = b"\x01" * BIG
LEVELS = 8                # blending weights are eighths, so "untouched" is exact
_BIT = [bytes(255 if i >> k & 1 else 0 for i in range(256)) for k in range(4)]
_SHARE = [bytes(i * (1 << k) // LEVELS for i in range(256)) for k in range(3)]  # i/8, i/4, i/2
# Grain: most pixels get nothing, the rest a small lift, the same on the three channels. Dense
# colour grain would multiply the size of every tile by six for no gain against a vision model.
_GRAIN = bytes((i & 7) + 2 if i >= 216 else 0 for i in range(256))
GRAIN = max(_GRAIN)       # no colour may exceed 255 - GRAIN
TOP = 255 - GRAIN


def _rng() -> random.Random:
    # What is asked and where the right tiles sit comes from `secrets` (node/captcha.py); the
    # drawing only needs to be unpredictable, so a fast PRNG seeded from the OS per tile is enough.
    return random.Random(secrets.randbits(128))


# ---------------------------------------------------------------------- masks
class _Mask:
    """BIG x BIG plane of 0/1 and the band of rows that has anything in it."""
    __slots__ = ("buf", "lo", "hi")

    def __init__(self):
        self.buf = bytearray(BIG * BIG)
        self.lo, self.hi = BIG, -1


def _fill(mask: _Mask, pts) -> None:
    """Even-odd polygon fill (coordinates in mask pixels)."""
    rows: dict[int, list[float]] = {}
    x0, y0 = pts[-1]
    for x1, y1 in pts:
        if y0 != y1:
            if y0 < y1:
                xa, ya, xb, yb = x0, y0, x1, y1
            else:
                xa, ya, xb, yb = x1, y1, x0, y0
            first = max(0, math.ceil(ya - 0.5))
            last = min(BIG - 1, math.ceil(yb - 0.5) - 1)
            if first <= last:
                slope = (xb - xa) / (yb - ya)
                x = xa + (first + 0.5 - ya) * slope
                for y in range(first, last + 1):
                    row = rows.get(y)
                    if row is None:
                        rows[y] = [x]
                    else:
                        row.append(x)
                    x += slope
        x0, y0 = x1, y1
    if not rows:
        return
    buf = mask.buf
    for y, xs in rows.items():
        xs.sort()
        base = y * BIG
        for i in range(0, len(xs) - 1, 2):
            a = int(xs[i] + 0.5) if xs[i] > 0 else 0
            b = int(xs[i + 1] + 0.5) if xs[i + 1] < BIG else BIG
            if b > a:
                buf[base + a:base + b] = _ONES[:b - a]
    mask.lo = min(mask.lo, min(rows))
    mask.hi = max(mask.hi, max(rows))


def _dot(mask: _Mask, cx: float, cy: float, radius: float) -> None:
    n = 8 if radius < 5 else 12 if radius < 12 else 18
    _fill(mask, [(cx + radius * math.cos(6.2832 * i / n), cy + radius * math.sin(6.2832 * i / n))
                 for i in range(n)])


def _stroke(mask: _Mask, pts, width: float) -> None:
    """Round-capped, round-joined polyline: a quad per segment and a disc per vertex."""
    half = width / 2
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        length = math.hypot(x1 - x0, y1 - y0)
        if length > 1e-6:
            nx, ny = -(y1 - y0) / length * half, (x1 - x0) / length * half
            _fill(mask, [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)])
    for x, y in pts:
        _dot(mask, x, y, half)


def _coverage(buf, lo: int, hi: int) -> tuple[bytes, int, int]:
    """Average rows lo..hi of a supersampled mask down: (bytes 0..SS*SS, first row, row count)."""
    top, rows = lo // SS, hi // SS - lo // SS + 1
    part = bytes(buf[top * SS * BIG:(top + rows) * SS * BIG])
    m = int.from_bytes(part, "little")
    wide = (m + (m >> 8) + (m >> 16)).to_bytes(len(part), "little")[::SS]     # SIZE wide
    v = int.from_bytes(wide, "little")
    tall = (v + (v >> (8 * SIZE)) + (v >> (16 * SIZE))).to_bytes(len(wide), "little")
    return b"".join(tall[r * SS * SIZE:r * SS * SIZE + SIZE] for r in range(rows)), top, rows


def _paint(rgb: bytearray, mask: _Mask, color, opacity: float = 1.0) -> None:
    """Blend a flat colour into the interleaved RGB plane through a mask, in place."""
    if mask.hi < 0:
        return
    cov, top, rows = _coverage(mask.buf, mask.lo, mask.hi)
    # coverage 0..9 -> weight of the colour in eighths
    cov = cov.translate(bytes(round(level * opacity * LEVELS / (SS * SS)) for level in range(SS * SS + 1))
                        + bytes(255 - SS * SS))
    n = rows * SIZE
    rest3 = bytearray(3 * n)          # weight of what was there, per byte
    add = bytearray(3 * n)
    rest = cov.translate(bytes(LEVELS - i for i in range(LEVELS + 1)) + bytes(255 - LEVELS))
    for ch in range(3):
        rest3[ch::3] = rest
        add[ch::3] = cov.translate(bytes(color[ch] * i // LEVELS for i in range(LEVELS + 1)) + bytes(255 - LEVELS))
    rest3 = bytes(rest3)
    a, b = top * 3 * SIZE, (top + rows) * 3 * SIZE
    under = bytes(rgb[a:b])
    acc = int.from_bytes(add, "little")
    present = set(rest)
    for k in range(4):                # rest/8 of `under`, one bit of the weight at a time
        if any(level >> k & 1 for level in present):
            share = under if k == 3 else under.translate(_SHARE[k])
            acc += int.from_bytes(share, "little") & int.from_bytes(rest3.translate(_BIT[k]), "little")
    rgb[a:b] = acc.to_bytes(3 * n, "little")


# ---------------------------------------------------------------------- colour
def _hsl(h: float, s: float, lightness: float) -> tuple[int, int, int]:
    r, g, b = colorsys.hls_to_rgb(h % 1.0, min(1.0, max(0.0, lightness)), min(1.0, max(0.0, s)))
    return tuple(min(TOP, max(6, round(c * 255))) for c in (r, g, b))


def _palette(rnd: random.Random) -> dict:
    dark = rnd.random() < 0.4          # dark tile with a light object, or the other way round
    hue = rnd.random()
    bg_hue = hue + rnd.uniform(0.2, 0.8)
    sat = rnd.uniform(0.45, 0.75)
    if dark:
        light = rnd.uniform(0.6, 0.72)
        bg = [_hsl(bg_hue + rnd.uniform(-0.06, 0.06), rnd.uniform(0.25, 0.55), l)
              for l in (rnd.uniform(0.13, 0.2), rnd.uniform(0.2, 0.3))]
        shade = (0, 0, 0)
    else:
        light = rnd.uniform(0.36, 0.5)
        bg = [_hsl(bg_hue + rnd.uniform(-0.06, 0.06), rnd.uniform(0.25, 0.6), l)
              for l in (rnd.uniform(0.76, 0.84), rnd.uniform(0.84, 0.92))]
        shade = _hsl(bg_hue, 0.4, 0.2)
    rnd.shuffle(bg)
    second = hue + rnd.choice((-1, 1)) * rnd.uniform(0.08, 0.42)
    return {
        "dark": dark, "bg": bg, "bg_hue": bg_hue, "shade": shade,
        "a": _hsl(hue, sat, light),
        "b": _hsl(hue, sat, light * 0.7),
        "c": _hsl(hue, sat * 0.9, light + (1 - light) * 0.5),
        "d": _hsl(second, rnd.uniform(0.4, 0.7), light + rnd.uniform(-0.06, 0.1)),
        "k": _hsl(hue, 0.35, 0.14),
        "w": _hsl(hue, 0.3, 0.93),
    }


# ---------------------------------------------------------------------- one tile
def _background(rnd: random.Random, pal: dict) -> bytearray:
    lean = rnd.choice((0, 1, 1, 2))                       # how diagonal the gradient runs
    length = SIZE * (1 + lean) + 1
    f1, p1 = rnd.uniform(0.01, 0.05), rnd.uniform(0, 6.3)
    wobble = rnd.uniform(0, 26)
    ramp = bytes(min(255, max(0, int(255 * i / length + wobble * math.sin(i * f1 + p1)))) for i in range(length))
    if rnd.random() < 0.5:
        ramp = ramp[::-1]
    if lean == 0 and rnd.random() < 0.5:                  # top to bottom
        rows = [ramp[y:y + 1] * SIZE for y in range(SIZE)]
    else:
        rows = [ramp[y * lean:y * lean + SIZE] for y in range(SIZE)]
    if rnd.random() < 0.5:
        rows.reverse()
    t = b"".join(rows)
    (r0, g0, b0), (r1, g1, b1) = pal["bg"]
    out = bytearray(3 * N)
    for ch, (c0, c1) in enumerate(((r0, r1), (g0, g1), (b0, b1))):
        out[ch::3] = t.translate(bytes(c0 + (c1 - c0) * i // 255 for i in range(256)))
    return out


def _transform(rnd: random.Random, giro: float):
    unit = rnd.uniform(0.8, 1.04) * BIG / 100            # box unit -> mask pixels
    sx = unit * rnd.uniform(0.9, 1.1) * rnd.choice((-1, 1))
    sy = unit * rnd.uniform(0.9, 1.1)
    shear = rnd.uniform(-0.14, 0.14)
    angle = math.radians(rnd.uniform(-giro, giro))
    cos, sin = math.cos(angle), math.sin(angle)
    reach = max(BIG * 0.03, BIG / 2 - 42 * unit + BIG * 0.03)   # a big object barely moves
    cx = BIG / 2 + rnd.uniform(-reach, reach)
    cy = BIG / 2 + rnd.uniform(-reach, reach)

    def tr(points, jitter=0.45):
        out = []
        for x, y in points:
            lx = (x - 50 + rnd.uniform(-jitter, jitter)) * sx
            ly = (y - 50 + rnd.uniform(-jitter, jitter)) * sy
            lx += shear * ly
            out.append((cx + lx * cos - ly * sin, cy + lx * sin + ly * cos))
        return out

    return tr, unit


def _curve(rnd: random.Random) -> list[tuple[float, float]]:
    """A quadratic Bezier from one side of the tile to another."""
    def edge():
        t = rnd.uniform(-0.05, 1.05) * BIG
        return rnd.choice(((t, -8.0), (t, BIG + 8.0), (-8.0, t), (BIG + 8.0, t)))
    (x0, y0), (x2, y2) = edge(), edge()
    x1, y1 = rnd.uniform(0.1, 0.9) * BIG, rnd.uniform(0.1, 0.9) * BIG
    pts = []
    for i in range(13):
        t = i / 12
        a, b, c = (1 - t) ** 2, 2 * t * (1 - t), t * t
        pts.append((a * x0 + b * x1 + c * x2, a * y0 + b * y1 + c * y2))
    return pts


def _blob(rnd: random.Random, mask: _Mask) -> None:
    """A faint shape behind the object: disc, bar or triangle."""
    cx, cy = rnd.uniform(0, BIG), rnd.uniform(0, BIG)
    size = rnd.uniform(0.08, 0.3) * BIG
    kind = rnd.randrange(3)
    if kind == 0:
        _dot(mask, cx, cy, size)
    elif kind == 1:
        angle = rnd.uniform(0, 3.1416)
        dx, dy = math.cos(angle) * size * 2.2, math.sin(angle) * size * 2.2
        _stroke(mask, [(cx - dx, cy - dy), (cx + dx, cy + dy)], size * rnd.uniform(0.2, 0.5))
    else:
        start = rnd.uniform(0, 6.3)
        _fill(mask, [(cx + size * 1.3 * math.cos(start + k * 2.094 + rnd.uniform(-0.3, 0.3)),
                      cy + size * 1.3 * math.sin(start + k * 2.094 + rnd.uniform(-0.3, 0.3))) for k in range(3)])


def render_tile(category: str, rnd: random.Random | None = None) -> bytes:
    """One PNG (RGB, SIZE x SIZE) showing the object `category`."""
    rnd = rnd or _rng()
    figure = FIGURAS[category]
    pal = _palette(rnd)
    rgb = _background(rnd, pal)

    # faint shapes behind, in two tones close to the background
    for tone in (1, -1):
        mask = _Mask()
        for _ in range(rnd.randint(1, 3)):
            _blob(rnd, mask)
        shift = tone * rnd.randint(18, 34) * (1 if pal["dark"] else -1)
        _paint(rgb, mask, tuple(min(TOP, max(0, c + shift)) for c in pal["bg"][0]), rnd.uniform(0.35, 0.6))

    # the object: consecutive primitives of the same role share a mask
    tr, unit = _transform(rnd, figure["giro"])
    layers: list[tuple[str, _Mask]] = []
    for prim in figure["prims"]:
        if not layers or layers[-1][0] != prim["r"]:
            layers.append((prim["r"], _Mask()))
        mask = layers[-1][1]
        if "p" in prim:
            _fill(mask, tr(prim["p"]))
        else:
            _stroke(mask, tr(prim["s"]), prim["w"] * unit)

    # soft shadow: the union of the object's masks, moved down a little
    union = 0
    for _, mask in layers:
        union |= int.from_bytes(mask.buf, "little")
    down, across = rnd.randint(2, 4) * SS, rnd.randint(-3, 3) * SS
    shadow = _Mask()
    size = BIG * BIG
    shadow.buf = ((union << (8 * (down * BIG + across))) & ((1 << (8 * size)) - 1)).to_bytes(size, "little")
    shadow.lo = min(BIG - 1, min(m.lo for _, m in layers) + down)
    shadow.hi = min(BIG - 1, max(m.hi for _, m in layers) + down)
    if shadow.hi >= shadow.lo:
        _paint(rgb, shadow, pal["shade"], 0.34 if pal["dark"] else 0.24)

    for role, mask in layers:
        _paint(rgb, mask, pal[role])

    # things crossing over: a few strokes and dots
    over = _Mask()
    for _ in range(rnd.randint(1, 2)):
        _stroke(over, _curve(rnd), rnd.uniform(1.6, 3.0) * SS)
    for _ in range(rnd.randint(3, 8)):
        _dot(over, rnd.uniform(0, BIG), rnd.uniform(0, BIG), rnd.uniform(1.0, 2.6) * SS)
    lightness = rnd.uniform(0.82, 0.92) if pal["dark"] or rnd.random() < 0.35 else rnd.uniform(0.18, 0.3)
    _paint(rgb, over, _hsl(pal["bg_hue"] + rnd.uniform(-0.1, 0.1), rnd.uniform(0.2, 0.6), lightness),
           rnd.uniform(0.7, 0.9))

    # grain (colours stop at TOP, so the sum never overflows a byte)
    speck = rnd.randbytes(N).translate(_GRAIN)
    grain = bytearray(3 * N)
    for ch in range(3):
        grain[ch::3] = speck
    out = (int.from_bytes(rgb, "little") + int.from_bytes(grain, "little")).to_bytes(3 * N, "little")

    row = 3 * SIZE
    return _png(b"".join(b"\x00" + out[y * row:(y + 1) * row] for y in range(SIZE)))


# ---------------------------------------------------------------------- PNG
def _chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


_IEND = _chunk(b"IEND", b"")
_PAD = b"paDd"  # ancillary, private, safe to copy: decoders skip it


def _png(filtered: bytes) -> bytes:
    header = struct.pack(">IIBBBBB", SIZE, SIZE, 8, 2, 0, 0, 0)  # 8-bit RGB
    return b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", header) + _chunk(b"IDAT", zlib.compress(filtered, 6)) + _IEND


def pad_to(png: bytes, length: int) -> bytes:
    """Grow a PNG to exactly `length` bytes with a chunk of random filler before IEND."""
    extra = length - len(png)
    if extra == 0:
        return png
    if extra < 12:
        raise ValueError("a padding chunk needs at least 12 bytes")
    return png[:-len(_IEND)] + _chunk(_PAD, secrets.token_bytes(extra - 12)) + _IEND


def render_tiles(categories: list[str]) -> list[bytes]:
    """One fresh PNG per category, all padded to the same length."""
    tiles = [render_tile(category) for category in categories]
    length = (max(len(t) for t in tiles) + 12 + PAD_STEP - 1) // PAD_STEP * PAD_STEP
    return [pad_to(t, length) for t in tiles]


def data_uri(png: bytes) -> str:
    return "data:image/png;base64," + base64.b64encode(png).decode()
