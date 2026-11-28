"""Self-hosted CAPTCHA (issue #91): server-generated challenges, single use, 120 s, in memory.

Two kinds, both built and checked here with the standard library only:
- `imagen`: 5 characters from an alphabet without look-alikes, drawn as SVG strokes of our own
  glyphs with rotation, shear, jitter and noise strokes that share the same attributes. The
  markup never holds the answer: no <text>, no ids, no comments, and the strokes are shuffled.
- `texto`: the accessible alternative, a Spanish arithmetic question. A bot reads it as easily as
  a screen reader does, so it gets a much stricter issuance limit. That is an accessibility
  trade-off, stated as such.

This is friction against cheap automation, not a strong control: MFA and the 5-failure lockout
(node/auth.py) stay the real defence of the officer login. A determined attacker can render the
SVG and run OCR on it.

State lives in process memory behind a lock, like the sessions: challenges and passes are keyed
by the SHA-256 of their token, the number kept is capped and expired ones are purged, and each
client has an issuance limit, so the endpoint can't be used to exhaust memory. Nothing personal is
stored; answers are compared in constant time and never logged.
"""
import base64
import json
import hashlib
import hmac
import math
import os
import secrets
import sys
import threading
from collections import deque
from dataclasses import dataclass
from typing import Literal

from fastapi import HTTPException
from pydantic import Field

from common import config
from common.schemas import Strict
from common.util import now

TTL = 120
GRACE = 300  # an expired challenge is remembered this long so it answers EXPIRED, not USED
TOKEN_RE = r"^[A-Za-z0-9_-]{22,128}$"
ANSWER_MAX = 32
# (challenges, seconds) per client. `texto` is machine-readable, so it gets far fewer.
ISSUE_LIMITS = {"imagen": (20, 60), "texto": (5, 300)}
MAX_LIVE = 2000      # challenges kept at once (all clients); beyond this the server answers 429
MAX_PASSES = 2000
MAX_CLIENTS = 5000
LENGTH = 5
ALPHABET = "ACEFHKMNPRTUWXY3479"  # no 0/O/Q/D, 1/I/L/J, 2/Z, 5/S, 6/G, 8/B, V
AUTOMATION_ENV = "ARCO_CAPTCHA_AUTOMATION"
AUTOMATION_HEADER = "x-arco-automation"
TEST_ANSWERS_ENV = "ARCO_CAPTCHA_TEST_ANSWERS"  # e2e only (tests/e2e/captcha); run_all.py never sets it
CODES = ("CAPTCHA_REQUIRED", "CAPTCHA_INVALID", "CAPTCHA_EXPIRED", "CAPTCHA_USED")

Purpose = Literal["login", "tracker"]
Kind = Literal["imagen", "texto"]


class ChallengeRequest(Strict):
    purpose: Purpose
    kind: Kind = "imagen"


class CaptchaVerifyRequest(Strict):
    challenge_id: str = Field(pattern=TOKEN_RE)
    answer: str = Field(min_length=1, max_length=ANSWER_MAX, repr=False)
    purpose: Literal["tracker"]


