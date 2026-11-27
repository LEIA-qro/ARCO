"""Hybrid envelope: X25519 + ML-KEM-768 -> HKDF-SHA256 -> AES-256-GCM (BLUEPRINT §2.Q4).

Keys are raw bytes: X25519 32 B, ML-KEM-768 ek 1184 B and dk 2400 B (FIPS 203 layout). The
recipient's public keys come from the signed registry (common/keys.peer), never from the envelope.
The header (v, alg, from, to, epk, kem_ct) is the AAD and also goes into the HKDF info, so changing
any of it makes the envelope fail to open. kyber-py is pure Python and not constant-time, so when
arco_core (Rust, #29) is installed seal/open_ use it; the _py functions stay as the reference.
"""
import hashlib
import os

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from kyber_py.ml_kem import ML_KEM_768

from .native import core as _rust
from .util import b64, canon, ub64

ALG = "X25519+ML-KEM-768/HKDF-SHA256/AES-256-GCM"
HDR_KEYS = ("v", "alg", "from", "to", "epk", "kem_ct")
KDF_INFO = b"ARCO-envelope-v1\x00"
X_LEN, EK_LEN, DK_LEN, KEM_CT_LEN, NONCE_LEN = 32, 1184, 2400, 1088, 12


class EnvelopeError(ValueError):
    """The envelope doesn't open. One error for every cause, so a caller can't tell which check failed."""


def x25519_keygen() -> tuple[bytes, bytes]:
    """Returns (private, public), 32 bytes each."""
    if _rust:
        return _rust.x25519_keygen()
    sk = X25519PrivateKey.generate()
    return sk.private_bytes_raw(), sk.public_key().public_bytes_raw()


def x25519_public(sk: bytes) -> bytes:
    return X25519PrivateKey.from_private_bytes(sk).public_key().public_bytes_raw()


def kem_keygen() -> tuple[bytes, bytes]:
    """Returns (ek, dk) for ML-KEM-768."""
    return _rust.kem_keygen() if _rust else ML_KEM_768.keygen()


def kem_public(dk: bytes) -> bytes:
    """FIPS 203 stores the encapsulation key inside dk: dk_pke (1152) || ek (1184) || H(ek) || z."""
    if len(dk) != DK_LEN:
        raise ValueError("ML-KEM-768 dk must be 2400 bytes")
    return dk[1152:1152 + EK_LEN]


def _kdf(ss: bytes, aad: bytes) -> bytes:
    return HKDF(hashes.SHA256(), 32, salt=None, info=KDF_INFO + aad).derive(ss)


def seal(pt: bytes, rcpt_x_pub: bytes, rcpt_kem_ek: bytes, sender: str, rcpt: str) -> dict:
    if _rust is None:
        return _seal_py(pt, rcpt_x_pub, rcpt_kem_ek, sender, rcpt)
    try:
        return _rust.seal(pt, rcpt_x_pub, rcpt_kem_ek, sender, rcpt)
    except ValueError as exc:
        raise EnvelopeError(str(exc)) from None


def open_(env: dict, my_x_priv: bytes, my_kem_dk: bytes, me: str) -> bytes:
    if _rust is None:
        return _open_py(env, my_x_priv, my_kem_dk, me)
    try:
        return _rust.open_(dict(env), my_x_priv, my_kem_dk, me)
    except (ValueError, TypeError):
        raise EnvelopeError("envelope does not open") from None


def _seal_py(pt: bytes, rcpt_x_pub: bytes, rcpt_kem_ek: bytes, sender: str, rcpt: str) -> dict:
    if len(rcpt_x_pub) != X_LEN or len(rcpt_kem_ek) != EK_LEN:
        raise EnvelopeError("recipient keys have the wrong length")
    eph = X25519PrivateKey.generate()
    ss_x = eph.exchange(X25519PublicKey.from_public_bytes(rcpt_x_pub))
    # kyber-py 1.2.0 returns (shared key, ciphertext); checked with the C5 test and pinned.
    ss_k, kem_ct = ML_KEM_768.encaps(rcpt_kem_ek)
    hdr = {"v": 1, "alg": ALG, "from": sender, "to": rcpt,
           "epk": b64(eph.public_key().public_bytes_raw()), "kem_ct": b64(kem_ct)}
    aad = canon(hdr)
    nonce = os.urandom(NONCE_LEN)
    ct = AESGCM(_kdf(ss_x + ss_k, aad)).encrypt(nonce, pt, aad)
    return {**hdr, "nonce": b64(nonce), "ct": b64(ct)}


def _open_py(env: dict, my_x_priv: bytes, my_kem_dk: bytes, me: str) -> bytes:
    try:
        if env["to"] != me or env["alg"] != ALG or env["v"] != 1:
            raise EnvelopeError("wrong recipient/alg")
        aad = canon({k: env[k] for k in HDR_KEYS})
        epk, kem_ct, nonce = ub64(env["epk"]), ub64(env["kem_ct"]), ub64(env["nonce"])
        if len(epk) != X_LEN or len(kem_ct) != KEM_CT_LEN or len(nonce) != NONCE_LEN:
            raise EnvelopeError("bad lengths")
        # X25519 rejects an all-zero shared secret (low-order epk) with ValueError.
        ss_x = X25519PrivateKey.from_private_bytes(my_x_priv).exchange(X25519PublicKey.from_public_bytes(epk))
        # ML-KEM never fails here (implicit rejection): a bad kem_ct gives a wrong key and GCM fails.
        ss_k = ML_KEM_768.decaps(my_kem_dk, kem_ct)
        return AESGCM(_kdf(ss_x + ss_k, aad)).decrypt(nonce, ub64(env["ct"]), aad)
    except EnvelopeError:
        raise
    except (KeyError, TypeError, ValueError, InvalidTag):
        raise EnvelopeError("envelope does not open") from None


def envelope_hash(env: dict) -> str:
    """req_hash: SHA-256 over the envelope as sent, never over plaintext (C8)."""
    if _rust:
        return _rust.envelope_hash(canon(env))
    return "sha256:" + hashlib.sha256(canon(env)).hexdigest()
