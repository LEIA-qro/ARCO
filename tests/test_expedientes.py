from concurrent.futures import ThreadPoolExecutor

import pytest

from common import config
from common.pseudonym import pseudonym
from node.expedientes import Expedientes, FolioError

FOLIO = "SEJ-2026-3f9a1c7e5b2d"
PURPOSE = "SEJUVE-JUVENTUDES-2026"
CURP = "XXAA050312HQTXXXA1"
WHO = pseudonym(b"synthetic-key", CURP)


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