@dataclass(frozen=True)
class _Challenge:
    purpose: str
    kind: str
    answer: bytes
    expires: float


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class Captcha:
    def __init__(self, clock=None, *, max_live: int = MAX_LIVE, max_passes: int = MAX_PASSES,
                 max_clients: int = MAX_CLIENTS, automation_key: str | None = None):
        self.clock = clock or now
        self.max_live, self.max_passes, self.max_clients = max_live, max_passes, max_clients
        self.automation_key = automation_key  # set only by setup_automation() or by tests
        self._challenges: dict[str, _Challenge] = {}
        self._passes: dict[str, tuple[str, float]] = {}
        self._issued: dict[tuple[str, str], deque] = {}
        self._lock = threading.Lock()

    # ------------------------------------------------------------------ issuance
    def issue(self, purpose: str, kind: str, client: str) -> dict:
        if purpose not in ("login", "tracker") or kind not in ISSUE_LIMITS:
            raise ValueError("unknown purpose or kind")
        with self._lock:  # charge before drawing anything: a refused client costs no CPU
            t = self.clock()
            self._purge(t)
            retry = 30 if len(self._challenges) >= self.max_live else self._charge(client, kind, t)
        if retry:
            raise HTTPException(429, "RATE_LIMIT", headers={"Retry-After": str(retry)})
        if kind == "imagen":
            answer = "".join(secrets.choice(ALPHABET) for _ in range(LENGTH))
            body = {"image": render_svg(answer), "prompt": f"Escribe los {LENGTH} caracteres"}
        else:
            prompt, answer = arithmetic()
            body = {"image": None, "prompt": prompt}
        challenge_id = secrets.token_urlsafe(24)  # 192 bits
        with self._lock:
            if len(self._challenges) >= self.max_live:  # filled up while drawing
                raise HTTPException(429, "RATE_LIMIT", headers={"Retry-After": "30"})
            self._challenges[_digest(challenge_id)] = _Challenge(purpose, kind, answer.encode(), t + TTL)
        _publish_for_e2e(challenge_id, purpose, kind, answer)
        return {"challenge_id": challenge_id, "kind": kind, **body, "expires_in": TTL}

    def _charge(self, client: str, kind: str, t: float) -> int:
        limit, window = ISSUE_LIMITS[kind]
        key = (client, kind)
        if key not in self._issued and len(self._issued) >= self.max_clients:
            return window  # too many distinct clients at once: refuse rather than grow
        stamps = self._issued.setdefault(key, deque())
        if len(stamps) >= limit:
            return max(1, math.ceil(stamps[0] + window - t))
        stamps.append(t)
        return 0

    def _purge(self, t: float) -> None:
        self._challenges = {k: c for k, c in self._challenges.items() if c.expires + GRACE > t}
        self._passes = {k: p for k, p in self._passes.items() if p[1] > t}
        for key, stamps in list(self._issued.items()):
            window = ISSUE_LIMITS[key[1]][1]
            while stamps and stamps[0] <= t - window:
                stamps.popleft()
            if not stamps:
                del self._issued[key]

    # ------------------------------------------------------------------ checking
    def check(self, challenge_id: str | None, answer: str | None, purpose: str) -> None:
        """Consume the challenge whatever the outcome; raise HTTPException(400, code) on failure."""
        entry = None
        if challenge_id:
            with self._lock:
                entry = self._challenges.pop(_digest(challenge_id), None)
        if not challenge_id or not answer:
            raise HTTPException(400, "CAPTCHA_REQUIRED")
        if entry is None or entry.purpose != purpose:
            raise HTTPException(400, "CAPTCHA_USED")  # used, unknown or issued for another purpose
        if entry.expires <= self.clock():
            raise HTTPException(400, "CAPTCHA_EXPIRED")
        if not hmac.compare_digest(normalize(answer, entry.kind).encode(), entry.answer):
            raise HTTPException(400, "CAPTCHA_INVALID")

    def verify(self, challenge_id: str, answer: str, purpose: str) -> dict:
        """Solve once, get a single-use pass for an endpoint that can't take the challenge itself."""
        self.check(challenge_id, answer, purpose)
        token = secrets.token_urlsafe(32)
        with self._lock:
            t = self.clock()
            self._purge(t)
            if len(self._passes) >= self.max_passes:
                raise HTTPException(429, "RATE_LIMIT", headers={"Retry-After": "30"})
            self._passes[_digest(token)] = (purpose, t + TTL)
        return {"pass": token, "expires_in": TTL}

    def consume_pass(self, token: str | None, purpose: str) -> bool:
        """For the tracker endpoint (issue #26): True once per valid pass of that purpose."""
        if not token:
            return False
        with self._lock:
            item = self._passes.pop(_digest(token), None)
        return item is not None and item[0] == purpose and item[1] > self.clock()

    def automation_ok(self, presented: str | None) -> bool:
        """Local automation exemption (attacks/, tests): only with the key this process generated."""
        key = self.automation_key
        return bool(key and presented) and hmac.compare_digest(presented.encode(), key.encode())


def _publish_for_e2e(challenge_id: str, purpose: str, kind: str, answer: str) -> None:
    """Test hook for the end-to-end harness: off unless ARCO_CAPTCHA_TEST_ANSWERS names a file."""
    path = os.environ.get(TEST_ANSWERS_ENV)
    if not path:
        return
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
    with os.fdopen(fd, "a", encoding="utf-8") as stream:
        stream.write(json.dumps({"challenge_id": challenge_id, "purpose": purpose, "kind": kind,
                                 "answer": answer}) + "\n")


