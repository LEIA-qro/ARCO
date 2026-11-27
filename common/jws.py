"""Signatures (STUB) and claim checks (real).

TODO(Santiago, DS1): replace sign/verify with EdDSA JWS (PyJWT, Ed25519 keys from the signed
config), keeping the signatures. check_request and subject_commit are already real (C13, C20).
"""
import hashlib
import hmac
import json
import os

from .util import b64, canon, now, ub64

STUB_PREFIX = "STUB-UNSIGNED."
MAX_REQUEST_TTL = 60
CLOCK_SKEW = 30


class ClaimError(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


def sign(claims: dict, sk=None) -> str:
    return STUB_PREFIX + b64(canon(claims))


def verify(token: str, vk=None) -> dict:
    if not token.startswith(STUB_PREFIX):
        raise ClaimError("BAD_SIGNATURE")
    return json.loads(ub64(token[len(STUB_PREFIX):]))


def new_salt() -> str:
    return b64(os.urandom(32))


def subject_commit(salt_b64: str, subject: dict) -> str:
    """HMAC-SHA256(key=salt, msg=canon(subject)). Hides the CURP, binds the answer to it (C20)."""
    return "hmac-sha256:" + hmac.new(ub64(salt_b64), canon(subject), hashlib.sha256).hexdigest()


def check_request(claims: dict, env: dict, me: str, at: int | None = None) -> None:
    """Custodian-side checks after opening the envelope (C13, C20). Raises ClaimError."""
    t = now() if at is None else at
    if env["from"] != claims["iss"] or env["to"] != me or claims["aud"] != me:
        raise ClaimError("BAD_CLAIMS")
    if not 0 < claims["exp"] - claims["iat"] <= MAX_REQUEST_TTL or claims["iat"] > t + CLOCK_SKEW:
        raise ClaimError("BAD_CLAIMS")
    if claims["exp"] <= t:
        raise ClaimError("EXPIRED")
    subject = {k: v for k, v in claims["subject"].items() if v is not None}
    if not hmac.compare_digest(subject_commit(claims["subject_salt"], subject), claims["subject_commit"]):
        raise ClaimError("SUBJECT_COMMIT_MISMATCH")
