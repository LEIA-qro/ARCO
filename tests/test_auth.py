import pyotp
import pytest
from fastapi import HTTPException

from common import config
from node.auth import Auth, Login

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
