"""Unit and integration tests for Ed25519-signed audit logs and verify.py (Issue #17)."""
import asyncio
import json
import sqlite3

import httpx
import pytest
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

import verify
from common import config
from common.audit import AuditLog, default_witness_path
from data.seed import build
from node import app as node_app
from node import peers

ELIGIBLE = {"curp": "XXAA050312HQTXXXA1", "cuenta_cea": "100200300"}
FOLIO = "SEJ-2026-3f9a1c7e5b2d"


@pytest.fixture
def arco_env(tmp_path, monkeypatch):
    monkeypatch.setenv("ARCO_NO_HUB", "1")
    build(tmp_path, n=20)
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    nodes = {n: node_app.Node(n) for n in config.NODE_IDS}
    peer_apps = {n: node_app.create_peer_app(n, nodes[n]) for n in config.NODE_IDS}

    async def fake_post(node_id, path, payload):
        transport = httpx.ASGITransport(app=peer_apps[node_id])
        async with httpx.AsyncClient(transport=transport, base_url="http://peer") as client:
            resp = await client.post(path, json=payload)
            resp.raise_for_status()
            return resp.json()

    monkeypatch.setattr(peers, "post", fake_post)
    local = node_app.create_local_app("sejuve", nodes["sejuve"])
    return {"tmp_path": tmp_path, "nodes": nodes, "local": local}


def _post(app, path, body):
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://local") as c:
            return await c.post(path, json=body)

    return asyncio.run(go())


