"""Local folio bindings (C15). Store pseudonyms, never another copy of the CURP."""
import hmac
import sqlite3
from contextlib import contextmanager

from common import config


class FolioError(ValueError):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


class ExpedienteUnavailable(RuntimeError):
    pass


class Expedientes:
    def __init__(self, node_id: str):
        self.path = config.node_dir(node_id) / "expedientes.db"
        with self.connect() as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("CREATE TABLE IF NOT EXISTS expedientes_activos ("
                       "folio TEXT PRIMARY KEY, status TEXT NOT NULL CHECK(status IN ('OPEN','CLOSED')),"
                       "purpose_code TEXT NOT NULL, subject_pseudonym TEXT NOT NULL)")
            db.execute("CREATE TABLE IF NOT EXISTS aserciones (tx_id TEXT PRIMARY KEY,"
                       "folio TEXT NOT NULL REFERENCES expedientes_activos(folio),"
                       "custodian TEXT NOT NULL, assertion TEXT NOT NULL, subject_salt TEXT NOT NULL)")

    @contextmanager
    def connect(self):
        try:
            db = sqlite3.connect(self.path)
            try:
                db.execute("PRAGMA foreign_keys=ON")
                with db:
                    yield db
            finally:
                db.close()
        except sqlite3.Error:
            raise ExpedienteUnavailable("EXPEDIENTE_UNAVAILABLE") from None

    def bind(self, folio: str, purpose_code: str, subject_pseudonym: str) -> None:
        """First valid demo use opens the folio; subsequent uses cannot reassign it."""
        with self.connect() as db:
            db.execute("BEGIN IMMEDIATE")  # serialize competing first uses, including other connections
            row = db.execute("SELECT status, purpose_code, subject_pseudonym FROM expedientes_activos "
                             "WHERE folio = ?", (folio,)).fetchone()
            if row:
                if row[0] != "OPEN":
                    raise FolioError("FOLIO_MISSING")
                if row[1] != purpose_code:
                    raise FolioError("POLICY_NO_PURPOSE")
                if not hmac.compare_digest(row[2], subject_pseudonym):
                    raise FolioError("FOLIO_SUBJECT_MISMATCH")
            else:
                db.execute("INSERT INTO expedientes_activos VALUES (?, 'OPEN', ?, ?)",
                           (folio, purpose_code, subject_pseudonym))

    def archive(self, folio: str, tx_id: str, custodian: str, assertion: str, subject_salt: str) -> None:
        """Keep each verified answer and its salt; never overwrite earlier evidence."""
        with self.connect() as db:
            db.execute("INSERT INTO aserciones (tx_id, folio, custodian, assertion, subject_salt) "
                       "VALUES (?, ?, ?, ?, ?)", (tx_id, folio, custodian, assertion, subject_salt))
