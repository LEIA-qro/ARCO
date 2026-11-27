"""Rust <-> Python interoperability (#29). Each side seals, signs and hashes; the other side opens and
verifies. Skipped when the arco_core wheel isn't installed (the Python path is then what runs)."""
import hashlib
import hmac
import os

import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from kyber_py.ml_kem import ML_KEM_768

from common import crypto, jws
from common.util import b64, canon, ub64

try:
    import arco_core as rust
except ImportError:
    rust = None
if not hasattr(rust, "seal"):  # the source folder alone imports as an empty namespace package
    pytest.skip("arco_core wheel not installed", allow_module_level=True)

PT = '{"subject":{"curp":"XXAA050312HQTXXXA1"},"municipio":"Querétaro"}'.encode()
CLAIMS = {"iss": "sejuve", "aud": "registro_civil", "jti": "9f1c", "iat": 1764259200, "exp": 1764259260,
          "municipios": ["Querétaro", "Peñamiller"], "n": [1, 2.5, None, True]}


def py_keys():
    x_sk = os.urandom(32)
    ek, dk = ML_KEM_768.keygen()
    return x_sk, crypto.x25519_public(x_sk), ek, dk


def rust_keys():
    x_sk, x_pub = rust.x25519_keygen()
    ek, dk = rust.kem_keygen()
    return x_sk, x_pub, ek, dk


KEYGENS = {"py-keys": py_keys, "rust-keys": rust_keys}


@pytest.mark.parametrize("keygen", KEYGENS.values(), ids=KEYGENS.keys())
def test_rust_seal_python_open(keygen):
    x_sk, x_pub, ek, dk = keygen()
    env = rust.seal(PT, x_pub, ek, "sejuve", "registro_civil")
    assert env["alg"] == crypto.ALG and set(env) == {*crypto.HDR_KEYS, "nonce", "ct"}
    assert crypto._open_py(env, x_sk, dk, "registro_civil") == PT


@pytest.mark.parametrize("keygen", KEYGENS.values(), ids=KEYGENS.keys())
def test_python_seal_rust_open(keygen):
    x_sk, x_pub, ek, dk = keygen()
    env = crypto._seal_py(PT, x_pub, ek, "sejuve", "registro_civil")
    assert rust.open_(env, x_sk, dk, "registro_civil") == PT


def test_non_ascii_node_names_give_the_same_aad():
    """The header AAD is canon() in Python and serde_json in Rust; both must keep UTF-8 as is."""
    x_sk, x_pub, ek, dk = py_keys()
    env = crypto._seal_py(PT, x_pub, ek, "nodo-ñ", "querétaro")
    assert rust.open_(env, x_sk, dk, "querétaro") == PT
    env = rust.seal(PT, x_pub, ek, "nodo-ñ", "querétaro")
    assert crypto._open_py(env, x_sk, dk, "querétaro") == PT


def flip(text: str) -> str:
    raw = bytearray(ub64(text))
    raw[-1] ^= 1
    return b64(bytes(raw))


@pytest.mark.parametrize("patch,me", [
    ({"ct": "flip"}, "registro_civil"), ({"nonce": "flip"}, "registro_civil"),
    ({"epk": "flip"}, "registro_civil"), ({"kem_ct": "flip"}, "registro_civil"),
    ({"from": "finanzas"}, "registro_civil"), ({"to": "cea"}, "cea"), ({}, "cea"),
    ({"v": 2}, "registro_civil"), ({"v": True}, "registro_civil"), ({"alg": "STUB-NONE"}, "registro_civil"),
    ({"epk": b64(bytes(32))}, "registro_civil"), ({"ct": None}, "registro_civil"),
])
def test_both_sides_reject_the_same_tampering(patch, me):
    x_sk, x_pub, ek, dk = py_keys()
    for seal in (rust.seal, crypto._seal_py):
        env = seal(PT, x_pub, ek, "sejuve", "registro_civil")
        env.update({k: flip(env[k]) if v == "flip" else v for k, v in patch.items()})
        with pytest.raises(ValueError):
            rust.open_(env, x_sk, dk, me)
        with pytest.raises(crypto.EnvelopeError):
            crypto._open_py(env, x_sk, dk, me)