# ---------------------------------------------------------------------- automation exemption
def automation_key_path(node_id: str):
    return config.node_dir(node_id) / "captcha-automation.key"


def setup_automation(node_id: str) -> str | None:
    """Off unless the node process starts with ARCO_CAPTCHA_AUTOMATION=1.

    Then a fresh random key is written to data/<node>/captcha-automation.key (0600) for the
    project's own scripts to send in the X-ARCO-Automation header. The hub never forwards that
    header, so the web can't use it even while it is on. Any older key file is deleted first.
    """
    path = automation_key_path(node_id)
    path.unlink(missing_ok=True)
    if os.environ.get(AUTOMATION_ENV) != "1":
        return None
    key = secrets.token_urlsafe(32)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as stream:
        stream.write(key)
    print(f"AVISO [{node_id}]: exención de CAPTCHA para automatización local ACTIVA "
          f"({AUTOMATION_ENV}=1). Solo para pruebas y demo local; la web sigue pidiendo CAPTCHA.",
          file=sys.stderr, flush=True)
    return key


# ---------------------------------------------------------------------- answers
_WORDS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
          "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho"]


def arithmetic() -> tuple[str, str]:
    a, b = secrets.randbelow(9) + 1, secrets.randbelow(9) + 1
    if secrets.randbelow(2):
        return f"¿Cuánto es {_WORDS[a]} más {_WORDS[b]}?", str(a + b)
    a, b = max(a, b), min(a, b)
    return f"¿Cuánto es {_WORDS[a]} menos {_WORDS[b]}?", str(a - b)


def normalize(answer: str, kind: str) -> str:
    text = "".join(answer.split())
    if kind == "imagen":
        return text.upper()
    text = text.lower().replace("dieciseis", "dieciséis")
    return str(_WORDS.index(text)) if text in _WORDS else text


# ---------------------------------------------------------------------- SVG
# Glyphs as polylines on a 10 x 14 grid (y down). Our own strokes: no font, no <text>.
GLYPHS: dict[str, list[list[tuple[float, float]]]] = {
    "A": [[(0, 14), (5, 0), (10, 14)], [(2, 8), (8, 8)]],
    "C": [[(10, 2), (7, 0), (3, 0), (0, 3), (0, 11), (3, 14), (7, 14), (10, 12)]],
    "E": [[(10, 0), (0, 0), (0, 14), (10, 14)], [(0, 7), (7, 7)]],
    "F": [[(10, 0), (0, 0), (0, 14)], [(0, 7), (7, 7)]],
    "H": [[(0, 0), (0, 14)], [(10, 0), (10, 14)], [(0, 7), (10, 7)]],
    "K": [[(0, 0), (0, 14)], [(10, 0), (0, 8)], [(3, 6), (10, 14)]],
    "M": [[(0, 14), (0, 0), (5, 8), (10, 0), (10, 14)]],
    "N": [[(0, 14), (0, 0), (10, 14), (10, 0)]],
    "P": [[(0, 14), (0, 0), (7, 0), (10, 2), (10, 5), (7, 7), (0, 7)]],
    "R": [[(0, 14), (0, 0), (7, 0), (10, 2), (10, 5), (7, 7), (0, 7)], [(5, 7), (10, 14)]],
    "T": [[(0, 0), (10, 0)], [(5, 0), (5, 14)]],
    "U": [[(0, 0), (0, 11), (3, 14), (7, 14), (10, 11), (10, 0)]],
    "W": [[(0, 0), (2, 14), (5, 6), (8, 14), (10, 0)]],
    "X": [[(0, 0), (10, 14)], [(10, 0), (0, 14)]],
    "Y": [[(0, 0), (5, 7), (10, 0)], [(5, 7), (5, 14)]],
    "3": [[(0, 1), (3, 0), (8, 0), (10, 2), (10, 5), (7, 7), (3, 7)],
          [(7, 7), (10, 9), (10, 12), (8, 14), (3, 14), (0, 13)]],
    "4": [[(7, 14), (7, 0), (0, 10), (10, 10)]],
    "7": [[(0, 0), (10, 0), (4, 14)]],
    "9": [[(10, 7), (3, 7), (0, 5), (0, 2), (3, 0), (7, 0), (10, 2), (10, 10), (7, 14), (2, 14)]],
}
assert set(GLYPHS) == set(ALPHABET)
WIDTH, HEIGHT = 200, 70
INK = ("#1f2937", "#1e3a5f", "#3b2f5c", "#14532d", "#4a2c1d")
_rng = secrets.SystemRandom()


