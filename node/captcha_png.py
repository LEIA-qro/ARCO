"""The `imagen` challenge drawn as pixels: a gray + alpha PNG built with zlib + struct (#91, H1).

An SVG kept the geometry of every stroke, so a script could read the answer back from the
markup without looking at it. Here the strokes only exist while drawing: what leaves the server
is a bitmap of dark ink on a transparent background, so it sits on the form's own field color
(the web inverts it in its dark theme, like the simulated one).

Per character: our own stroke glyphs (no font), random scale, rotation, shear, offset, a wave of
its own and bent segments; then one wave over the whole image. Noise of the same ink crosses the
text, lighter and thinner than the glyphs: long curves, short strokes and specks. Strokes are
anti-aliased by their distance to each segment.

This removes the structural shortcut, nothing more: an OCR model can still read the bitmap. The
cost is bounded by construction (fixed size, fixed number of strokes) and measured in the tests.
"""
import base64
import math
import random
import secrets
import struct
import zlib

WIDTH, HEIGHT = 240, 80
INK = 28                 # ink gray level (0 = black); coverage goes in the alpha channel


def _rng() -> random.Random:
    # The answer itself comes from `secrets`; the drawing only needs to be unpredictable, so a
    # fast PRNG seeded from the OS per image is enough.
    return random.Random(secrets.randbits(128))


def _bend(points: list[tuple[float, float]], rnd: random.Random, step: float) -> list[tuple[float, float]]:
    """Split each segment every ~`step` px and bow it a little to one side."""
    out = [points[0]]
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        length = math.hypot(x1 - x0, y1 - y0)
        n = max(1, int(length / step))
        bow = rnd.uniform(-0.09, 0.09) * length
        nx, ny = (-(y1 - y0) / length, (x1 - x0) / length) if length else (0.0, 0.0)
        for k in range(1, n + 1):
            t = k / n
            b = bow * math.sin(math.pi * t)
            out.append((x0 + (x1 - x0) * t + nx * b, y0 + (y1 - y0) * t + ny * b))
    return out


def _glyph_polylines(answer: str, glyphs: dict, rnd: random.Random) -> list[list[tuple[float, float]]]:
    sy = HEIGHT * 0.5 / 14 * rnd.uniform(0.95, 1.05)
    widths = [10 * sy * rnd.uniform(0.78, 0.9) for _ in answer]
    gaps = [rnd.uniform(0.3, 0.5) * w for w in widths]
    total = sum(widths) + sum(gaps[:-1])
    x = (WIDTH - total) / 2 + rnd.uniform(-6, 6)
    lines = []
    for char, w, gap in zip(answer, widths, gaps):
        sx = w / 10
        k = sy * rnd.uniform(0.9, 1.1)
        cx, cy = x + w / 2 + rnd.uniform(-2, 2), HEIGHT / 2 + rnd.uniform(-HEIGHT * 0.08, HEIGHT * 0.08)
        angle = math.radians(rnd.uniform(-18, 18))
        cos, sin = math.cos(angle), math.sin(angle)
        shear = rnd.uniform(-0.32, 0.32)
        wave_a, wave_f, wave_p = rnd.uniform(0.6, 2.0), rnd.uniform(0.08, 0.16), rnd.uniform(0, 6.3)
        for stroke in glyphs[char]:
            pts = []
            for gx, gy in stroke:
                lx = (gx - 5) * sx + rnd.uniform(-0.7, 0.7)
                ly = (gy - 7) * k + rnd.uniform(-0.7, 0.7)
                lx += shear * ly
                pts.append((cx + lx * cos - ly * sin, cy + lx * sin + ly * cos))
            pts = _bend(pts, rnd, 3.5)
            lines.append([(px + wave_a * math.sin(py * wave_f + wave_p), py) for px, py in pts])
        x += w + gap
    return lines


def _curve(rnd: random.Random, x0: float, x1: float, y_lo: float, y_hi: float) -> list[tuple[float, float]]:
    """Cubic Bezier sampled every few pixels, from x0 to x1."""
    p = [(x0, rnd.uniform(y_lo, y_hi)), (rnd.uniform(x0, x1), rnd.uniform(-10, HEIGHT + 10)),
         (rnd.uniform(x0, x1), rnd.uniform(-10, HEIGHT + 10)), (x1, rnd.uniform(y_lo, y_hi))]
    n = max(4, int(abs(x1 - x0) / 5))
    out = []
    for i in range(n + 1):
        t = i / n
        a, b, c, d = (1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3
        out.append((a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0],
                    a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]))
    return out


