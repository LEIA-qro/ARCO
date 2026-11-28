import pyotp
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from common import config
from node.auth import Auth, Login
from node.app import create_local_app

PURPOSE = "SEJUVE-JUVENTUDES-2026"
PASSWORD = "synthetic-test-password"


@pytest.fixture
def account(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    clock = [1800000000]
    auth = Auth("sejuve", clock=lambda: clock[0])
    seed = auth.create("operator", PASSWORD, "operador_tramite", [PURPOSE])
    def credentials(**changes):
        return Login(**{"username": "operator", "password": PASSWORD,
                        "totp": pyotp.TOTP(seed).at(clock[0]), **changes})
    return auth, clock, credentials


def test_mfa_replay_block_survives_restart(account):
    auth, clock, credentials = account
    session = auth.login(credentials())
    assert session["role"] == "operador_tramite" and session["officer_ref"] != "sejuve:op:demo"
    assert session["access_token"] not in str(auth.sessions)
    restarted = Auth("sejuve", clock=lambda: clock[0])
    with pytest.raises(HTTPException, match="LOGIN_FAILED"):
        restarted.login(credentials())
    with auth.db() as db:
        assert db.execute("SELECT password FROM users").fetchone()[0].startswith("$argon2id$")


@pytest.mark.parametrize("unknown", [False, True])
def test_fifth_failure_locks_for_five_minutes_and_recovers(account, unknown):
    auth, clock, credentials = account
    bad = credentials(username="unknown" if unknown else "operator", password="wrong-password")
    for attempt in range(5):
        with pytest.raises(HTTPException) as exc:
            auth.login(bad)
        assert exc.value.status_code == (429 if attempt == 4 else 401)
    restarted = Auth("sejuve", clock=lambda: clock[0])
    with pytest.raises(HTTPException) as exc:
        restarted.login(bad)
    assert exc.value.headers["Retry-After"] == "300"
    clock[0] += 300
    with pytest.raises(HTTPException) as expired:
        restarted.login(bad)
    assert expired.value.status_code == 401
    assert restarted.login(credentials())["token_type"] == "bearer"


def test_totp_required_and_sessions_expire_or_can_be_revoked(account):
    auth, clock, credentials = account
    wrong_code = f"{(int(credentials().totp) + 1) % 1000000:06d}"
    with pytest.raises(HTTPException, match="LOGIN_FAILED"):
        auth.login(credentials(totp=wrong_code))
    session = auth.login(credentials())
    header = "Bearer " + session["access_token"]
    assert auth.actor(header)["officer_ref"] == session["officer_ref"]
    auth.logout(header)
    with pytest.raises(HTTPException, match="AUTH_REQUIRED"):
        auth.actor(header)
    clock[0] += 30
    fresh = auth.login(credentials())
    clock[0] += 1800
    with pytest.raises(HTTPException, match="AUTH_REQUIRED"):
        auth.actor("Bearer " + fresh["access_token"])


@pytest.mark.parametrize("role,purposes,query,audit,refresh", [
    ("operador_tramite", [PURPOSE], 200, 403, 403), ("operador_tramite", [], 403, 403, 403),
    ("supervisor_area", [], 403, 200, 403), ("dpo", [], 403, 200, 403),
    ("admin_nodo", [], 403, 403, 200),
])
def test_real_sessions_enforce_roles_and_identity(arco, monkeypatch, captcha_exempt, role, purposes, query, audit, refresh):
    monkeypatch.setenv("ARCO_DEMO_MODE", "1")
    node = arco["nodes"]["sejuve"]
    app = create_local_app("sejuve", node)  # no dependency override: actual MFA/session path
    seed = app.state.auth.create("user", PASSWORD, role, purposes)
    async def good_refresh():
        return True
    monkeypatch.setattr(node, "refresh_registry", good_refresh)
    client = TestClient(app, headers=captcha_exempt(app))
    body = {"folio": "SEJ-2026-3f9a1c7e5b2d", "curp": "XXAA050312HQTXXXA1", "officer_ref": "spoof"}
    assert client.post("/api/verify", json=body).status_code == 401
    # Frozen clock: two Argon2 logins run before the good one, and a 30 s TOTP boundary in between failed CI.
    t = app.state.auth.clock()
    app.state.auth.clock = lambda: t
    credentials = {"username": "user", "password": PASSWORD, "totp": pyotp.TOTP(seed).at(t)}
    assert client.post("/api/auth/login", json={**credentials, "role": "admin_nodo"}).status_code == 422
    assert client.post("/api/auth/login", json={**credentials, "password": "wrong"}).status_code == 401
    result = client.post("/api/auth/login", json=credentials).json()
    header = {"Authorization": "Bearer " + result["access_token"]}
    assert client.get("/api/auth/session", headers=header).json()["demo_label"] == "Modo demo"
    assert client.post("/api/verify", json=body, headers=header).status_code == query
    assert client.get("/api/audit", headers=header).status_code == audit
    assert client.post("/api/registry/refresh", headers=header).status_code == refresh
    entries = node.audit.entries()
    assert all(e.get("officer_ref") != "spoof" for e in entries)
    assert any(e.get("officer_ref") == result["officer_ref"] and e.get("mfa") is True for e in entries)
    assert PASSWORD not in str(entries) and seed not in str(entries) and result["access_token"] not in str(entries)
    assert client.post("/api/auth/logout", headers=header).status_code == 200
    assert client.get("/api/auth/session", headers=header).status_code == 401
