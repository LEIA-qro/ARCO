"""Endpoints of the running demo (live) or the in-process stand-in used by tests (issue #22).

The local node APIs are behind TOTP sessions (#58): the live target carries the bearer
token the runner obtains (existing `--token` or login with `--user`/`--password`), the
tests use the `signed_in` dependency override from tests/conftest.py. Audit evidence is
read straight from each node's SQLite log (metadata and pseudonyms only): the same bytes
the /api/audit view serves, without needing a dpo session for evidence collection.
Peer-to-peer sends always go through node.peers.post so they carry the mTLS client
certificate exactly like a node would.
"""
import asyncio
import json
import sqlite3
import time
import urllib.parse
from typing import Protocol

import httpx
import pyotp

from common import config
from common.util import new_id
from node import captcha, peers

TIMEOUT = 10


class Target(Protocol):
    def local_post(self, node_id: str, path: str, body: dict) -> httpx.Response: ...
    def audit(self, node_id: str) -> list[dict]: ...


def read_audit(node_id: str) -> list[dict]:
    """The node's own audit entries (body + hash + sig), as /api/audit serves them."""
    path = config.node_dir(node_id) / "audit.db"
    db = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    try:
        return [{**json.loads(body), "hash": digest, "sig": sig}
                for body, digest, sig in db.execute("SELECT body, hash, sig FROM log ORDER BY seq")]
    finally:
        db.close()


class Live:
    """The demo started with python run_all.py; ports come from config/nodes.json."""

    def __init__(self, token: str = ""):
        self.token = token

    def local_post(self, node_id: str, path: str, body: dict) -> httpx.Response:
        port = config.CONFIG["nodes"][node_id]["local_port"]
        return httpx.post(f"http://127.0.0.1:{port}{path}", json=body, timeout=TIMEOUT,
                          headers={"authorization": f"Bearer {self.token}"})

    def audit(self, node_id: str) -> list[dict]:
        return read_audit(node_id)


class Asgi:
    """In-process stand-in for tests: the local app is served through ASGITransport."""

    def __init__(self, local_apps: dict[str, object]):
        self.local_apps = local_apps

    def local_post(self, node_id: str, path: str, body: dict) -> httpx.Response:
        async def go() -> httpx.Response:
            transport = httpx.ASGITransport(app=self.local_apps[node_id])
            async with httpx.AsyncClient(transport=transport, base_url="http://local") as client:
                return await client.post(path, json=body)

        return asyncio.run(go())

    def audit(self, node_id: str) -> list[dict]:
        return read_audit(node_id)


def peer_post(node_id: str, path: str, payload: dict) -> dict:
    """One mTLS node-to-node POST as sejuve (node/peers.py picks the client certificate)."""
    return asyncio.run(peers.post(node_id, path, payload, client_id="sejuve"))


def demo_running() -> bool:
    """True if SEJUVE's local API answers (401 AUTH_REQUIRED is fine: it means it is up)."""
    try:
        resp = httpx.get(_local_url("sejuve") + "/api/auth/session", timeout=TIMEOUT)
        return resp.status_code in (200, 401)
    except httpx.HTTPError:
        return False


def login(username: str, password: str, node_id: str = "sejuve") -> str:
    """Real TOTP login; the enrollment secret comes from data/<node>/<user>-enrollment.key."""
    enrollment = config.node_dir(node_id) / f"{username}-enrollment.key"
    if not enrollment.exists():
        raise SystemExit(f"Falta la inscripción TOTP de {username}: {enrollment}. "
                         "Créala con: python -m node.auth " + username + " operador_tramite "
                         "--purpose SEJUVE-JUVENTUDES-2026")
    query = urllib.parse.parse_qs(urllib.parse.urlparse(enrollment.read_text()).query)
    totp = pyotp.TOTP(query["secret"][0])
    step_left = 30 - (time.time() % 30)
    if step_left < 3:  # a code near the boundary could expire mid-request; wait for a fresh step
        time.sleep(step_left + 0.5)
    for attempt in range(2):  # a code can still straddle a step between now() and the server
        resp = httpx.post(_local_url(node_id) + "/api/auth/login",
                          json={"username": username, "password": password, "totp": totp.now()},
                          headers=automation_headers(node_id), timeout=TIMEOUT)
        if resp.status_code == 200:
            return resp.json()["access_token"]
        if resp.status_code != 401:
            break
    if resp.status_code == 400 and str(resp.json().get("detail", "")).startswith("CAPTCHA_"):
        raise SystemExit("El login pide CAPTCHA (issue #91) y este script no resuelve imágenes. "
                         "Arranca la demo con la exención local: ARCO_CAPTCHA_AUTOMATION=1 python "
                         "run_all.py (en PowerShell: $env:ARCO_CAPTCHA_AUTOMATION=1), o pasa --token "
                         "de una sesión abierta en la web.")
    raise SystemExit(f"No pude iniciar sesión como {username}: HTTP {resp.status_code} "
                     f"{resp.json().get('detail')}")


def automation_headers(node_id: str) -> dict:
    """The local CAPTCHA exemption key the node wrote at startup, if it was started with
    ARCO_CAPTCHA_AUTOMATION=1 (node/captcha.py). Without it the login asks for a CAPTCHA."""
    path = captcha.automation_key_path(node_id)
    return {captcha.AUTOMATION_HEADER: path.read_text().strip()} if path.exists() else {}


def _local_url(node_id: str) -> str:
    return f"http://127.0.0.1:{config.CONFIG['nodes'][node_id]['local_port']}"


def fresh_folio() -> str:
    """A folio that has never been bound (#55): the pattern needs 12 random hex chars."""
    return "SEJ-2026-" + new_id()[:12]
