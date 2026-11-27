"""Envelope encryption. STUB: no encryption yet.

TODO(Santiago, DS1): replace seal/open_ with X25519 (+ ML-KEM-768 if the spike passes)
+ HKDF-SHA256 + AES-256-GCM, keeping these exact signatures (BLUEPRINT §2.Q4). Callers pass
None for keys today; switch them to the node keys when the real version lands.
"""
import hashlib

from .util import b64, canon, ub64

ALG = "STUB-NONE"


def seal(pt: bytes, rcpt_x_pub, rcpt_kem_ek, sender: str, rcpt: str) -> dict:
    return {"v": 1, "alg": ALG, "from": sender, "to": rcpt,
            "epk": "", "kem_ct": "", "nonce": "", "ct": b64(pt)}


def open_(env: dict, my_x_priv, my_kem_dk, me: str) -> bytes:
    if env["to"] != me or env["alg"] != ALG:
        raise ValueError("wrong recipient/alg")
    return ub64(env["ct"])


def envelope_hash(env: dict) -> str:
    """req_hash: SHA-256 over the envelope as sent, never over plaintext (C8). Real, not a stub."""
    return "sha256:" + hashlib.sha256(canon(env)).hexdigest()
