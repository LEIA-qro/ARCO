"""Attack 2 (must, the pitch clincher): tampering with the audit log is detected.

Works on a COPY of the node's audit.db (the demo's log is never touched). Two tamper
levels, both must be caught by verify.py (#17), the same verifier the judges get:

1. Naive edit: rewrite an entry body (deny -> allow). The stored hash no longer matches
   the content: HASH_MISMATCH at the edited row.
2. Careful edit: the attacker also recomputes the row hash. The chain now checks out, but
   the Ed25519 signature over the old digest does not: INVALID_SIGNATURE at the same row.
   (And even with the signing key, the witness checkpoints of #17 catch a rewrite.)
"""
import hashlib
import json
import shutil
import sqlite3
import tempfile
from pathlib import Path

import verify
from common.audit import load_public_key
from common.util import canon

from .report import Report

ID = "tamper_log"
NAME = "Alteración de la bitácora encadenada y firmada"
PRIORITY = "must"
EXPECTED = ("Cualquier edición deja la bitácora inválida ante verify.py: la edición ingenua "
            "rompe el hash de la fila (HASH_MISMATCH) y la que además recalcula el hash "
            "rompe la firma Ed25519 (INVALID_SIGNATURE).")


def run(report: Report, db_path: Path, *, log=print) -> None:
    node_id = db_path.parent.name
    rows = read_rows(db_path)
    if len(rows) < 2:  # a one-row log can't demo both levels; ask for traffic first
        report.add(ID, NAME, expected=EXPECTED, priority=PRIORITY, passed=False,
                   observed=f"La bitácora tiene {len(rows)} fila(s); corre antes una consulta "
                            "de la demo (python run_all.py) y repite el ataque.")
        log(f"[FALLO] {ID}: bitácora sin filas suficientes")
        return
    # Prefer the last deny (the edit the attacker wishes had never happened); with per-row
    # Ed25519 signatures even the last row is caught, successor or not.
    target_row = next((r for r in reversed(rows) if r["body"].get("decision") == "deny"), rows[-1])
    naive = tamper(_fresh_copy(db_path), node_id, target_row, recompute=False,
                   data_dir=db_path.parent.parent)
    careful = tamper(_fresh_copy(db_path), node_id, target_row, recompute=True,
                     data_dir=db_path.parent.parent)
    detected = naive["reason"] == "HASH_MISMATCH" and careful["reason"] == "INVALID_SIGNATURE"
    observed = (f"Sobre una copia de la bitácora de {node_id} (fila seq={target_row['seq']}): "
                f"la edición ingenua la detecta como {naive['reason']} (fila {naive['break_seq']}) "
                f"y la edición con hash recalculado como {careful['reason']} "
                f"(fila {careful['break_seq']}); verify.py: status=BREAK en ambos.")
    report.add(ID, NAME, expected=EXPECTED, observed=observed, passed=detected,
               priority=PRIORITY,
               log_entries=[target_row["body"] | {"hash": target_row["hash"]}],
               detail={"naive": naive, "careful": careful})
    log(f"[{'ok' if detected else 'FALLO'}] {ID}: {observed}")


def _fresh_copy(db_path: Path) -> Path:
    """A throwaway copy of the audit log (db + WAL files); the demo's log is never touched."""
    copy_dir = Path(tempfile.mkdtemp(prefix="arco-pentest-"))
    copy = copy_dir / db_path.name
    for suffix in ("", "-wal", "-shm"):  # the WAL files hold rows not yet checkpointed
        source = db_path.with_name(db_path.name + suffix)
        if source.exists():
            shutil.copy(source, copy.with_name(copy.name + suffix))
    return copy


def read_rows(db_path: Path) -> list[dict]:
    db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    try:
        return [{"seq": seq, "body": json.loads(body), "hash": digest}
                for seq, body, digest in db.execute(
                    "SELECT seq, body, hash FROM log ORDER BY seq")]
    finally:
        db.close()


def tamper(db: Path, node_id: str, row: dict, *, recompute: bool, data_dir: Path) -> dict:
    """Rewrite one entry on a copy: decision deny -> allow (what the attacker wishes happened)."""
    conn = sqlite3.connect(db)
    try:
        body = json.loads(conn.execute(
            "SELECT body FROM log WHERE seq = ?", (row["seq"],)).fetchone()[0])
        body["decision"] = "allow" if body.get("decision") == "deny" else "deny"
        stored = row_hash(body) if recompute else row["hash"]
        conn.execute("UPDATE log SET body = ?, hash = ? WHERE seq = ?",
                     (json.dumps(body, ensure_ascii=False), stored, row["seq"]))
        conn.commit()
        # Detection with the canonical verifier: chain + Ed25519 signature per row.
        vk = load_public_key(node_id, data_dir=data_dir)
        status, _ = verify.verify_node_log(node_id, db, vk=vk)
        return {"status": status.get("status"), "reason": status.get("reason", "OK"),
                "break_seq": status.get("break_seq", row["seq"])}
    finally:
        conn.close()
        shutil.rmtree(db.parent, ignore_errors=True)  # the throwaway copy leaves nothing behind


def row_hash(body: dict) -> str:
    return hashlib.sha256(canon(body)).hexdigest()