def test_signed_entries_and_full_verification(arco_env):
    resp = _post(arco_env["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    assert resp.status_code == 200
    deny_resp = _post(
        arco_env["local"], "/api/demo/unauthorized", {"folio": FOLIO, "curp": ELIGIBLE["curp"]}
    )
    assert deny_resp.json()["code"] == "POLICY_NO_PURPOSE"

    for node in arco_env["nodes"].values():
        for entry in node.audit.entries():
            assert isinstance(entry["sig"], str) and len(entry["sig"]) == 128

    report = verify.verify_all(data_dir=arco_env["tmp_path"])
    assert report["ok"] is True
    assert report["reconciliation"]["status"] == "OK"
    assert report["reconciliation"]["transactions"] == 3  # registro_civil + cea + finanzas deny
    assert report["checkpoints"]["status"] == "OK"
    assert report["checkpoints"]["checked"] >= 2  # both sejuve and finanzas emitted deny checkpoints


def test_detects_body_tampering(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    log = AuditLog("sejuve")
    log.append({"tx_id": "a" * 32, "direction": "out", "peer": "cea", "decision": "sent", "req_hash": "h1"})
    log.append({"tx_id": "b" * 32, "direction": "out", "peer": "cea", "decision": "sent", "req_hash": "h2"})
    log.close()

    conn = sqlite3.connect(tmp_path / "sejuve" / "audit.db")
    row = conn.execute("SELECT body FROM log WHERE seq = 1").fetchone()
    tampered = json.loads(row[0])
    tampered["decision"] = "allow"
    conn.execute("UPDATE log SET body = ? WHERE seq = 1", (json.dumps(tampered),))
    conn.commit()
    conn.close()

    res, _ = verify.verify_node_log("sejuve", tmp_path / "sejuve" / "audit.db", vk=log.vk)
    assert res["status"] == "BREAK"
    assert res["break_seq"] == 1
    assert res["reason"] == "HASH_MISMATCH"


def test_detects_invalid_signature_and_wrong_key(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    log = AuditLog("cea")
    log.append({"tx_id": "c" * 32, "direction": "in", "peer": "sejuve", "decision": "allow", "req_hash": "h1"})
    log.close()

    wrong_vk = Ed25519PrivateKey.generate().public_key()
    res, _ = verify.verify_node_log("cea", tmp_path / "cea" / "audit.db", vk=wrong_vk)
    assert res["status"] == "BREAK"
    assert res["reason"] == "INVALID_SIGNATURE"

    conn = sqlite3.connect(tmp_path / "cea" / "audit.db")
    conn.execute("UPDATE log SET sig = ? WHERE seq = 1", ("00" * 64,))
    conn.commit()
    conn.close()

    res2, _ = verify.verify_node_log("cea", tmp_path / "cea" / "audit.db", vk=log.vk)
    assert res2["status"] == "BREAK"
    assert res2["reason"] == "INVALID_SIGNATURE"


def test_detects_deleted_entry_seq_gap(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    log = AuditLog("finanzas")
    log.append({"tx_id": "1" * 32, "direction": "in", "peer": "sejuve", "decision": "deny", "req_hash": "h1"})
    log.append({"tx_id": "2" * 32, "direction": "in", "peer": "sejuve", "decision": "deny", "req_hash": "h2"})
    log.close()

    conn = sqlite3.connect(tmp_path / "finanzas" / "audit.db")
    conn.execute("DELETE FROM log WHERE seq = 1")
    conn.commit()
    conn.close()

    res, _ = verify.verify_node_log("finanzas", tmp_path / "finanzas" / "audit.db", vk=log.vk)
    assert res["status"] == "BREAK"
    assert res["break_seq"] == 2
    assert "SEQ_GAP" in res["reason"]


def test_reconciliation_catches_missing_peer_and_req_hash_mismatch(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    sej = AuditLog("sejuve")
    fin = AuditLog("finanzas")

    sej.append({"tx_id": "tx-only-sej", "direction": "out", "peer": "finanzas", "decision": "sent", "req_hash": "r1"})
    sej.append({"tx_id": "tx-mismatch", "direction": "out", "peer": "finanzas", "decision": "sent", "req_hash": "r2"})
    fin.append({"tx_id": "tx-mismatch", "direction": "in", "peer": "sejuve", "decision": "deny", "req_hash": "r_diff"})

    report = verify.verify_all(data_dir=tmp_path, node_ids=("sejuve", "finanzas"))
    assert report["ok"] is False
    codes = {issue["code"] for issue in report["reconciliation"]["issues"]}
    assert "MISSING_CUSTODIAN_LOG" in codes
    assert "REQ_HASH_MISMATCH" in codes


def test_witness_catches_full_rewrite_of_both_logs(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    sej = AuditLog("sejuve")
    fin = AuditLog("finanzas")
    sej.append({"tx_id": "tx-1", "direction": "out", "peer": "finanzas", "decision": "sent", "req_hash": "h1"})
    fin.append({"tx_id": "tx-1", "direction": "in", "peer": "sejuve", "decision": "deny", "req_hash": "h1"})
    sej.checkpoint()
    sej.close()
    fin.close()

    assert verify.verify_all(data_dir=tmp_path, node_ids=("sejuve", "finanzas"))["ok"] is True

    # Simulate a root attacker wiping and rewriting both logs consistently after the checkpoint
    (tmp_path / "sejuve" / "audit.db").unlink()
    (tmp_path / "finanzas" / "audit.db").unlink()
    sej2 = AuditLog("sejuve")
    fin2 = AuditLog("finanzas")
    sej2.append({"tx_id": "tx-clean", "direction": "out", "peer": "finanzas", "decision": "sent", "req_hash": "h2"})
    fin2.append({"tx_id": "tx-clean", "direction": "in", "peer": "sejuve", "decision": "allow", "req_hash": "h2"})
    sej2.close()
    fin2.close()

    report = verify.verify_all(data_dir=tmp_path, node_ids=("sejuve", "finanzas"))
    assert report["ok"] is False
    assert report["chains"]["sejuve"]["status"] == "OK"
    assert report["reconciliation"]["status"] == "OK"
    assert report["checkpoints"]["status"] == "FAIL"
    assert any(i["code"] == "WITNESS_MISMATCH" for i in report["checkpoints"]["issues"])


def test_bad_checkpoint_signature_detected(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    log = AuditLog("sejuve")
    log.append({"tx_id": "tx-cp", "direction": "out", "peer": "cea", "decision": "sent", "req_hash": "h1"})
    cp = log.checkpoint()
    assert cp is not None
    log.close()

    w_path = default_witness_path(tmp_path)
    bad = {**cp, "sig": "ff" * 64}
    w_path.write_text(json.dumps(bad) + "\n", encoding="utf-8")

    report = verify.verify_all(data_dir=tmp_path, node_ids=("sejuve",))
    assert report["checkpoints"]["status"] == "FAIL"
    assert report["checkpoints"]["issues"][0]["code"] == "BAD_CHECKPOINT_SIG"


def test_cli_exit_codes(arco_env, capsys):
    _post(arco_env["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    code = verify.main(["--data-dir", str(arco_env["tmp_path"]), "--json"])
    assert code == 0
    out = json.loads(capsys.readouterr().out)
    assert out["ok"] is True


def test_empty_db_and_concurrent_wal_read(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    log = AuditLog("sejuve")
    assert log.checkpoint() is None  # empty log emits no checkpoint
    res_empty, entries_empty = verify.verify_node_log("sejuve", tmp_path / "sejuve" / "audit.db", vk=log.vk)
    assert res_empty["status"] == "OK"
    assert res_empty["entries"] == 0
    assert entries_empty == []

    # Verify while AuditLog connection is still open (WAL mode, C19)
    log.append({"tx_id": "d" * 32, "direction": "out", "peer": "cea", "decision": "sent", "req_hash": "h1"})
    res_open, entries_open = verify.verify_node_log("sejuve", tmp_path / "sejuve" / "audit.db", vk=log.vk)
    assert res_open["status"] == "OK"
    assert len(entries_open) == 1
    log.close()

