import asyncio
import copy
from concurrent.futures import ThreadPoolExecutor

import httpx
import yaml

from node.ratelimit import OfficerRateLimiter
from registry.sign_config import sign_payload

BODY = {"folio": "SEJ-2026-3f9a1c7e5b2d", "curp": "XXAA050312HQTXXXA1", "cuenta_cea": "100200300"}


def test_31st_request_denied_independently_per_officer_and_resets_after_hour():
    clock = [0.0]
    limiter = OfficerRateLimiter(clock=lambda: clock[0])
    assert [limiter.consume("officer_a") for _ in range(30)] == [0] * 30
    assert limiter.consume("officer_a") == 3600
    assert limiter.consume("officer_b") == 0
    clock[0] = 3599
    assert limiter.consume("officer_a") == 1
    clock[0] = 3600
    assert limiter.consume("officer_a") == 0


def test_spaced_queries_still_cannot_exceed_30_in_a_rolling_hour():
    clock = [0.0]
    limiter = OfficerRateLimiter(clock=lambda: clock[0])
    for i in range(30):
        clock[0] = i * 100
        assert limiter.consume("officer") == 0
    clock[0] = 3000
    assert limiter.consume("officer") == 600


def test_concurrent_requests_cannot_spend_the_same_tokens():
    limiter = OfficerRateLimiter(clock=lambda: 0)
    with ThreadPoolExecutor(max_workers=12) as pool:
        results = list(pool.map(lambda _: limiter.consume("officer"), range(60)))
    assert results.count(0) == 30
    assert results.count(3600) == 30


def test_signed_policy_can_lower_the_limit():
    limiter = OfficerRateLimiter(clock=lambda: 0)
    assert [limiter.consume("officer", 5) for _ in range(5)] == [0] * 5
    assert limiter.consume("officer", 5) == 3600


def test_api_31st_query_is_logged_alerted_and_never_reaches_a_custodian(arco, monkeypatch):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    arco["nodes"]["sejuve"].rate_limiter = OfficerRateLimiter(clock=lambda: 0)
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=arco["local"]),
                                     base_url="http://local") as client:
            for i in range(30):
                # An arbitrary identity in the form cannot reset the server-owned quota.
                resp = await client.post("/api/verify", json={**BODY, "officer_ref": f"spoof:{i}"})
                assert resp.status_code == 200
            sent_before = len(arco["sent"])
            denied = await client.post("/api/verify", json={**BODY, "officer_ref": "spoof:31"})
            assert denied.status_code == 429
            assert denied.json()["detail"] == "RATE_LIMIT"
            assert denied.headers["retry-after"] == "3600"
            assert len(arco["sent"]) == sent_before == 60  # one charge, two custodians
            return denied.headers["x-arco-tx-id"]
    tx_id = asyncio.run(go())
    entries = arco["nodes"]["sejuve"].audit.entries()
    denial = entries[-1]
    assert denial["reason"] == "RATE_LIMIT" and denial["alert"] is True
    assert denial["officer_ref"] == "sejuve:op:demo"
    assert denial["tx_id"] == tx_id
    assert denial["scope"] == "local"  # no counterpart exists when no request was sent
    assert any(e["kind"] == "incident" and e["reason"] == "RATE_LIMIT" and e["tx_id"] == tx_id
               for e in emitted)
    assert BODY["curp"] not in str(entries) + str(emitted)
    assert "spoof:" not in str(entries) + str(emitted)


def test_query_and_attack_endpoint_share_the_same_quota(arco):
    node = arco["nodes"]["sejuve"]
    node.rate_limiter = OfficerRateLimiter(clock=lambda: 0)
    for _ in range(30):
        assert node.rate_limiter.consume("sejuve:op:demo") == 0
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=arco["local"]),
                                     base_url="http://local") as client:
            resp = await client.post("/api/demo/unauthorized", json=BODY)
            assert resp.status_code == 429
    asyncio.run(go())
    assert arco["sent"] == []


def test_api_uses_lower_limit_from_a_verified_policy_update(arco, signed_registry):
    node = arco["nodes"]["sejuve"]
    node.rate_limiter = OfficerRateLimiter(clock=lambda: 0)
    payload = copy.deepcopy(signed_registry["document"]["config"])
    payload["version"] += 1
    for policy in payload["policies"]:
        policy["rate_limit"]["per_officer_per_hour"] = 5
    keys = signed_registry["signers"]
    doc = sign_payload(payload, {k: keys[k] for k in ("sti", "dpo_sejuve")})
    node.registry.install(yaml.safe_dump(doc).encode())
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=arco["local"]),
                                     base_url="http://local") as client:
            for _ in range(5):
                assert (await client.post("/api/verify", json=BODY)).status_code == 200
            assert (await client.post("/api/verify", json=BODY)).status_code == 429
    asyncio.run(go())
    assert len(arco["sent"]) == 10


def test_unknown_purpose_is_alerted_without_logging_arbitrary_input(arco, monkeypatch):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=arco["local"]),
                                     base_url="http://local") as client:
            resp = await client.post("/api/verify", json={**BODY, "purpose_code": BODY["curp"]})
            assert resp.status_code == 403
    asyncio.run(go())
    entry = arco["nodes"]["sejuve"].audit.entries()[-1]
    assert entry["reason"] == "POLICY_NO_PURPOSE" and entry["alert"]
    assert any(e["kind"] == "incident" and e["reason"] == "POLICY_NO_PURPOSE" for e in emitted)
    assert BODY["curp"] not in str(entry) + str(emitted)
    assert arco["sent"] == []


def test_peer_policy_denial_creates_deterministic_alerts_on_both_sides(arco, monkeypatch):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=arco["local"]),
                                     base_url="http://local") as client:
            resp = await client.post("/api/demo/unauthorized", json=BODY)
            assert resp.json()["code"] == "POLICY_NO_PURPOSE"
    asyncio.run(go())
    assert {e["node"] for e in emitted if e["kind"] == "incident"
            and e["reason"] == "POLICY_NO_PURPOSE"} == {"sejuve", "finanzas"}


def test_folio_mismatch_denial_is_alerted_when_protocol_returns_it(arco, monkeypatch):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    monkeypatch.setattr("node.policy.authorize", lambda *args: (None, "FOLIO_SUBJECT_MISMATCH"))
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=arco["local"]),
                                     base_url="http://local") as client:
            resp = await client.post("/api/verify", json=BODY)
            assert resp.json()["results"]["registro_civil"]["code"] == "FOLIO_SUBJECT_MISMATCH"
    asyncio.run(go())
    assert any(e["kind"] == "incident" and e["reason"] == "FOLIO_SUBJECT_MISMATCH" for e in emitted)
