"""EdDSA JWS (#12): round trip, tampering, wrong key and header tricks."""
import asyncio
import json

import httpx
import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey, Ed25519PublicKey

from common import crypto, jws, keys
from common.util import b64, canon, now, ub64

CLAIMS = {"iss": "sejuve", "aud": "registro_civil", "jti": "9f1c", "iat": 1764259200, "exp": 1764259260,
          "subject": {"curp": "XXAA050312HQTXXXA1"}, "nombre": "Querétaro"}


@pytest.fixture(scope="module")
def pair():
    sk = Ed25519PrivateKey.generate()
    return sk.private_bytes_raw(), sk.public_key().public_bytes_raw()


def test_round_trip_and_deterministic(pair):
    sk, vk = pair
    token = jws.sign(CLAIMS, sk)
    assert jws.verify(token, vk) == CLAIMS
    assert jws.sign(CLAIMS, sk) == token  # same claims, same bytes: what the Rust core must match


def test_header_is_the_fixed_eddsa_header(pair):
    sk, _ = pair
    header = json.loads(ub64(jws.sign(CLAIMS, sk).split(".")[0]))
    assert header == {"alg": "EdDSA", "typ": "JWT"}


def test_standard_library_accepts_our_tokens(pair):
    sk, vk = pair
    decoded = jwt.decode(jws.sign(CLAIMS, sk), Ed25519PublicKey.from_public_bytes(vk), algorithms=["EdDSA"],
                         options={"verify_exp": False, "verify_aud": False, "verify_iat": False})
    assert decoded == CLAIMS


def test_modified_payload_fails(pair):
    sk, vk = pair
    header, _, sig = jws.sign(CLAIMS, sk).split(".")
    forged = b64(canon({**CLAIMS, "aud": "finanzas"}))
    with pytest.raises(jws.ClaimError, match="BAD_SIGNATURE"):
        jws.verify(f"{header}.{forged}.{sig}", vk)


def test_wrong_key_fails(pair):
    sk, _ = pair
    other = Ed25519PrivateKey.generate().public_key().public_bytes_raw()
    with pytest.raises(jws.ClaimError, match="BAD_SIGNATURE"):
        jws.verify(jws.sign(CLAIMS, sk), other)


@pytest.mark.parametrize("header", [{"alg": "none", "typ": "JWT"}, {"alg": "HS256", "typ": "JWT"},
                                    {"alg": "EdDSA", "typ": "JWT", "kid": "cea"}, {"typ": "JWT", "alg": "EdDSA"}])
def test_other_headers_are_rejected(pair, header):
    sk, vk = pair
    _, payload, sig = jws.sign(CLAIMS, sk).split(".")
    with pytest.raises(jws.ClaimError, match="BAD_SIGNATURE"):
        jws.verify(f"{b64(json.dumps(header).encode())}.{payload}.{sig}", vk)
    with pytest.raises(jws.ClaimError, match="BAD_SIGNATURE"):
        jws.verify(f"{b64(json.dumps(header).encode())}.{payload}.", vk)


@pytest.mark.parametrize("token", ["", "a.b", "a.b.c.d", "STUB-UNSIGNED.e30", "..."])
def test_malformed_tokens_are_rejected(pair, token):
    with pytest.raises(jws.ClaimError, match="BAD_SIGNATURE"):
        jws.verify(token, pair[1])


def test_missing_keys_never_mean_unsigned(pair):
    with pytest.raises(ValueError):
        jws.sign(CLAIMS)
    with pytest.raises(jws.ClaimError):
        jws.verify(jws.sign(CLAIMS, pair[0]))


def test_non_object_payload_is_rejected(pair):
    sk, vk = pair
    signing_input = jws.HEADER_B64 + "." + b64(b"[1,2]")
    sig = Ed25519PrivateKey.from_private_bytes(sk).sign(signing_input.encode())
    with pytest.raises(jws.ClaimError):
        jws.verify(signing_input + "." + b64(sig), vk)


def test_custodian_rejects_a_request_signed_by_another_node(arco):
    """CEA signs a request as if it were SEJUVE: the envelope opens, the signature doesn't verify."""
    nodes = arco["nodes"]
    t = now()
    claims = {"iss": "sejuve", "aud": "registro_civil", "jti": "forged-1", "iat": t, "exp": t + 60}
    rc = nodes["registro_civil"].keys.public()
    env = crypto.seal(jws.sign(claims, nodes["cea"].keys.ed25519).encode(), ub64(rc["x_pub"]),
                      ub64(rc["kem_ek"]), "sejuve", "registro_civil")
    with pytest.raises(httpx.HTTPStatusError) as err:
        asyncio.run(arco["post"]("registro_civil", "/v1/query", env))
    assert err.value.response.json()["detail"] == "BAD_SIGNATURE"
    last = nodes["registro_civil"].audit.entries()[-1]
    assert last["decision"] == "incident" and last["reason"] == "BAD_SIGNATURE" and last["peer"] == "sejuve"


def test_node_refuses_to_start_with_keys_not_in_the_registry(arco, tmp_path):
    from node.app import Node
    keys.save(tmp_path / "cea", keys.generate())
    with pytest.raises(keys.MissingKeys, match="no coinciden"):
        Node("cea")
