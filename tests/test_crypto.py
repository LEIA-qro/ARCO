"""Hybrid envelope (#11, BLUEPRINT §2.Q4): round trip and every way an envelope must fail to open."""
import copy

import pytest
from kyber_py.ml_kem import ML_KEM_768

from common import crypto, keys
from common.util import b64, ub64

PT = b'{"subject":{"curp":"XXAA050312HQTXXXA1"}}'


@pytest.fixture(scope="module")
def pair():
    return keys.generate(), keys.generate()


def seal_to(rcpt: keys.NodeKeys, pt: bytes = PT, sender: str = "sejuve", to: str = "registro_civil") -> dict:
    pub = rcpt.public()
    return crypto.seal(pt, ub64(pub["x_pub"]), ub64(pub["kem_ek"]), sender, to)


def open_with(rcpt: keys.NodeKeys, env: dict, me: str = "registro_civil") -> bytes:
    return crypto.open_(env, rcpt.x25519, rcpt.mlkem768, me)


def flip(text: str, at: int = 0) -> str:
    raw = bytearray(ub64(text))
    raw[at] ^= 1
    return b64(bytes(raw))


def test_kyber_encaps_order_is_key_first():
    """C5: the pinned kyber-py returns (shared key, ciphertext). If this fails, seal() is wrong."""
    ek, dk = ML_KEM_768.keygen()
    key, ct = ML_KEM_768.encaps(ek)
    assert len(key) == 32 and len(ct) == crypto.KEM_CT_LEN and ML_KEM_768.decaps(dk, ct) == key


def test_round_trip_and_no_plaintext_in_envelope(pair):
    rc, _ = pair
    env = seal_to(rc)
    assert env["alg"] == crypto.ALG and set(env) == {*crypto.HDR_KEYS, "nonce", "ct"}
    assert b"XXAA" not in str(env).encode() and PT not in ub64(env["ct"])
    assert open_with(rc, env) == PT


def test_two_seals_of_the_same_message_differ(pair):
    rc, _ = pair
    a, b = seal_to(rc), seal_to(rc)
    assert a["epk"] != b["epk"] and a["kem_ct"] != b["kem_ct"] and a["ct"] != b["ct"]
    assert crypto.envelope_hash(a) != crypto.envelope_hash(b)


def test_modified_ciphertext_fails(pair):
    rc, _ = pair
    env = seal_to(rc)
    for at in (0, len(ub64(env["ct"])) - 1):  # first byte and GCM tag
        with pytest.raises(crypto.EnvelopeError):
            open_with(rc, {**env, "ct": flip(env["ct"], at)})
    with pytest.raises(crypto.EnvelopeError):
        open_with(rc, {**env, "nonce": flip(env["nonce"])})


def test_wrong_recipient_fails(pair):
    rc, cea = pair
    env = seal_to(rc)
    with pytest.raises(crypto.EnvelopeError):
        open_with(cea, env)  # other node's keys, even with the right "to"
    with pytest.raises(crypto.EnvelopeError):
        open_with(rc, env, me="cea")  # right keys, but addressed to someone else
    with pytest.raises(crypto.EnvelopeError):
        open_with(cea, {**env, "to": "cea"}, me="cea")  # re-addressed: the AAD no longer matches


@pytest.mark.parametrize("field", ["from", "to", "v", "alg", "epk", "kem_ct"])
def test_modified_header_fails(pair, field):
    rc, _ = pair
    env = seal_to(rc)
    forged = copy.deepcopy(env)
    forged[field] = {"from": "finanzas", "to": "cea", "v": 2, "alg": "STUB-NONE",
                     "epk": flip(env["epk"]), "kem_ct": flip(env["kem_ct"])}[field]
    me = "cea" if field == "to" else "registro_civil"
    with pytest.raises(crypto.EnvelopeError):
        open_with(rc, forged, me=me)


def test_only_the_x25519_or_only_the_kem_part_is_not_enough(pair):
    rc, cea = pair
    env = seal_to(rc)
    with pytest.raises(crypto.EnvelopeError):
        crypto.open_(env, rc.x25519, cea.mlkem768, "registro_civil")
    with pytest.raises(crypto.EnvelopeError):
        crypto.open_(env, cea.x25519, rc.mlkem768, "registro_civil")


@pytest.mark.parametrize("env_patch", [{"epk": ""}, {"kem_ct": "AAAA"}, {"nonce": "!!"}, {"ct": None}])
def test_malformed_envelopes_raise_one_error_type(pair, env_patch):
    rc, _ = pair
    with pytest.raises(crypto.EnvelopeError):
        open_with(rc, {**seal_to(rc), **env_patch})
    with pytest.raises(crypto.EnvelopeError):
        open_with(rc, {k: v for k, v in seal_to(rc).items() if k != "nonce"})


def test_low_order_ephemeral_key_is_rejected(pair):
    rc, _ = pair
    with pytest.raises(crypto.EnvelopeError):
        open_with(rc, {**seal_to(rc), "epk": b64(bytes(32))})


def test_bad_recipient_keys_are_rejected_before_sealing():
    with pytest.raises(crypto.EnvelopeError):
        crypto.seal(PT, bytes(31), bytes(1184), "sejuve", "cea")
    with pytest.raises(crypto.EnvelopeError):
        crypto.seal(PT, bytes(32), bytes(1000), "sejuve", "cea")


def test_saved_keys_load_back_and_match_registry_entry(tmp_path, monkeypatch):
    from common import config
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    node_key = keys.generate()
    keys.save(tmp_path / "cea", node_key)
    assert keys.load("cea").public() == node_key.public()
    assert len(ub64(node_key.public()["kem_ek"])) == crypto.EK_LEN
    (tmp_path / "cea" / "mlkem768.key").write_bytes(b"short")
    with pytest.raises(keys.MissingKeys):
        keys.load("cea")
    with pytest.raises(keys.MissingKeys):
        keys.load("finanzas")