def test_rust_rejects_missing_fields_and_bad_keys():
    x_sk, x_pub, ek, dk = py_keys()
    env = rust.seal(PT, x_pub, ek, "sejuve", "registro_civil")
    with pytest.raises(ValueError):
        rust.open_({k: v for k, v in env.items() if k != "nonce"}, x_sk, dk, "registro_civil")
    with pytest.raises(ValueError):
        rust.open_(env, x_sk, dk[:-1], "registro_civil")
    with pytest.raises(ValueError):
        rust.seal(PT, x_pub[:31], ek, "sejuve", "cea")
    with pytest.raises(ValueError):
        rust.seal(PT, x_pub, ek[:1000], "sejuve", "cea")


def test_key_derivations_match():
    x_sk, _, ek, dk = rust_keys()
    assert rust.x25519_public(x_sk) == crypto.x25519_public(x_sk)
    assert crypto.kem_public(dk) == ek  # Rust's dk uses the same FIPS 203 layout as kyber-py's
    seed = os.urandom(32)
    assert rust.ed25519_public(seed) == Ed25519PrivateKey.from_private_bytes(seed).public_key().public_bytes_raw()


def test_rust_and_python_tokens_are_identical():
    seed = os.urandom(32)
    vk = Ed25519PrivateKey.from_private_bytes(seed).public_key().public_bytes_raw()
    token = rust.sign(canon(CLAIMS), seed)
    assert token == jws._sign_py(canon(CLAIMS), seed)
    assert rust.verify(token, vk) == canon(CLAIMS)
    assert jws._verify_py(token, vk) == canon(CLAIMS)


@pytest.mark.parametrize("mutate", [
    lambda t: t[:-2] + ("A" if t[-2] != "A" else "B") + t[-1],     # signature
    lambda t: t.replace(t.split(".")[1], b64(b'{"aud":"finanzas"}')),  # payload
    lambda t: b64(b'{"alg":"none","typ":"JWT"}') + t[t.index("."):],  # header
    lambda t: t + ".x", lambda t: "", lambda t: "STUB-UNSIGNED.e30",
])
def test_both_verifiers_reject_the_same_tokens(mutate):
    seed = os.urandom(32)
    vk = Ed25519PrivateKey.from_private_bytes(seed).public_key().public_bytes_raw()
    bad = mutate(rust.sign(canon(CLAIMS), seed))
    with pytest.raises(ValueError):
        rust.verify(bad, vk)
    with pytest.raises(Exception):
        jws._verify_py(bad, vk)


def test_wrong_key_rejected_by_rust():
    token = rust.sign(canon(CLAIMS), os.urandom(32))
    other = Ed25519PrivateKey.generate().public_key().public_bytes_raw()
    with pytest.raises(ValueError):
        rust.verify(token, other)


def test_hashes_match():
    env = {"v": 1, "alg": crypto.ALG, "from": "sejuve", "to": "cea", "epk": "a", "kem_ct": "b", "nonce": "c",
           "ct": "d", "nota": "Querétaro"}
    assert rust.envelope_hash(canon(env)) == "sha256:" + hashlib.sha256(canon(env)).hexdigest()
    salt, subject = os.urandom(32), {"curp": "XXAA050312HQTXXXA1"}
    assert rust.subject_commit(salt, canon(subject)) == \
        "hmac-sha256:" + hmac.new(salt, canon(subject), hashlib.sha256).hexdigest()


def test_dispatch_uses_rust_unless_forced_to_python():
    from common import native
    assert native.core is (None if os.environ.get("ARCO_PURE_PYTHON") == "1" else rust)
