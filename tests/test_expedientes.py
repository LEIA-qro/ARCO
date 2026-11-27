import asyncio
from concurrent.futures import ThreadPoolExecutor

import httpx
import pytest

from common import config
from common.pseudonym import pseudonym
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
    app = create_local_app("sejuve", restarted)
    blocked = call(app, {**BODY, "curp": "XXAB900101MQTXXXA2"})
    assert blocked.json()["detail"] == "FOLIO_SUBJECT_MISMATCH"
    with restarted.expedientes.connect() as db:
        db.execute("UPDATE expedientes_activos SET status = 'CLOSED' WHERE folio = ?", (FOLIO,))
    closed = call(app, BODY)
    assert closed.status_code == 403 and closed.json()["detail"] == "FOLIO_MISSING"
    assert len(arco["sent"]) == 2