def _u(a: float, b: float) -> float:
    return _rng.uniform(a, b)


def _f(v: float) -> str:
    return f"{v:.1f}"


def _wobbly(points: list[tuple[float, float]]) -> str:
    """Path data through the points, each segment split and bent a little at random."""
    if _rng.random() < 0.5:
        points = points[::-1]  # stroke direction says nothing either
    x, y = points[0]
    d = [f"M{_f(x)} {_f(y)}"]
    for nx, ny in points[1:]:
        for step in range(1, 3):
            tx = x + (nx - x) * step / 2 + _u(-0.8, 0.8)
            ty = y + (ny - y) * step / 2 + _u(-0.8, 0.8)
            if _rng.random() < 0.6:
                cx = (x + tx) / 2 + _u(-1.5, 1.5)
                cy = (y + ty) / 2 + _u(-1.5, 1.5)
                d.append(f"Q{_f(cx)} {_f(cy)} {_f(tx)} {_f(ty)}")
            else:
                d.append(f"L{_f(tx)} {_f(ty)}")
            x, y = tx, ty
    return " ".join(d)


def _path(d: str, width: float, ink: str | None = None) -> str:
    return (f'<path d="{d}" fill="none" stroke="{ink or _rng.choice(INK)}" stroke-width="{_f(width)}" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def _glyph_strokes(char: str, index: int) -> list[str]:
    angle = math.radians(_u(-18, 18))
    sx, sy, shear = _u(2.0, 2.5), _u(2.3, 2.8), _u(-0.2, 0.2)
    cx = 24 + index * 38 + _u(-3, 3)
    cy = HEIGHT / 2 + _u(-4, 4)
    ink, width = _rng.choice(INK), _u(2.6, 3.4)  # one pen per glyph, so a person can tell them apart
    cos, sin = math.cos(angle), math.sin(angle)
    out = []
    for stroke in GLYPHS[char]:
        pts = []
        for gx, gy in stroke:
            x, y = (gx - 5) * sx, (gy - 7) * sy
            x += shear * y
            pts.append((cx + x * cos - y * sin + _u(-0.8, 0.8), cy + x * sin + y * cos + _u(-0.8, 0.8)))
        out.append(_path(_wobbly(pts), width, ink))
    return out


def _noise() -> list[str]:
    out = []
    for _ in range(_rng.randint(4, 6)):  # curves that cross the text
        x0, x1 = _u(-10, 60), _u(140, 210)
        d = (f"M{_f(x0)} {_f(_u(5, 65))} C{_f(_u(30, 100))} {_f(_u(-20, 90))} "
             f"{_f(_u(100, 170))} {_f(_u(-20, 90))} {_f(x1)} {_f(_u(5, 65))}")
        out.append(_path(d, _u(1.0, 2.0)))
    for _ in range(_rng.randint(4, 6)):  # short strokes like a glyph part, same attributes
        pts = [(_u(5, 195), _u(8, 62))]
        for _ in range(_rng.randint(1, 2)):
            pts.append((pts[-1][0] + _u(-9, 9), pts[-1][1] + _u(-9, 9)))
        out.append(_path(_wobbly(pts), _u(1.4, 2.6)))
    for _ in range(_rng.randint(15, 30)):
        out.append(f'<circle cx="{_f(_u(0, WIDTH))}" cy="{_f(_u(0, HEIGHT))}" '
                   f'r="{_f(_u(0.5, 1.6))}" fill="{_rng.choice(INK)}"/>')
    return out


def render_svg(answer: str) -> str:
    """data: URI of an SVG that draws `answer`. Elements are shuffled; none carries the answer."""
    elements = [s for i, ch in enumerate(answer) for s in _glyph_strokes(ch, i)] + _noise()
    _rng.shuffle(elements)
    bg = f"#{_rng.randint(0xf0, 0xff):02x}{_rng.randint(0xf0, 0xff):02x}{_rng.randint(0xe8, 0xff):02x}"
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" '
           f'width="{WIDTH}" height="{HEIGHT}"><rect width="{WIDTH}" height="{HEIGHT}" fill="{bg}"/>'
           + "".join(elements) + "</svg>")
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode()).decode()
