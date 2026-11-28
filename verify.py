"""Audit log verifier: hash chains, Ed25519 signatures, checkpoints, and tx_id reconciliation.

Implements BLUEPRINT §2.Q5 (C4, C8, C19, C21, C25).
Usage:
    python verify.py [--data-dir PATH] [--json]
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sqlite3
import sys
from pathlib import Path

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey

from common import config
from common.audit import GENESIS, default_witness_path, load_public_key
from common.util import canon


def verify_node_log(
    node_id: str,
    db_path: Path,
    vk: Ed25519PublicKey | None = None,
) -> tuple[dict, list[dict]]:
    """Verify hash chain and Ed25519 signatures for a single node's SQLite audit log."""
    if not db_path.exists():
        return {
            "node": node_id,
            "status": "OK",
            "entries": 0,
            "head_seq": 0,
            "head_hash": GENESIS,
        }, []

    conn = sqlite3.connect(db_path)
    try:
        rows = conn.execute("SELECT seq, body, hash, sig FROM log ORDER BY seq").fetchall()
    finally:
        conn.close()

    expected_seq = 1
    expected_prev = GENESIS
    parsed_entries: list[dict] = []

    for seq, raw_body, stored_hash, sig in rows:
        try:
            body = json.loads(raw_body)
        except json.JSONDecodeError:
            return _break(node_id, seq, "CORRUPT_JSON", len(rows)), parsed_entries

        if seq != expected_seq or body.get("seq") != seq:
            return _break(node_id, seq, f"SEQ_GAP (expected {expected_seq})", len(rows)), parsed_entries

        if body.get("node") != node_id:
            return _break(node_id, seq, "NODE_MISMATCH", len(rows)), parsed_entries

        if body.get("prev") != expected_prev:
            return _break(node_id, seq, "PREV_HASH_MISMATCH", len(rows)), parsed_entries

        computed_hash = hashlib.sha256(canon(body)).hexdigest()
        if computed_hash != stored_hash:
            return _break(node_id, seq, "HASH_MISMATCH", len(rows)), parsed_entries

        if vk is None:
            return _break(node_id, seq, "MISSING_PUBLIC_KEY", len(rows)), parsed_entries

        if not sig or not isinstance(sig, str):
            return _break(node_id, seq, "MISSING_SIGNATURE", len(rows)), parsed_entries

        try:
            vk.verify(bytes.fromhex(sig), bytes.fromhex(stored_hash))
        except (ValueError, InvalidSignature):
            return _break(node_id, seq, "INVALID_SIGNATURE", len(rows)), parsed_entries

        parsed_entries.append({**body, "hash": stored_hash, "sig": sig})
        expected_prev = stored_hash
        expected_seq += 1

    return {
        "node": node_id,
        "status": "OK",
        "entries": len(parsed_entries),
        "head_seq": parsed_entries[-1]["seq"] if parsed_entries else 0,
        "head_hash": expected_prev,
    }, parsed_entries


def _break(node_id: str, seq: int, reason: str, total: int) -> dict:
    return {
        "node": node_id,
        "status": "BREAK",
        "break_seq": seq,
        "reason": reason,
        "entries": total,
    }


def reconcile_logs(entries_by_node: dict[str, list[dict]]) -> dict:
    """Cross-node two-sided reconciliation on tx_id (BLUEPRINT §2.Q5, C4, C8)."""
    by_tx: dict[str, list[dict]] = {}
    for entries in entries_by_node.values():
        for entry in entries:
            tx_id = entry.get("tx_id")
            if tx_id:
                by_tx.setdefault(tx_id, []).append(entry)

    issues: list[dict] = []
    for tx_id, records in sorted(by_tx.items()):
        nodes_present = {r["node"] for r in records}
        out_records = [r for r in records if r.get("direction") == "out"]

        if not out_records:
            issues.append({
                "tx_id": tx_id,
                "code": "MISSING_REQUESTER_LOG",
                "nodes": sorted(nodes_present),
            })
            continue

        requester_rec = out_records[0]
        requester = requester_rec["node"]
        custodian = requester_rec.get("peer")

        custodian_recs = [
            r for r in records if r["node"] == custodian and r.get("direction") == "in"
        ]
        req_final = [
            r for r in records
            if r["node"] == requester and r.get("direction") == "in"
        ]
        if not custodian_recs:
            # The custodian was down or answered with an HTTP error (node/client.py): the requester
            # logged that it got no answer, so the custodian never recording the query is expected.
            if req_final and req_final[-1].get("decision") == "unavailable":
                continue
            issues.append({
                "tx_id": tx_id,
                "code": "MISSING_CUSTODIAN_LOG",
                "requester": requester,
                "custodian": custodian,
            })
            continue

        req_hashes = {r.get("req_hash") for r in records if r.get("req_hash") is not None}
        if len(req_hashes) != 1:
            issues.append({
                "tx_id": tx_id,
                "code": "REQ_HASH_MISMATCH",
                "requester": requester,
                "custodian": custodian,
                "req_hashes": sorted(req_hashes),
            })

        cust_decision = custodian_recs[-1].get("decision")
        if req_final and req_final[-1].get("decision") != cust_decision:
            issues.append({
                "tx_id": tx_id,
                "code": "DECISION_MISMATCH",
                "requester": requester,
                "custodian": custodian,
                "requester_decision": req_final[-1].get("decision"),
                "custodian_decision": cust_decision,
            })

    return {
        "status": "OK" if not issues else "FAIL",
        "transactions": len(by_tx),
        "issues": issues,
    }


