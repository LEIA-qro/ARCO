"""Attack 2 (must, the pitch clincher): tampering with the audit log is detected.

Works on a COPY of the node's audit.db (the demo's log is never touched). Two tamper
levels, both must be caught by re-deriving the chain with the same rules as
common/audit.py (GENESIS, canon, sha256) — the same check verify.py (#17) runs:

1. Naive edit: rewrite an entry body (deny -> allow). The stored hash no longer matches
   the content, so the row itself fails.
2. Careful edit: the attacker also recomputes the row hash. The NEXT row's `prev` no
   longer chains, so the tamper just moves to the following row.
"""
import hashlib
import json
import shutil
import sqlite3
import tempfile
from pathlib import Path

from common.audit import GENESIS
from common.util import canon

from .report import Report

ID = "tamper_log"
NAME = "Alteración de la bitácora encadenada"
PRIORITY = "must"
EXPECTED = ("Cualquier edición deja la cadena inválida: el hash de la fila alterada ya no "
            "corresponde a su contenido y, si el atacante recalcula ese hash, el `prev` de "
            "la fila siguiente se rompe. La verificación lo detecta en ambos niveles.")


def run(report: Report, db_path: Path, *, log=print) -> None:
    rows = read_rows(db_path)
    if len(rows) < 2:  # a one-row log can't demo the prev-link level; ask for traffic first
        report.add(ID, NAME, expected=EXPECTED,
                   observed=f"La bitácora tiene {len(rows)} fila(s); corre antes una consulta "
                            "de la demo (python run_all.py) y repite el ataque.",
                   passed=False)
        log(f"[FALLO] {ID}: bitácora sin filas suficientes")
        return
    # Tamper a row that still has a successor, so the recomputed-hash edit breaks the chain.
    target_row = next((r for r in reversed(rows[:-1]) if r["body"].get("decision") == "deny"),
                      rows[-2])
    naive = tamper(_fresh_copy(db_path), target_row, recompute=False)
    careful = tamper(_fresh_copy(db_path), target_row, recompute=True)
    detected = naive["level"] == "hash" and careful["level"] == "prev"
    observed = (f"Sobre una copia de la bitácora de {target_row['body'].get('node')} "
                f"(fila seq={target_row['seq']}): la edición ingenua se detecta en el nivel "
                f"'{naive['level']}' (fila {naive['seq']}) y la edición con hash recalculado "
                f"en el nivel '{careful['level']}' (fila {careful['seq']}).")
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


def verify_chain(rows: list[tuple[int, str, str]]) -> dict | None:
    """First broken link, the same check as common/audit.py's hash rule. None if intact."""
    prev = GENESIS
    for seq, body_text, stored in rows:
        body = json.loads(body_text)
        if _row_hash(body) != stored:
            return {"seq": seq, "level": "hash"}
        if body.get("prev") != prev:
            return {"seq": seq, "level": "prev"}
        prev = stored
    return None


def tamper(db: Path, row: dict, *, recompute: bool) -> dict:
    """Rewrite one entry on a copy: decision deny -> allow (what the attacker wishes happened)."""
    conn = sqlite3.connect(db)
    try:
        body = json.loads(conn.execute(
            "SELECT body FROM log WHERE seq = ?", (row["seq"],)).fetchone()[0])
        body["decision"] = "allow" if body.get("decision") == "deny" else "deny"
        stored = _row_hash(body) if recompute else row["hash"]
        conn.execute("UPDATE log SET body = ?, hash = ? WHERE seq = ?",
                     (json.dumps(body, ensure_ascii=False), stored, row["seq"]))
        conn.commit()
        rows = [(seq, text, digest) for seq, text, digest in
                conn.execute("SELECT seq, body, hash FROM log ORDER BY seq")]
        return verify_chain(rows) or {"seq": row["seq"], "level": "undetected"}
    finally:
        conn.close()
        shutil.rmtree(db.parent, ignore_errors=True)  # the throwaway copy leaves nothing behind


def _row_hash(body: dict) -> str:
    return hashlib.sha256(canon(body)).hexdigest()
