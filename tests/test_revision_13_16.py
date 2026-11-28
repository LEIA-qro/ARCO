"""Quality review of #13-#16: each test pins a finding from archivo:doc/team/santiago/2026-11-28-0205-*.md."""
import asyncio

import httpx
import pyotp
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from fastapi.testclient import TestClient

from common import crypto, jws
from common.util import new_id, now, ub64
from node.app import create_local_app
from registry.sign_config import public, sign_payload
from registry.trust import ConfigError, verify_document

FOLIO = "SEJ-2026-3f9a1c7e5b2d"
PURPOSE = "SEJUVE-JUVENTUDES-2026"
CURP = "XXAA050312HQTXXXA1"
PASSWORD = "synthetic-test-password"
BODY = {"folio": FOLIO, "curp": CURP, "cuenta_cea": "100200300"}


def call(app, body, endpoint="/api/verify"):
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://local") as client:
            return await client.post(endpoint, json=body)
    return asyncio.run(go())


# H1 · #15: the folio binds the whole subject, not only the CURP.
def test_folio_cannot_be_reused_to_probe_other_cea_accounts(arco):
    assert call(arco["local"], BODY).status_code == 200
    sent = len(arco["sent"])
    probe = call(arco["local"], {**BODY, "cuenta_cea": "100200301"})
    assert probe.status_code == 403 and probe.json()["detail"] == "FOLIO_SUBJECT_MISMATCH"
    assert len(arco["sent"]) == sent  # nothing reached the CEA
    assert call(arco["local"], BODY).status_code == 200


# H2 · #14: a custodian's deny never forwards unvalidated claim values to the hub.
def peer_request(nodes, **changes):
    t, salt, subject = now(), jws.new_salt(), {"curp": CURP}
    claims = {"iss": "sejuve", "aud": "registro_civil", "jti": new_id(), "iat": t, "exp": t + 60,
              "purpose_code": PURPOSE, "policy_id": "POL-SEJUVE-RC-001", "folio": FOLIO,
              "officer_ref": "sejuve:op:review", "subject": subject, "subject_salt": salt,
              "subject_commit": jws.subject_commit(salt, subject),
              "predicates": [{"name": "edad_en_rango", "params": {"min": 18, "max": 29}}], **changes}
    rc = nodes["registro_civil"].keys.public()
    return crypto.seal(jws.sign(claims, nodes["sejuve"].keys.ed25519).encode(), ub64(rc["x_pub"]),
                       ub64(rc["kem_ek"]), "sejuve", "registro_civil")


@pytest.mark.parametrize("purpose,code", [({"x": 1}, "BAD_CLAIMS"), (CURP, "POLICY_NO_PURPOSE")])
def test_peer_deny_is_signed_and_hub_events_carry_no_claim_values(arco, monkeypatch, purpose, code):
    monkeypatch.delenv("ARCO_NO_HUB")
    sent_to_hub = []

    async def capture(event):
        sent_to_hub.append(event)
    monkeypatch.setattr("common.events._post", capture)
    nodes = arco["nodes"]
    answer = asyncio.run(arco["post"]("registro_civil", "/v1/query",
                                      peer_request(nodes, purpose_code=purpose)))
    token = crypto.open_(answer, nodes["sejuve"].keys.x25519, nodes["sejuve"].keys.mlkem768, "sejuve")
    claims = jws.verify(token.decode(), ub64(nodes["registro_civil"].keys.public()["ed25519_vk"]))
    assert claims["status"] == "deny" and claims["code"] == code
    assert sent_to_hub and CURP not in str(sent_to_hub)
    assert all(e["purpose_code"] in (None, PURPOSE) for e in sent_to_hub)


# H3 · #13: one key published under two signer names is still one signer.
def test_same_key_under_two_signer_names_does_not_reach_quorum(signed_registry):
    payload = signed_registry["document"]["config"]
    shared, other = Ed25519PrivateKey.generate(), Ed25519PrivateKey.generate()
    roots = {"signers": {"sti": public(shared), "dpo_sejuve": public(shared),
                         "dpo_registro_civil": public(other), "dpo_cea": public(other)},
             "quorums": [["sti", "dpo_sejuve", "dpo_registro_civil"], ["sti", "dpo_sejuve", "dpo_cea"]]}
    doc = sign_payload(payload, {"sti": shared, "dpo_sejuve": shared})
    with pytest.raises(ConfigError) as err:
        verify_document(doc, roots)
    assert err.value.code in {"CONFIG_QUORUM", "CONFIG_BAD_SIGNATURE"}


# H4 · #16 / general: a 422 never echoes the password, the TOTP or the CURP back.
def test_validation_errors_do_not_echo_secrets_or_curp(arco):
    client = TestClient(create_local_app("sejuve", arco["nodes"]["sejuve"]))
    secret = PASSWORD * 6  # over the 128-character limit, so pydantic reports this very value
    login = client.post("/api/auth/login", json={"username": "user", "password": secret, "totp": "12345"})
    assert login.status_code == 422 and PASSWORD not in login.text and "12345" not in login.text
    assert {e["loc"][-1] for e in login.json()["detail"]} == {"password", "totp"}  # same shape for the UI
    verify = TestClient(arco["local"]).post("/api/verify", json={**BODY, "curp": CURP + "0"})
    assert verify.status_code == 422 and CURP not in verify.text


# Coverage · #16: every local API endpoint, one by one, needs a session (login is the only door).
def test_every_local_endpoint_requires_a_session(arco):
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    client = TestClient(app)
    routes = {(m, r.path) for r in app.routes if r.path.startswith("/api/") for m in r.methods}
    # The CAPTCHA (#91) is issued and solved before there is a session, by design.
    public = {("POST", "/api/auth/login"), ("POST", "/api/captcha/challenge"), ("POST", "/api/captcha/verify")}
    assert routes == public | {("GET", "/api/auth/session"),
                               ("POST", "/api/auth/logout"), ("POST", "/api/registry/refresh"),
                               ("POST", "/api/verify"), ("POST", "/api/demo/unauthorized"), ("GET", "/api/audit")}
    for method, path in routes - public:
        resp = client.request(method, path, json=BODY, headers={"Authorization": "Bearer forged"})
        assert resp.status_code == 401, path


@pytest.mark.parametrize("role", ["supervisor_area", "dpo", "admin_nodo"])
def test_only_operators_can_run_the_tampered_client_demo(arco, role, captcha_exempt):
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    seed = app.state.auth.create("user", PASSWORD, role, [PURPOSE])
    client = TestClient(app, headers=captcha_exempt(app))
    token = client.post("/api/auth/login", json={"username": "user", "password": PASSWORD,
                                                 "totp": pyotp.TOTP(seed).now()}).json()["access_token"]
    resp = client.post("/api/demo/unauthorized", json=BODY, headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 403 and resp.json()["detail"] == "ROLE_FORBIDDEN"
    assert arco["sent"] == []
