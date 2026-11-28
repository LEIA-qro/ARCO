"""Regression for #16: failed MFA logins reach the existing evidence exporter."""
import json
import zipfile

import pyotp
import pytest
from fastapi.testclient import TestClient

from common import config
from evidence.export import export_evidence
from node.app import create_local_app


@pytest.mark.parametrize("unknown", [False, True])
def test_failed_logins_and_lockout_are_exported_without_credentials(arco, tmp_path, unknown,
                                                                       captcha_exempt):
    node = arco["nodes"]["sejuve"]
    app = create_local_app("sejuve", node)
    clock = [1800000000]
    app.state.auth.clock = lambda: clock[0]
    username, password = "audituser", "synthetic-login-password"
    seed = app.state.auth.create(username, password, "operador_tramite", [])
    attempted = "unknownuser" if unknown else username
    client = TestClient(app, headers=captcha_exempt(app))
    for attempt in range(6):
        response = client.post("/api/auth/login", json={
            "username": attempted, "password": "synthetic-wrong-password",
            "totp": pyotp.TOTP(seed).at(clock[0]),
        })
        assert response.status_code == (401 if attempt < 4 else 429)
        if attempt >= 4:
            assert response.headers["Retry-After"] == "300"

    clock[0] += 300
    success = client.post("/api/auth/login", json={
        "username": username, "password": password, "totp": pyotp.TOTP(seed).at(clock[0]),
    })
    assert success.status_code == 200
    entries = node.audit.entries()
    failures = [e for e in entries if e.get("reason") in {"LOGIN_FAILED", "LOGIN_LOCKED"}]
    assert len(failures) == 6 and all(e["decision"] == "incident" for e in failures)
    assert all(e["officer_ref"].startswith("login:") and e["mfa"] is False for e in failures)
    assert entries[-1]["decision"] == "auth" and entries[-1]["reason"] == "LOGIN_OK"

    output = export_evidence(data_dir=config.DATA_DIR, output_path=tmp_path / "evidence.zip")
    with zipfile.ZipFile(output) as bundle:
        incidents = json.loads(bundle.read("incidentes.json"))
        assert incidents["total_incidents"] == 6
        assert [i["nature"] for i in incidents["incidents"]].count("LOGIN_LOCKED") == 2
        assert all(i["nature"] != "LOGIN_OK" for i in incidents["incidents"])
        assert json.loads(bundle.read("verify_report.json"))["ok"] is True
        contents = b"\n".join(bundle.read(name) for name in bundle.namelist())
    for private in (username, attempted, password, "synthetic-wrong-password", seed,
                    pyotp.TOTP(seed).at(clock[0]), success.json()["access_token"]):
        assert private.encode() not in contents
