"""Self-hosted CAPTCHA (issue #91): server-generated challenges, single use, 120 s, in memory.

Two kinds, both built and checked here with the standard library only:
- `imagen`: a 3 x 3 grid of pictures and "Selecciona todas las imágenes con …". Each picture is
  drawn for that challenge by node/captcha_png.py (one object of node/captcha_figuras.py, never
  the same pixels twice) and is never used again. Between 2 and 4 of the 9 show the object asked
  for; the answer is the exact set of their positions ("0,4,7"), with no tolerance: every set of
  2, 3 or 4 tiles is equally likely, so a blind guess is right once in 246 (0.41 %).
- `texto`: the accessible alternative, a Spanish arithmetic question. A bot reads it as easily as
  a screen reader does, so it gets a much stricter issuance limit. That is an accessibility
  trade-off, stated as such.

This is friction against cheap automation, not a strong control: MFA and the 5-failure lockout
(node/auth.py) stay the real defence of the officer login. A vision model can name the objects,
and a solved CAPTCHA is enough to spend someone else's 5 attempts (the lockout is per account).

State lives in process memory behind a lock, like the sessions: challenges and passes are keyed
by the SHA-256 of their token, and only the answer is kept (no picture is stored). Memory is
bounded: each client holds at most MAX_PENDING live challenges (a new one evicts its own oldest),
and when the global cap is reached the oldest challenge of the client holding the most is evicted,
so a flood from some clients can't deny challenges to the rest. Expired challenges stop counting
at once (a bounded list remembers them for a while, to answer EXPIRED instead of USED). Each
client also has an issuance rate limit, charged before anything is drawn. Nothing personal is
stored; answers are compared in constant time and never logged.
"""
import hashlib
import hmac
import math
import os
import secrets
import sys
import threading
from collections import OrderedDict, deque
from dataclasses import dataclass, field
from typing import Literal

from fastapi import HTTPException
from pydantic import Field

from common import config
from common.schemas import Strict
from common.util import now

from . import captcha_png
from .captcha_figuras import CATEGORIAS, FIGURAS

TTL = 120
GRACE = 300  # an expired challenge is remembered this long so it answers EXPIRED, not USED
TOKEN_RE = r"^[A-Za-z0-9_-]{22,128}$"
ANSWER_MAX = 32
# (challenges, seconds) per client. `texto` is machine-readable, so it gets far fewer.
ISSUE_LIMITS = {"imagen": (20, 60), "texto": (5, 300)}
MAX_LIVE = 2000      # live challenges kept at once (all clients); beyond it, eviction, never 429
MAX_PENDING = 10     # live challenges per client; a new one evicts that client's oldest
MAX_EXPIRED = 2000   # expired challenges remembered for GRACE (oldest forgotten first)
MAX_PASSES = 2000
MAX_CLIENTS = 5000
TILES = 9            # 3 x 3
TARGETS = (2, 3, 4)  # how many tiles show the object asked for
# Every subset of those sizes is equally likely, so the best blind guess is 1 / GUESSES.
GUESSES = sum(math.comb(TILES, k) for k in TARGETS)  # 36 + 84 + 126 = 246
PROMPT = "Selecciona todas las imágenes con "
_system = secrets.SystemRandom()
AUTOMATION_ENV = "ARCO_CAPTCHA_AUTOMATION"
AUTOMATION_HEADER = "x-arco-automation"
CODES = ("CAPTCHA_REQUIRED", "CAPTCHA_INVALID", "CAPTCHA_EXPIRED", "CAPTCHA_USED")

Purpose = Literal["login", "tracker"]
Kind = Literal["imagen", "texto"]


class ChallengeRequest(Strict):
    purpose: Purpose
    kind: Kind = "imagen"


class CaptchaVerifyRequest(Strict):
    challenge_id: str = Field(pattern=TOKEN_RE, repr=False)
    answer: str = Field(min_length=1, max_length=ANSWER_MAX, repr=False)
    purpose: Literal["tracker"]


@dataclass(frozen=True)
class _Challenge:
    purpose: str
    kind: str
    answer: bytes = field(repr=False)
    expires: float
    client: str = field(repr=False)


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


