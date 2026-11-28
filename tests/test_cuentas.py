"""data/cuentas.py: one working account per role, written in the format the pentest uses."""
import json

import pyotp
from fastapi.testclient import TestClient

from common import config
from data import cuentas
from node.app import create_local_app


def test_accounts_log_in_with_their_role(arco, captcha_exempt):
    target, skipped = cuentas.provision("sejuve")
    saved = json.loads(target.read_text(encoding="utf-8"))
    assert skipped == [] and set(saved) == set(cuentas.ACCOUNTS)
    assert all(set(v) == {"username", "password", "totp_secret"} for v in saved.values())
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    client = TestClient(app, headers=captcha_exempt(app))  # login by program, like attacks/ (#91)
    for key, creds in saved.items():
        body = {"username": creds["username"], "password": creds["password"],
                "totp": pyotp.TOTP(creds["totp_secret"]).now()}
        result = client.post("/api/auth/login", json=body)
        assert result.status_code == 200, key
        assert result.json()["role"] == cuentas.ACCOUNTS[key][1]
    assert (config.node_dir("sejuve") / "pentest-enrollment.key").exists()


def test_running_twice_keeps_the_same_credentials(arco):
    first = json.loads(cuentas.provision("cea")[0].read_text(encoding="utf-8"))
    second = json.loads(cuentas.provision("cea")[0].read_text(encoding="utf-8"))
    assert first == second


def test_passwords_are_random_per_node(arco):
    a = json.loads(cuentas.provision("sejuve")[0].read_text(encoding="utf-8"))
    b = json.loads(cuentas.provision("registro_civil")[0].read_text(encoding="utf-8"))
    assert a["admin_nodo"]["password"] != b["admin_nodo"]["password"]
