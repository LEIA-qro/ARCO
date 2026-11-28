"""End-to-end flow in one process: SEJUVE local API → custodian peer APIs, no sockets."""
import asyncio

import httpx

from common import crypto, jws
from common.util import ub64

ELIGIBLE = {"curp": "XXAA050312HQTXXXA1", "cuenta_cea": "100200300"}
FOLIO = "SEJ-2026-3f9a1c7e5b2d"


def call(app, path, body):
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://local") as c:
            return await c.post(path, json=body)
    return asyncio.run(go())


def test_eligible_applicant_both_custodians_allow(arco):
    resp = call(arco["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    assert resp.status_code == 200
    results = resp.json()["results"]
    assert results["registro_civil"]["result"] == {"edad_en_rango_18_29": True}
    assert results["cea"]["result"] == {"cuenta_activa_en_municipio": True}


def test_allow_returns_the_signed_assertion_as_receipt(arco):
    """UNS-02 (#113): the web receipt is the custodian's JWS, with its own iat/exp, never the salt."""
    results = call(arco["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE}).json()["results"]
    for custodian in ("registro_civil", "cea"):
        allow = results[custodian]
        vk = ub64(arco["nodes"][custodian].keys.public()["ed25519_vk"])
        claims = jws.verify(allow["assertion"], vk)
        assert (allow["iss"], allow["iat"], allow["exp"]) == (claims["iss"], claims["iat"], claims["exp"])
        assert allow["iss"] == custodian and 0 < allow["exp"] - allow["iat"] <= 600
        assert claims["in_reply_to"] == allow["tx_id"] and claims["result"] == allow["result"]
        assert "subject_salt" not in allow and "subject_salt" not in claims


def test_not_found_looks_like_false(arco):
    resp = call(arco["local"], "/api/verify",
                {"folio": FOLIO, "curp": "XXAC060606HQTXXXA3", "cuenta_cea": "100200999"})
    results = resp.json()["results"]
    assert results["registro_civil"]["result"] == {"edad_en_rango_18_29": False}
    assert results["cea"]["result"] == {"cuenta_activa_en_municipio": False}


def test_unauthorized_purpose_denied_and_logged_on_both_sides(arco):
    resp = call(arco["local"], "/api/demo/unauthorized", {"folio": FOLIO, "curp": ELIGIBLE["curp"]})
    body = resp.json()
    assert body["status"] == "deny" and body["code"] == "POLICY_NO_PURPOSE"
    tx = body["tx_id"]
    fin = [e for e in arco["nodes"]["finanzas"].audit.entries() if e.get("tx_id") == tx]
    sej = [e for e in arco["nodes"]["sejuve"].audit.entries() if e.get("tx_id") == tx]
    assert fin and fin[-1]["decision"] == "deny"
    assert sej and sej[-1]["decision"] == "deny"


def test_replayed_envelope_is_denied(arco):
    call(arco["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    first = next(env for env in arco["sent"] if env["to"] == "registro_civil")
    replay = asyncio.run(arco["post"]("registro_civil", "/v1/query", first))
    sejuve = arco["nodes"]["sejuve"].keys
    rc_vk = ub64(arco["nodes"]["registro_civil"].keys.public()["ed25519_vk"])
    answer = jws.verify(crypto.open_(replay, sejuve.x25519, sejuve.mlkem768, "sejuve").decode(), rc_vk)
    assert answer["status"] == "deny" and answer["code"] == "REPLAY"


def test_audit_never_contains_the_curp(arco):
    call(arco["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    for node in arco["nodes"].values():
        for entry in node.audit.entries():
            assert ELIGIBLE["curp"] not in str(entry)


def _custodian_down(arco, monkeypatch, down, exc):
    from node import peers

    async def post(node_id, path, payload, **kw):
        if node_id == down:
            raise exc
        return await arco["post"](node_id, path, payload, **kw)

    monkeypatch.setattr(peers, "post", post)


def test_custodian_down_keeps_the_other_answer(arco, monkeypatch):
    """BLUEPRINT §1 row 16: CEA down never costs Registro Civil's answer; the case goes to review."""
    _custodian_down(arco, monkeypatch, "cea", httpx.ConnectError("connection refused"))
    resp = call(arco["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    assert resp.status_code == 200
    results = resp.json()["results"]
    assert results["registro_civil"]["result"] == {"edad_en_rango_18_29": True}
    assert results["cea"]["status"] == "unavailable"
    assert results["cea"]["reason"] == "CUSTODIAN_UNAVAILABLE"
    entries = [e for e in arco["nodes"]["sejuve"].audit.entries() if e.get("peer") == "cea"]
    assert [(e["direction"], e["decision"]) for e in entries] == [("out", "sent"), ("in", "unavailable")]


def test_custodian_http_error_is_unavailable_not_a_crash(arco, monkeypatch):
    request = httpx.Request("POST", "https://cea/v1/query")
    error = httpx.HTTPStatusError("503", request=request, response=httpx.Response(503, request=request))
    _custodian_down(arco, monkeypatch, "registro_civil", error)
    results = call(arco["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE}).json()["results"]
    assert results["registro_civil"] == {"status": "unavailable", "reason": "CUSTODIAN_ERROR",
                                         "tx_id": results["registro_civil"]["tx_id"]}
    assert results["cea"]["result"] == {"cuenta_activa_en_municipio": True}
