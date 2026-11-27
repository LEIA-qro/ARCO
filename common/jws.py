"""EdDSA JWS (compact, RFC 7515/8037) and claim checks (C13, C20).

sign/verify take raw Ed25519 keys: a 32-byte seed and a 32-byte public key. The verifier picks the
key from the signed registry by the envelope's sender, never from the token. The header is fixed
and the payload is canon(claims), so a token is byte-for-byte reproducible (Ed25519 is deterministic)
and the Rust core (arco_core, #29) produces exactly the same string; it's used when installed.
"""
import hashlib
import hmac
import json
import os

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

from .native import core as _rust
from .util import b64, canon, now, ub64

HEADER = {"alg": "EdDSA", "typ": "JWT"}
HEADER_B64 = b64(canon(HEADER))
MAX_REQUEST_TTL = 60
CLOCK_SKEW = 30


class ClaimError(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


def sign(claims: dict, sk=None) -> str:
    if sk is None:
        raise ValueError("sign() needs the node's Ed25519 seed")
    return _rust.sign(canon(claims), sk) if _rust else _sign_py(canon(claims), sk)


def _sign_py(payload: bytes, sk: bytes) -> str:
    signing_input = HEADER_B64 + "." + b64(payload)
    sig = Ed25519PrivateKey.from_private_bytes(sk).sign(signing_input.encode())
    return signing_input + "." + b64(sig)


def verify(token: str, vk=None) -> dict:
    """Returns the claims, or raises ClaimError("BAD_SIGNATURE") for anything that isn't a valid token."""
    try:
        if vk is None:
            raise ValueError
        claims = json.loads(_rust.verify(token, vk) if _rust else _verify_py(token, vk))
        if not isinstance(claims, dict):
            raise ValueError
        return claims
    except (ValueError, TypeError, InvalidSignature):  # binascii.Error and JSONDecodeError are ValueErrors
        raise ClaimError("BAD_SIGNATURE") from None


def _verify_py(token: str, vk: bytes) -> bytes:
    """Signature check only; returns the payload bytes. Raises ValueError or InvalidSignature."""
    header, payload, sig = token.split(".")
    # Only our exact header: no alg=none, no HS256 with the public key, no embedded jwk/kid.
    if header != HEADER_B64:
        raise ValueError
    Ed25519PublicKey.from_public_bytes(vk).verify(ub64(sig), f"{header}.{payload}".encode())
    return ub64(payload)


def new_salt() -> str:
    return b64(os.urandom(32))


def subject_commit(salt_b64: str, subject: dict) -> str:
    """HMAC-SHA256(key=salt, msg=canon(subject)). Hides the CURP, binds the answer to it (C20)."""
    if _rust:
        return _rust.subject_commit(ub64(salt_b64), canon(subject))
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