class Captcha:
    def __init__(self, clock=None, *, max_live: int = MAX_LIVE, max_pending: int = MAX_PENDING,
                 max_expired: int = MAX_EXPIRED, max_passes: int = MAX_PASSES,
                 max_clients: int = MAX_CLIENTS, automation_key: str | None = None):
        self.clock = clock or now
        self.max_live, self.max_pending, self.max_expired = max_live, max_pending, max_expired
        self.max_passes, self.max_clients = max_passes, max_clients
        self.automation_key = automation_key  # set only by setup_automation() or by tests
        # Insertion order is issuance order, and TTL is constant: the first entry expires first.
        self._challenges: dict[str, _Challenge] = {}
        self._pending: dict[str, OrderedDict] = {}  # client -> digests of its live challenges
        self._expired: OrderedDict[str, tuple[str, float]] = OrderedDict()  # digest -> (purpose, gone)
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
            retry = self._charge(client, kind, t)
        if retry:
            raise HTTPException(429, "RATE_LIMIT", headers={"Retry-After": str(retry)})
        if kind == "imagen":
            target, tiles, answer = grid()
            body = {"image": None, "prompt": PROMPT + FIGURAS[target]["nombre"], "target": FIGURAS[target]["nombre"],
                    "images": [captcha_png.data_uri(png) for png in captcha_png.render_tiles(tiles)]}
        else:
            prompt, answer = arithmetic()
            body = {"image": None, "prompt": prompt, "target": None, "images": None}
        challenge_id = secrets.token_urlsafe(24)  # 192 bits
        with self._lock:
            self._store(_digest(challenge_id), _Challenge(purpose, kind, answer.encode(), t + TTL, client))
        return {"challenge_id": challenge_id, "kind": kind, **body, "expires_in": TTL}

    def _store(self, digest: str, entry: _Challenge) -> None:
        while len(self._pending.get(entry.client, ())) >= self.max_pending:  # its own oldest makes room
            self._drop(next(iter(self._pending[entry.client])))
        while len(self._challenges) >= self.max_live:  # never refuse: evict from the heaviest client
            heaviest = max(self._pending.values(), key=len)
            self._drop(next(iter(heaviest)))
        self._challenges[digest] = entry
        self._pending.setdefault(entry.client, OrderedDict())[digest] = None

    def _drop(self, digest: str) -> _Challenge | None:
        entry = self._challenges.pop(digest, None)
        if entry is not None:
            mine = self._pending.get(entry.client)
            if mine is not None:
                mine.pop(digest, None)
                if not mine:
                    del self._pending[entry.client]
        return entry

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
        while self._challenges:
            digest, entry = next(iter(self._challenges.items()))
            if entry.expires > t:
                break
            self._drop(digest)  # expired: stops counting against any cap right away
            self._expired[digest] = (entry.purpose, entry.expires)
        while self._expired and (len(self._expired) > self.max_expired
                                 or next(iter(self._expired.values()))[1] + GRACE <= t):
            self._expired.popitem(last=False)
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
        entry = expired = None
        if challenge_id:
            digest = _digest(challenge_id)
            with self._lock:
                entry = self._drop(digest)
                if entry is None:
                    expired = self._expired.pop(digest, None)
        if not challenge_id or not answer:
            raise HTTPException(400, "CAPTCHA_REQUIRED")
        if expired is not None and expired[0] == purpose:
            raise HTTPException(400, "CAPTCHA_EXPIRED")
        if entry is None or entry.purpose != purpose:
            raise HTTPException(400, "CAPTCHA_USED")  # used, unknown, evicted or for another purpose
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


class FailureThrottle:
    """Which CAPTCHA failures reach the hub as incidents (H7).

    A failed CAPTCHA costs an attacker nothing, so reporting every one would let a script push
    the real incidents out of the hub's feed (it keeps the last 500). Expired challenges are not
    reported at all: running out of time is not a security event. The rest are reported at most
    once per client per window, and at most `global_limit` per window in total.
    """

    def __init__(self, clock=None, *, window: int = 60, global_limit: int = 10, max_clients: int = 5000):
        self.clock = clock or now
        self.window, self.global_limit, self.max_clients = window, global_limit, max_clients
        self._last: dict[str, float] = {}
        self._recent: deque = deque()
        self._lock = threading.Lock()

    def should_report(self, code: str, client: str) -> bool:
        if code == "CAPTCHA_EXPIRED":
            return False
        with self._lock:
            t = self.clock()
            while self._recent and self._recent[0] <= t - self.window:
                self._recent.popleft()
            if len(self._last) >= self.max_clients:
                self._last = {c: s for c, s in self._last.items() if s > t - self.window}
            last = self._last.get(client)
            if (last is not None and last > t - self.window) or len(self._recent) >= self.global_limit \
                    or len(self._last) >= self.max_clients:
                return False
            self._last[client] = t
            self._recent.append(t)
            return True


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


def grid() -> tuple[str, list[str], str]:
    """A new image challenge: (object asked for, the object on each tile, canonical answer)."""
    target = secrets.choice(CATEGORIAS)
    count = _system.choices(TARGETS, weights=[math.comb(TILES, k) for k in TARGETS])[0]
    chosen = sorted(_system.sample(range(TILES), count))
    others = [c for c in CATEGORIAS if c != target]
    tiles = [target if i in chosen else secrets.choice(others) for i in range(TILES)]
    return target, tiles, ",".join(map(str, chosen))


def normalize(answer: str, kind: str) -> str:
    text = "".join(answer.split())
    if kind == "imagen":  # "7,0,4" -> "0,4,7"; anything that isn't a set of tiles can't match
        parts = text.split(",")
        if not all(len(p) == 1 and p.isascii() and p.isdigit() and int(p) < TILES for p in parts) \
                or len(set(parts)) != len(parts):
            return ""
        return ",".join(sorted(parts))
    text = text.lower().replace("dieciseis", "dieciséis")
    return str(_WORDS.index(text)) if text in _WORDS else text
