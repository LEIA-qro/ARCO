"""Hash-chained, Ed25519-signed audit log, one SQLite file per node (BLUEPRINT §2.Q5).

Never log result values or CURPs.
"""
import hashlib
import json
import os
import sqlite3
import threading
from pathlib import Path

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import (
    Ed25519PrivateKey,
    Ed25519PublicKey,
)

from . import config
from .util import canon, now

GENESIS = "0" * 64


def _key_paths(node_id: str) -> tuple[Path, Path]:
    base = config.node_dir(node_id)
    return base / "audit_ed25519.key", base / "audit_ed25519.pub"


def load_or_create_signing_key(node_id: str) -> Ed25519PrivateKey:
    """Load or generate a per-node Ed25519 keypair for audit log signing."""
    sk_path, pk_path = _key_paths(node_id)
    if sk_path.exists():
        sk = Ed25519PrivateKey.from_private_bytes(sk_path.read_bytes())
    else:
        sk = Ed25519PrivateKey.generate()
        sk_path.write_bytes(
            sk.private_bytes(
                encoding=serialization.Encoding.Raw,
                format=serialization.PrivateFormat.Raw,
                encryption_algorithm=serialization.NoEncryption(),
            )
        )
        if os.name == "posix":
            os.chmod(sk_path, 0o600)
    if not pk_path.exists():
        pk_path.write_bytes(
            sk.public_key().public_bytes(
                encoding=serialization.Encoding.Raw,
                format=serialization.PublicFormat.Raw,
            )
        )
    return sk


def load_public_key(node_id: str, data_dir: Path | None = None) -> Ed25519PublicKey | None:
    """Load a node's Ed25519 public key for audit verification."""
    base = (data_dir / node_id) if data_dir is not None else config.node_dir(node_id)
    pk_path = base / "audit_ed25519.pub"
    if pk_path.exists():
        return Ed25519PublicKey.from_public_bytes(pk_path.read_bytes())
    sk_path = base / "audit_ed25519.key"
    if sk_path.exists():
        return Ed25519PrivateKey.from_private_bytes(sk_path.read_bytes()).public_key()
    return None


def default_witness_path(data_dir: Path | None = None) -> Path:
    base = data_dir if data_dir is not None else config.DATA_DIR
    return base / "testigo" / "checkpoints.jsonl"


class AuditLog:
    def __init__(
        self,
        node_id: str,
        sk: Ed25519PrivateKey | None = None,
        witness_path: Path | None = None,
    ):
        self.node_id = node_id
        self.path = config.node_dir(node_id) / "audit.db"
        self.sk = sk or load_or_create_signing_key(node_id)
        self.vk = self.sk.public_key()
        self._witness_path = witness_path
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
            sig = self.sk.sign(bytes.fromhex(digest)).hex()
            self._db.execute(
                "INSERT INTO log (seq, body, hash, sig) VALUES (?, ?, ?, ?)",
                (seq, json.dumps(body, ensure_ascii=False), digest, sig),
            )
            self._db.commit()
            record = {**body, "hash": digest, "sig": sig}
        # C25: emit a witnessed checkpoint after every deny to narrow the rewrite window
        if entry.get("decision") == "deny":
            self.checkpoint()
        return record

    def checkpoint(self, witness_path: Path | None = None) -> dict | None:
        """Emit a signed checkpoint {node, seq, head_hash, ts, sig} to the external witness."""
        with self._lock:
            row = self._db.execute("SELECT seq, hash FROM log ORDER BY seq DESC LIMIT 1").fetchone()
            if not row:
                return None
            seq, head_hash = row
        payload = {"node": self.node_id, "seq": seq, "head_hash": head_hash, "ts": now()}
        sig = self.sk.sign(canon(payload)).hex()
        record = {**payload, "sig": sig}
        target = witness_path or self._witness_path or default_witness_path()
        target.parent.mkdir(parents=True, exist_ok=True)
        with target.open("a", encoding="utf-8") as fh:
            fh.write(json.dumps(record, sort_keys=True, separators=(",", ":"), ensure_ascii=False) + "\n")
        return record

    def entries(self) -> list[dict]:
        with self._lock:
            rows = self._db.execute("SELECT body, hash, sig FROM log ORDER BY seq").fetchall()
        return [{**json.loads(body), "hash": digest, "sig": sig} for body, digest, sig in rows]

    def close(self) -> None:
        with self._lock:
            self._db.close()
