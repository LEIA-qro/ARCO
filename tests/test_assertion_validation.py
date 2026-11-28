"""Requester-side checks using real signed and sealed custodian responses (#15)."""
import asyncio

import httpx
import pytest

from common import crypto, jws
from common.util import now, ub64
from node import peers

BODY = {"folio": "SEJ-2026-3f9a1c7e5b2d", "curp": "XXAA050312HQTXXXA1"}


def call(app):
    async def go():
        transport = httpx.ASGITransport(app=app, raise_app_exceptions=False)
        async with httpx.AsyncClient(transport=transport, base_url="http://local") as client:
            return await client.post("/api/verify", json=BODY)
    return asyncio.run(go())


def replace_reply(arco, monkeypatch, changes, *, sender="registro_civil", wrong_key=False, fault=None):
    at, private = now(), []
    monkeypatch.setattr("node.client.now", lambda: at)
    requester, custodian = arco["nodes"]["sejuve"].keys, arco["nodes"]["registro_civil"].keys
    recipient = requester.public()

    async def post(node_id, path, payload, **kwargs):
        original = await arco["post"](node_id, path, payload, **kwargs)
        claims = jws.verify(crypto.open_(original, requester.x25519, requester.mlkem768, "sejuve").decode(),
                            ub64(custodian.public()["ed25519_vk"]))
        if changes.get("status") == "deny":
            claims = {k: claims[k] for k in ("iss", "aud", "jti", "in_reply_to", "req_hash")}
            claims.update(status="deny", code="BAD_CLAIMS", tx_id=claims["in_reply_to"], iat=at)
        else:
            claims.update(iat=at, exp=at + 600)
        claims.update({k: at + v if k in {"iat", "exp"} and type(v) is int else v
                       for k, v in changes.items()})
        token = jws.sign(claims, requester.ed25519 if wrong_key else custodian.ed25519)
        request = jws.verify(crypto.open_(payload, custodian.x25519, custodian.mlkem768,
                                         "registro_civil").decode(), ub64(recipient["ed25519_vk"]))
        private.extend([token, request["subject_salt"]])
        result = crypto.seal(b"\xff" if fault == "utf8" else token.encode(), ub64(recipient["x_pub"]),
                             ub64(recipient["kem_ek"]), sender, "sejuve")
        if fault == "ciphertext":
            result["ct"] = "AA"
        return {} if fault == "shape" else result
    monkeypatch.setattr(peers, "post", post)
    return private


@pytest.mark.parametrize("changes,reason", [
    ({"iat": -601, "exp": -1}, "EXPIRED"),
    ({"iat": -600, "exp": 0}, "EXPIRED"),
    ({"iat": 31, "exp": 631}, "BAD_CLAIMS"),
    ({"exp": 601}, "BAD_CLAIMS"),
    ({"exp": 0}, "BAD_CLAIMS"),
    ({"exp": -1}, "BAD_CLAIMS"),
    ({"purpose_code": "UNEXPECTED-PURPOSE"}, "BAD_CLAIMS"),
    ({"iat": "not-a-timestamp"}, "BAD_CLAIMS"),
    ({"iss": "cea"}, "BAD_CLAIMS"),
    ({"aud": "cea"}, "BAD_CLAIMS"),
    ({"in_reply_to": "other-request"}, "BAD_CLAIMS"),
    ({"req_hash": "sha256:other-envelope"}, "BAD_CLAIMS"),
    ({"subject_commit": "hmac-sha256:" + "0" * 64}, "SUBJECT_COMMIT_MISMATCH"),
    ({"status": "deny", "tx_id": "other-request"}, "BAD_CLAIMS"),
    ({"status": "deny", "iat": 31}, "BAD_CLAIMS"),
])
def test_invalid_signed_response_is_not_used_or_archived(arco, monkeypatch, changes, reason):
    private = replace_reply(arco, monkeypatch, changes)
    assert_rejected(arco, monkeypatch, reason, private)


def assert_rejected(arco, monkeypatch, reason, private):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    response = call(arco["local"])
    assert response.status_code == 502 and response.json() == {"detail": "INVALID_RESPONSE"}
    node = arco["nodes"]["sejuve"]
    entry = node.audit.entries()[-1]
    assert entry["decision"] == "incident" and entry["reason"] == reason
    assert entry["tx_id"] and entry["req_hash"] and entry["peer"] == "registro_civil"
    assert any(e["node"] == "sejuve" and e["kind"] == "incident" and e["reason"] == reason
               and e["tx_id"] == entry["tx_id"] for e in emitted)
    assert not any(e["node"] == "sejuve" and e["kind"] == "allow" for e in emitted)
    with node.expedientes.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM aserciones").fetchone()[0] == 0
    visible = str(node.audit.entries()) + str(emitted) + response.text
    for secret in [BODY["curp"], "UNEXPECTED-PURPOSE", *private]:
        assert secret not in visible
    assert "result" not in entry and "subject_salt" not in entry and "assertion" not in entry


@pytest.mark.parametrize("sender,wrong_key,reason", [
    ("cea", False, "BAD_CLAIMS"),
    ("registro_civil", True, "BAD_SIGNATURE"),
])
def test_reply_sender_and_signature_are_checked(arco, monkeypatch, sender, wrong_key, reason):
    private = replace_reply(arco, monkeypatch, {}, sender=sender, wrong_key=wrong_key)
    assert_rejected(arco, monkeypatch, reason, private)


@pytest.mark.parametrize("fault,reason", [
    ("shape", "BAD_CLAIMS"), ("ciphertext", "BAD_SIGNATURE"), ("utf8", "BAD_SIGNATURE"),
])
def test_unreadable_reply_is_a_controlled_incident(arco, monkeypatch, fault, reason):
    private = replace_reply(arco, monkeypatch, {}, fault=fault)
    assert_rejected(arco, monkeypatch, reason, private)


def test_valid_deny_keeps_its_frozen_contract_without_exp(arco, monkeypatch):
    replace_reply(arco, monkeypatch, {"status": "deny"})
    response = call(arco["local"])
    assert response.status_code == 200
    assert response.json()["results"]["registro_civil"]["code"] == "BAD_CLAIMS"
    with arco["nodes"]["sejuve"].expedientes.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM aserciones").fetchone()[0] == 0


@pytest.mark.parametrize("iat,exp", [(0, 600), (30, 630), (-599, 1)])
def test_valid_assertion_time_boundaries_are_accepted(arco, monkeypatch, iat, exp):
    replace_reply(arco, monkeypatch, {"iat": iat, "exp": exp})
    response = call(arco["local"])
    assert response.status_code == 200
    assert response.json()["results"]["registro_civil"]["status"] == "allow"
    with arco["nodes"]["sejuve"].expedientes.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM aserciones").fetchone()[0] == 1