def _warp(lines, rnd: random.Random):
    ax, fx, px = rnd.uniform(1.0, 2.5), rnd.uniform(0.04, 0.09), rnd.uniform(0, 6.3)
    ay, fy, py = rnd.uniform(1.5, 3.5), rnd.uniform(0.02, 0.05), rnd.uniform(0, 6.3)
    return [[(x + ax * math.sin(y * fx + px), y + ay * math.sin(x * fy + py)) for x, y in line]
            for line in lines]


def _stroke(cov: bytearray, points, radius: float, alpha: float) -> None:
    """Anti-aliased thick polyline into the coverage buffer (max blend)."""
    W, H = WIDTH, HEIGHT
    reach = radius + 0.5
    reach2 = reach * reach
    core2 = max(0.0, radius - 0.5) ** 2
    full = int(255 * alpha)
    sqrt = math.sqrt
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        dx, dy = x1 - x0, y1 - y0
        l2 = dx * dx + dy * dy or 1e-9
        y_min = max(0, int(min(y0, y1) - reach))
        y_max = min(H - 1, int(max(y0, y1) + reach))
        x_lo = min(x0, x1) - reach
        x_hi = max(x0, x1) + reach
        for py in range(y_min, y_max + 1):
            cy = py + 0.5
            a = max(0, int(x_lo))
            b = min(W - 1, int(x_hi))
            row = py * W
            ey0 = cy - y0
            for px in range(a, b + 1):
                ex = px + 0.5 - x0
                t = (ex * dx + ey0 * dy) / l2
                if t < 0:
                    t = 0.0
                elif t > 1:
                    t = 1.0
                qx = ex - t * dx
                qy = ey0 - t * dy
                d2 = qx * qx + qy * qy
                if d2 >= reach2:
                    continue
                v = full if d2 <= core2 else int((reach - sqrt(d2)) * full)
                if v > cov[row + px]:
                    cov[row + px] = v


def render_png(answer: str, glyphs: dict) -> bytes:
    rnd = _rng()
    cov = bytearray(WIDTH * HEIGHT)
    lines = _glyph_polylines(answer, glyphs, rnd)
    noise = [_curve(rnd, rnd.uniform(-8, 30), rnd.uniform(WIDTH - 30, WIDTH + 8), HEIGHT * 0.25, HEIGHT * 0.75)
             for _ in range(2)]
    shorts = []
    for _ in range(rnd.randint(4, 6)):  # short strokes the size of a glyph part
        x, y = rnd.uniform(5, WIDTH - 5), rnd.uniform(6, HEIGHT - 6)
        pts = [(x, y)]
        for _ in range(rnd.randint(1, 2)):
            pts.append((pts[-1][0] + rnd.uniform(-14, 14), pts[-1][1] + rnd.uniform(-12, 12)))
        shorts.append(_bend(pts, rnd, 4))
    warped = _warp(lines + noise + shorts, rnd)
    n_glyph, n_noise = len(lines), len(noise)
    for i, line in enumerate(warped):
        if i < n_glyph:
            _stroke(cov, line, rnd.uniform(1.6, 2.1), rnd.uniform(0.88, 1.0))
        elif i < n_glyph + n_noise:
            _stroke(cov, line, rnd.uniform(0.7, 1.0), rnd.uniform(0.55, 0.75))
        else:
            _stroke(cov, line, rnd.uniform(0.7, 1.1), rnd.uniform(0.5, 0.7))
    for _ in range(rnd.randint(40, 70)):  # specks, some faint
        x, y = rnd.uniform(0, WIDTH), rnd.uniform(0, HEIGHT)
        _stroke(cov, [(x, y), (x + rnd.uniform(-1, 1), y + rnd.uniform(-1, 1))],
                rnd.uniform(0.5, 1.2), rnd.uniform(0.3, 0.9))
    raw = bytearray()
    line = bytearray([INK]) * (2 * WIDTH)
    for y in range(HEIGHT):
        line[1::2] = cov[y * WIDTH:(y + 1) * WIDTH]
        raw.append(0)  # filter: none (the gray byte is constant and alpha is mostly 0)
        raw += line
    return _png(bytes(raw))


def _chunk(kind: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))


def _png(filtered: bytes) -> bytes:
    header = struct.pack(">IIBBBBB", WIDTH, HEIGHT, 8, 4, 0, 0, 0)  # 8-bit gray + alpha
    return (b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", header)
            + _chunk(b"IDAT", zlib.compress(filtered, 9)) + _chunk(b"IEND", b""))


def render(answer: str, glyphs: dict) -> str:
    """data: URI of a PNG that draws `answer`."""
    return "data:image/png;base64," + base64.b64encode(render_png(answer, glyphs)).decode()