def verify_checkpoints(
    witness_path: Path,
    entries_by_node: dict[str, list[dict]],
    public_keys: dict[str, Ed25519PublicKey | None],
) -> dict:
    """Verify signed checkpoints from the external witness against current node logs (C21, C25)."""
    if not witness_path.exists():
        return {"status": "OK", "checked": 0, "issues": []}

    issues: list[dict] = []
    checked = 0
    seq_index = {
        node_id: {e["seq"]: e["hash"] for e in entries}
        for node_id, entries in entries_by_node.items()
    }

    for lineno, raw_line in enumerate(witness_path.read_text(encoding="utf-8").splitlines(), start=1):
        line = raw_line.strip()
        if not line:
            continue
        checked += 1
        try:
            cp = json.loads(line)
        except json.JSONDecodeError:
            issues.append({"line": lineno, "code": "CORRUPT_CHECKPOINT"})
            continue

        node_id = cp.get("node")
        seq = cp.get("seq")
        head_hash = cp.get("head_hash")
        ts = cp.get("ts")
        sig = cp.get("sig")

        vk = public_keys.get(node_id)
        if vk is None:
            issues.append({"line": lineno, "node": node_id, "code": "MISSING_PUBLIC_KEY"})
            continue

        payload = {"node": node_id, "seq": seq, "head_hash": head_hash, "ts": ts}
        if not isinstance(sig, str):
            issues.append({"line": lineno, "node": node_id, "seq": seq, "code": "BAD_CHECKPOINT_SIG"})
            continue
        try:
            vk.verify(bytes.fromhex(sig), canon(payload))
        except (ValueError, InvalidSignature):
            issues.append({"line": lineno, "node": node_id, "seq": seq, "code": "BAD_CHECKPOINT_SIG"})
            continue

        node_hashes = seq_index.get(node_id, {})
        if seq not in node_hashes:
            issues.append({
                "line": lineno,
                "node": node_id,
                "seq": seq,
                "code": "WITNESS_TRUNCATED",
            })
        elif node_hashes[seq] != head_hash:
            issues.append({
                "line": lineno,
                "node": node_id,
                "seq": seq,
                "code": "WITNESS_MISMATCH",
            })

    return {
        "status": "OK" if not issues else "FAIL",
        "checked": checked,
        "issues": issues,
    }


def verify_all(
    data_dir: Path | None = None,
    node_ids: tuple[str, ...] | list[str] | None = None,
    witness_path: Path | None = None,
) -> dict:
    """Run full verification: chains + Ed25519 signatures + reconciliation + witnessed checkpoints."""
    base_dir = data_dir if data_dir is not None else config.DATA_DIR
    nodes = tuple(node_ids) if node_ids is not None else config.NODE_IDS
    w_path = witness_path if witness_path is not None else default_witness_path(base_dir)

    chain_results: dict[str, dict] = {}
    entries_by_node: dict[str, list[dict]] = {}
    public_keys: dict[str, Ed25519PublicKey | None] = {}

    for node_id in nodes:
        vk = load_public_key(node_id, data_dir=base_dir)
        public_keys[node_id] = vk
        db_path = base_dir / node_id / "audit.db"
        res, entries = verify_node_log(node_id, db_path, vk=vk)
        chain_results[node_id] = res
        entries_by_node[node_id] = entries

    reconciliation = reconcile_logs(entries_by_node)
    checkpoints = verify_checkpoints(w_path, entries_by_node, public_keys)

    chains_ok = all(r["status"] == "OK" for r in chain_results.values())
    ok = chains_ok and reconciliation["status"] == "OK" and checkpoints["status"] == "OK"

    return {
        "ok": ok,
        "chains": chain_results,
        "reconciliation": reconciliation,
        "checkpoints": checkpoints,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Verify ARCO audit logs, signatures, and reconciliation.")
    parser.add_argument("--data-dir", type=Path, default=None, help="Path to ARCO data directory")
    parser.add_argument("--json", action="store_true", dest="as_json", help="Emit JSON report")
    args = parser.parse_args(argv)

    report = verify_all(data_dir=args.data_dir)
    if args.as_json:
        print(json.dumps(report, indent=2, ensure_ascii=False))
    else:
        for node_id, res in report["chains"].items():
            if res["status"] == "OK":
                print(f"[OK]    {node_id}: {res['entries']} entries (head seq={res['head_seq']})")
            else:
                print(f"[BREAK] {node_id}: BREAK at seq {res['break_seq']} ({res['reason']})")
        rec = report["reconciliation"]
        print(f"[{rec['status']:<5}] reconciliation: {rec['transactions']} tx, {len(rec['issues'])} issues")
        cp = report["checkpoints"]
        print(f"[{cp['status']:<5}] checkpoints: {cp['checked']} witnessed, {len(cp['issues'])} issues")

    return 0 if report["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
