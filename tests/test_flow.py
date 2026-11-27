"""End-to-end flow in one process: SEJUVE local API → custodian peer APIs, no sockets."""
import asyncio

import httpx
import pytest

from common import config, crypto, jws
from data.seed import build
from node import app as node_app
from node import peers

ELIGIBLE = {"curp": "XXAA050312HQTXXXA1", "cuenta_cea": "100200300"}
FOLIO = "SEJ-2026-3f9a1c7e5b2d"


@pytest.fixture
def arco(tmp_path, monkeypatch, signed_registry):
    monkeypatch.setenv("ARCO_NO_HUB", "1")
    build(tmp_path, n=50)
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    nodes = {n: node_app.Node(n) for n in config.NODE_IDS}
    peer_apps = {n: node_app.create_peer_app(n, nodes[n]) for n in config.NODE_IDS}
    sent: list[dict] = []

    async def fake_post(node_id, path, payload, **_):
        sent.append(payload)
        transport = httpx.ASGITransport(app=peer_apps[node_id])
        async with httpx.AsyncClient(transport=transport, base_url="http://peer") as client:
            resp = await client.post(path, json=payload)
            resp.raise_for_status()
            return resp.json()

    monkeypatch.setattr(peers, "post", fake_post)
    local = node_app.create_local_app("sejuve", nodes["sejuve"])
    return {"nodes": nodes, "local": local, "sent": sent, "post": fake_post}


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
    answer = jws.verify(crypto.open_(replay, None, None, "sejuve").decode())
    assert answer["status"] == "deny" and answer["code"] == "REPLAY"


def test_audit_never_contains_the_curp(arco):
    call(arco["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    for node in arco["nodes"].values():
        for entry in node.audit.entries():
            assert ELIGIBLE["curp"] not in str(entry)
