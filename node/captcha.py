"""CAPTCHA (issue #91): ALTCHA, an open-source proof-of-work CAPTCHA, run entirely by the node.

The node issues an ALTCHA challenge (https://altcha.org, library `altcha` on PyPI, MIT), signed
with an HMAC key that exists only in this process. The browser's `<altcha-widget>` (npm `altcha`,
bundled in web/, no CDN) finds the proof of work in a Web Worker and sends back the payload. No
third party ever sees the visitor: nothing leaves the machine, so it works offline too.

Algorithm: PBKDF2/SHA-256 with COST iterations per attempt and a 1-byte prefix (~256 attempts
on average); about half a second in a browser, the same for every challenge. A wrong, altered or
foreign payload fails the HMAC or the proof; an expired one fails ALTCHA's `expiresAt` and ours.

What stays the same around it: each challenge has a single-use `challenge_id` bound to its
purpose ("login" or "tracker") and lives TTL seconds; the payload must belong to that exact
challenge (its HMAC signature is stored and compared), so a solved payload can't be replayed or
moved to another challenge. Issuance has a per-client rate limit, memory is bounded per client
and in total, `verify` turns a solved challenge into a single-use pass for the tracker (#26), and
the local automation exemption for attacks/ and tests is unchanged.

This is friction against cheap automation, not a strong control: a script can pay the proof of
work too. MFA and the 5-failure lockout (node/auth.py) stay the real defence of the officer login.

State lives in process memory behind a lock, like the sessions: challenges and passes are keyed
by the SHA-256 of their token, and only the expected signature is kept. Memory is bounded: each
client holds at most MAX_PENDING live challenges (a new one evicts its own oldest), and when the
global cap is reached the oldest challenge of the client holding the most is evicted, so a flood
from some clients can't deny challenges to the rest. Expired challenges stop counting at once (a
bounded list remembers them for a while, to answer EXPIRED instead of USED). Nothing personal is
stored; signatures are compared in constant time and payloads are never logged.
"""
import hashlib
import hmac
import math
import os
import secrets
import sys
import threading
import time
from collections import OrderedDict, deque
from dataclasses import dataclass, field
from typing import Literal

import altcha
from fastapi import HTTPException
from pydantic import Field

from common import config
from common.schemas import Strict
from common.util import now

TTL = 120
GRACE = 300  # an expired challenge is remembered this long so it answers EXPIRED, not USED
TOKEN_RE = r"^[A-Za-z0-9_-]{22,128}$"
ANSWER_MAX = 4096    # an ALTCHA payload: base64 of the challenge plus the solution (~700 bytes)
ALGORITHM = "PBKDF2/SHA-256"
COST = 20_000        # PBKDF2 iterations per attempt
# (challenges, seconds) per client.
ISSUE_LIMITS = {"altcha": (20, 60)}
MAX_LIVE = 2000      # live challenges kept at once (all clients); beyond it, eviction, never 429
MAX_PENDING = 10     # live challenges per client; a new one evicts that client's oldest
MAX_EXPIRED = 2000   # expired challenges remembered for GRACE (oldest forgotten first)
MAX_PASSES = 2000
MAX_CLIENTS = 5000
AUTOMATION_ENV = "ARCO_CAPTCHA_AUTOMATION"
AUTOMATION_HEADER = "x-arco-automation"
CODES = ("CAPTCHA_REQUIRED", "CAPTCHA_INVALID", "CAPTCHA_EXPIRED", "CAPTCHA_USED")

Purpose = Literal["login", "tracker"]
Kind = Literal["altcha"]


class ChallengeRequest(Strict):
    purpose: Purpose
    kind: Kind = "altcha"


class CaptchaVerifyRequest(Strict):
    challenge_id: str = Field(pattern=TOKEN_RE, repr=False)
    answer: str = Field(min_length=1, max_length=ANSWER_MAX, repr=False)
    purpose: Literal["tracker"]


@dataclass
class _Challenge:
    purpose: str
    kind: str
    answer: bytes = field(repr=False)  # the HMAC signature of the ALTCHA challenge
    expires: float
    client: str = field(repr=False)


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _signature(payload: str) -> bytes:
    """The challenge signature inside an ALTCHA payload; b"" if it isn't one."""
    try:
        return (altcha.Payload.from_base64(payload).challenge.signature or "").encode()
    except Exception:  # anything that isn't a well-formed payload
        return b""


class Captcha:
    def __init__(self, clock=None, *, max_live: int = MAX_LIVE, max_pending: int = MAX_PENDING,
                 max_expired: int = MAX_EXPIRED, max_passes: int = MAX_PASSES,
                 max_clients: int = MAX_CLIENTS, automation_key: str | None = None, cost: int = COST):
        self.clock = clock or now
        self.max_live, self.max_pending, self.max_expired = max_live, max_pending, max_expired
        self.max_passes, self.max_clients = max_passes, max_clients
        self.automation_key = automation_key  # set only by setup_automation() or by tests
        self.cost = cost
        self._hmac_key = secrets.token_bytes(32)  # this process only: a restart voids old challenges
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
        with self._lock:  # charge before signing anything: a refused client costs no CPU
            t = self.clock()
            self._purge(t)
            retry = self._charge(client, kind, t)
        if retry:
            raise HTTPException(429, "RATE_LIMIT", headers={"Retry-After": str(retry)})
        challenge = altcha.create_challenge(ALGORITHM, self.cost, expires_at=int(time.time()) + TTL,
                                            hmac_secret=self._hmac_key, data={"purpose": purpose})
        challenge_id = secrets.token_urlsafe(24)  # 192 bits
        with self._lock:
            self._store(_digest(challenge_id),
                        _Challenge(purpose, kind, challenge.signature.encode(), t + TTL, client))
        return {"challenge_id": challenge_id, "kind": kind, "challenge": challenge.to_dict(), "expires_in": TTL}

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
        # The payload must be the one for this challenge (not another solved one) and must verify.
        if not hmac.compare_digest(_signature(answer), entry.answer):
            raise HTTPException(400, "CAPTCHA_INVALID")
        try:
            result = altcha.verify_solution(answer, self._hmac_key)
        except Exception:
            raise HTTPException(400, "CAPTCHA_INVALID") from None
        if result.expired:
            raise HTTPException(400, "CAPTCHA_EXPIRED")
        if not result.verified:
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
