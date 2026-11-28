"""Local MFA accounts; persistent lockout/replay protection, single-process bearer sessions."""
import argparse
import hashlib
import json
import math
import os
import re
import secrets
import threading
from contextlib import closing, contextmanager
from datetime import datetime, timezone
from getpass import getpass

import pyotp
import sqlite3
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Header, HTTPException, Request
from pydantic import Field

from common import config
from common.schemas import Strict
from common.util import new_id, now, write_private

ROLES = ("operador_tramite", "supervisor_area", "dpo", "admin_nodo")
USER_RE = r"^[a-z][a-z0-9_]{2,31}$"
PH = PasswordHasher()
DUMMY_HASH = PH.hash(secrets.token_urlsafe(32))


class Login(Strict):
    username: str = Field(pattern=USER_RE)
    password: str = Field(min_length=1, max_length=128, repr=False)
    totp: str = Field(pattern=r"^[0-9]{6}$", repr=False)
    # Additive (issue #91): checked and consumed by node/app.py before any credential is touched.
    captcha_id: str | None = Field(default=None, pattern=r"^[A-Za-z0-9_-]{22,128}$", repr=False)
    captcha_answer: str | None = Field(default=None, min_length=1, max_length=4096, repr=False)  # ALTCHA payload


class Auth:
    def __init__(self, node_id: str, clock=None):
        self.node_id, self.clock = node_id, clock or now
        self.path = config.node_dir(node_id) / "auth.db"
        if not self.path.exists():  # created 0600 before SQLite opens it; -wal/-shm copy its mode
            write_private(self.path, b"", exclusive=True)
        self.sessions: dict[str, tuple[int, dict]] = {}
        self._lock = threading.Lock()
        with self.db() as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("CREATE TABLE IF NOT EXISTS users (name TEXT PRIMARY KEY, password TEXT NOT NULL,"
                       "secret TEXT NOT NULL, role TEXT NOT NULL, purposes TEXT NOT NULL,"
                       "officer_ref TEXT NOT NULL, last_step INTEGER NOT NULL DEFAULT -1)")
            db.execute("CREATE TABLE IF NOT EXISTS attempts (name TEXT PRIMARY KEY,"
                       "failures INTEGER NOT NULL, blocked_until INTEGER NOT NULL)")

    @contextmanager
    def db(self):
        with closing(sqlite3.connect(self.path)) as db, db:
            yield db

    def create(self, username: str, password: str, role: str, purposes: list[str]) -> str:
        if not re.fullmatch(USER_RE, username) or role not in ROLES or not 12 <= len(password) <= 128:
            raise ValueError("Invalid account parameters")
        secret = pyotp.random_base32()
        with self.db() as db:
            db.execute("INSERT INTO users (name,password,secret,role,purposes,officer_ref) VALUES (?,?,?,?,?,?)",
                       (username, PH.hash(password), secret, role, json.dumps(purposes),
                        f"{self.node_id}:op:{new_id()}"))
        return secret

    def login(self, body: Login) -> dict:
        t, error = self.clock(), None
        with self.db() as db:
            db.execute("BEGIN IMMEDIATE")
            count, until = db.execute("SELECT failures,blocked_until FROM attempts WHERE name=?",
                                     (body.username,)).fetchone() or (0, 0)
            if until > t:
                raise HTTPException(429, "LOGIN_LOCKED", headers={"Retry-After": str(math.ceil(until - t))})
            count = 0 if until else count
            user = db.execute("SELECT password,secret,role,purposes,officer_ref,last_step FROM users WHERE name=?",
                              (body.username,)).fetchone()
            try:
                password_ok = PH.verify(user[0] if user else DUMMY_HASH, body.password)
            except (VerificationError, InvalidHashError):
                password_ok = False
            valid = (user is not None and password_ok and int(t // 30) > user[5]
                     and pyotp.TOTP(user[1]).verify(body.totp, for_time=datetime.fromtimestamp(t, timezone.utc)))
            if not valid:
                count += 1
                db.execute("INSERT INTO attempts VALUES (?,?,?) ON CONFLICT(name) DO UPDATE SET "
                           "failures=excluded.failures,blocked_until=excluded.blocked_until",
                           (body.username, count, t + 300 if count >= 5 else 0))
                error = HTTPException(429, "LOGIN_LOCKED", headers={"Retry-After": "300"}) if count >= 5 \
                    else HTTPException(401, "LOGIN_FAILED")
            else:
                db.execute("UPDATE users SET last_step=? WHERE name=?", (int(t // 30), body.username))
                db.execute("DELETE FROM attempts WHERE name=?", (body.username,))
        if error:
            raise error  # after committing the failed-attempt counter
        actor = {"officer_ref": user[4], "role": user[2], "purpose_codes": json.loads(user[3]),
                 "demo_label": "Modo demo" if os.environ.get("ARCO_DEMO_MODE") == "1" else None}
        token = secrets.token_urlsafe(32)
        with self._lock:
            self.sessions = {k: v for k, v in self.sessions.items() if v[0] > t}
            self.sessions[self.digest(token)] = (t + 1800, actor)
        return {"access_token": token, "token_type": "bearer", "expires_in": 1800, **actor}

    @staticmethod
    def digest(token: str) -> str:
        return hashlib.sha256(token.encode()).hexdigest()

    def actor(self, authorization: str | None) -> dict:
        scheme, _, token = (authorization or "").partition(" ")
        with self._lock:
            item = self.sessions.get(self.digest(token)) if scheme.lower() == "bearer" else None
        if not item or item[0] <= self.clock():
            raise HTTPException(401, "AUTH_REQUIRED", headers={"WWW-Authenticate": "Bearer"})
        return item[1]

    def logout(self, authorization: str) -> None:
        with self._lock:
            self.sessions.pop(self.digest(authorization.partition(" ")[2]), None)


def current_officer(request: Request, authorization: str | None = Header(default=None)) -> dict:
    return request.app.state.auth.actor(authorization)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Provision a local MFA account (no default credentials).")
    parser.add_argument("username")
    parser.add_argument("role", choices=ROLES)
    parser.add_argument("--purpose", action="append", default=[])
    parser.add_argument("--node", choices=config.NODE_IDS, default="sejuve")
    args = parser.parse_args()
    auth = Auth(args.node)
    secret = auth.create(args.username, getpass("New password (12+ characters): "), args.role, args.purpose)
    target = config.node_dir(args.node) / f"{args.username}-enrollment.key"
    write_private(target, pyotp.TOTP(secret).provisioning_uri(args.username, issuer_name="ARCO"), exclusive=True)
    print(f"Account created; private TOTP enrollment URI saved to {target}. Do not share or commit it.")
