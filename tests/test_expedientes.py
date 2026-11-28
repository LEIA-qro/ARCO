import asyncio
from concurrent.futures import ThreadPoolExecutor

import httpx
import pytest

from common import config, jws
from common.pseudonym import pseudonym
from common.util import ub64
from node.expedientes import Expedientes, FolioError

FOLIO = "SEJ-2026-3f9a1c7e5b2d"
PURPOSE = "SEJUVE-JUVENTUDES-2026"
CURP = "XXAA050312HQTXXXA1"
WHO = pseudonym(b"synthetic-key", CURP)
BODY = {"folio": FOLIO, "curp": CURP, "cuenta_cea": "100200300"}


@pytest.fixture
def store(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    return Expedientes("sejuve")


def test_binding_survives_reopening_and_never_stores_the_curp(store):
    store.bind(FOLIO, PURPOSE, WHO)
    reopened = Expedientes("sejuve")
    reopened.bind(FOLIO, PURPOSE, WHO)
    with reopened.connect() as db:
        rows = db.execute("SELECT * FROM expedientes_activos").fetchall()
    assert rows == [(FOLIO, "OPEN", PURPOSE, WHO)]
    assert CURP not in str(rows)


@pytest.mark.parametrize("change,code", [
    ({"status": "CLOSED"}, "FOLIO_MISSING"),
    ({"purpose_code": "OTHER"}, "POLICY_NO_PURPOSE"),
    ({"subject_pseudonym": "ps:other"}, "FOLIO_SUBJECT_MISMATCH"),
])
def test_existing_binding_cannot_be_reassigned(store, change, code):
    store.bind(FOLIO, PURPOSE, WHO)
    with store.connect() as db:
        for column, value in change.items():
            db.execute(f"UPDATE expedientes_activos SET {column} = ? WHERE folio = ?", (value, FOLIO))
        before = db.execute("SELECT * FROM expedientes_activos").fetchall()
    with pytest.raises(FolioError, match=code):
        store.bind(FOLIO, PURPOSE, WHO)
    with store.connect() as db:
        assert db.execute("SELECT * FROM expedientes_activos").fetchall() == before


def test_competing_citizens_cannot_both_claim_a_new_folio(store):
    def claim(who):
        try:
            store.bind(FOLIO, PURPOSE, who)
            return "OPEN"
        except FolioError as exc:
            return exc.code
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(claim, [WHO, "ps:other"]))
    assert sorted(results) == ["FOLIO_SUBJECT_MISMATCH", "OPEN"]


def call(app, body, endpoint="/api/verify"):
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://local") as client:
            return await client.post(endpoint, json=body)
    return asyncio.run(go())


@pytest.mark.parametrize("endpoint", ["/api/verify", "/api/demo/unauthorized"])
def test_api_blocks_another_curp_before_sending_and_alerts(arco, monkeypatch, endpoint):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    assert call(arco["local"], BODY).status_code == 200
    sent = len(arco["sent"])
    blocked = call(arco["local"], {**BODY, "curp": "XXAB900101MQTXXXA2"}, endpoint)
    assert blocked.status_code == 403 and blocked.json()["detail"] == "FOLIO_SUBJECT_MISMATCH"
    assert len(arco["sent"]) == sent
    entry = arco["nodes"]["sejuve"].audit.entries()[-1]
    assert entry["scope"] == "local" and entry["reason"] == "FOLIO_SUBJECT_MISMATCH"
    assert any(e["kind"] == "incident" and e["tx_id"] == entry["tx_id"] for e in emitted)
    assert CURP not in str(entry) + str(emitted)
    assert call(arco["local"], BODY).status_code == 200


def test_api_rejects_closed_folio_and_binding_survives_node_restart(arco):
    from node.app import Node, create_local_app
    assert call(arco["local"], BODY).status_code == 200
    restarted = Node("sejuve")
    app = arco["signed_in"](create_local_app("sejuve", restarted))
    blocked = call(app, {**BODY, "curp": "XXAB900101MQTXXXA2"})
    assert blocked.json()["detail"] == "FOLIO_SUBJECT_MISMATCH"
    with restarted.expedientes.connect() as db:
        db.execute("UPDATE expedientes_activos SET status = 'CLOSED' WHERE folio = ?", (FOLIO,))
    closed = call(app, BODY)
    assert closed.status_code == 403 and closed.json()["detail"] == "FOLIO_MISSING"
    assert len(arco["sent"]) == 2


@pytest.mark.parametrize("curp,eligible", [(CURP, True), ("XXAB900101MQTXXXA2", False)])
def test_signed_evidence_is_archived_and_not_sent_to_ui_logs_or_events(arco, monkeypatch, curp, eligible):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    body = {**BODY, "curp": curp}
    first, repeated = call(arco["local"], body), call(arco["local"], body)
    assert first.status_code == repeated.status_code == 200
    results = first.json()["results"]
    assert results["registro_civil"]["result"]["edad_en_rango_18_29"] is eligible
    with Expedientes("sejuve").connect() as db:
        rows = db.execute("SELECT tx_id, custodian, assertion, subject_salt FROM aserciones "
                          "WHERE folio = ?", (FOLIO,)).fetchall()
    assert len(rows) == len({r[3] for r in rows}) == 4  # both custodians, both attempts, fresh salts
    assert curp not in str(rows)
    # UNS-02 (#113): the signed assertion goes back to the officer UI as the receipt; the salt
    # never does, and neither reaches the events (hub /events) nor the audit log.
    http = str(first.json()) + str(repeated.json())
    logs = str(emitted) + str(arco["nodes"]["sejuve"].audit.entries())
    for tx_id, custodian, token, salt in rows:
        vk = ub64(arco["nodes"][custodian].keys.public()["ed25519_vk"])
        claims = jws.verify(token, vk)
        subject = {"curp": curp} if custodian == "registro_civil" else {"cuenta_cea": BODY["cuenta_cea"]}
        assert claims["in_reply_to"] == tx_id
        assert claims["subject_commit"] == jws.subject_commit(salt, subject)
        assert claims["result"] == results[custodian]["result"]
        assert token in http and salt not in http
        assert token not in logs and salt not in logs
    assert all(set(result) == {"status", "result", "tx_id", "assertion", "iss", "iat", "exp"}
               for result in results.values())


def test_denied_query_does_not_create_an_assertion(arco):
    response = call(arco["local"], BODY, "/api/demo/unauthorized")
    assert response.json()["code"] == "POLICY_NO_PURPOSE"
    with arco["nodes"]["sejuve"].expedientes.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM aserciones").fetchone()[0] == 0


def test_archive_failure_returns_503_without_reporting_success(arco, monkeypatch):
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    store = arco["nodes"]["sejuve"].expedientes
    with store.connect() as db:
        db.execute("CREATE TRIGGER reject_archive BEFORE INSERT ON aserciones "
                   "BEGIN SELECT RAISE(ABORT, 'synthetic storage failure'); END")
    failed = call(arco["local"], BODY)
    assert failed.status_code == 503 and failed.json() == {"detail": "EXPEDIENTE_UNAVAILABLE"}
    assert not any(e["node"] == "sejuve" and e["kind"] == "allow" for e in emitted)
    with store.connect() as db:
        assert db.execute("SELECT COUNT(*) FROM aserciones").fetchone()[0] == 0
