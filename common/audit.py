"""Hash-chained audit log, one SQLite file per node (BLUEPRINT §2.Q5).

TODO(Perea, DS3): Ed25519 signature per entry, verify.py (chain + signatures + tx_id
reconciliation), checkpoints, evidence export. Never log result values or CURPs.
"""
import hashlib
import json
import sqlite3
import threading

from . import config
from .util import canon, now

GENESIS = "0" * 64


class AuditLog:
    def __init__(self, node_id: str):
        self.node_id = node_id
        self.path = config.node_dir(node_id) / "audit.db"
        self._lock = threading.Lock()
        self._db = sqlite3.connect(self.path, check_same_thread=False)
        self._db.execute("PRAGMA journal_mode=WAL")  # C19
        self._db.execute(
            "CREATE TABLE IF NOT EXISTS log (seq INTEGER PRIMARY KEY, body TEXT NOT NULL,"
            " hash TEXT NOT NULL, sig TEXT)"
        )
        self._db.commit()

    def append(self, entry: dict) -> dict:
        with self._lock:
            row = self._db.execute("SELECT seq, hash FROM log ORDER BY seq DESC LIMIT 1").fetchone()
            seq, prev = (row[0] + 1, row[1]) if row else (1, GENESIS)
            body = {"ts": now(), "node": self.node_id, **entry, "seq": seq, "prev": prev}
            digest = hashlib.sha256(canon(body)).hexdigest()
            self._db.execute("INSERT INTO log (seq, body, hash, sig) VALUES (?, ?, ?, NULL)",
                             (seq, json.dumps(body, ensure_ascii=False), digest))
            self._db.commit()
            return {**body, "hash": digest}

    def entries(self) -> list[dict]:
        with self._lock:
            rows = self._db.execute("SELECT body, hash FROM log ORDER BY seq").fetchall()
        return [{**json.loads(body), "hash": digest} for body, digest in rows]
