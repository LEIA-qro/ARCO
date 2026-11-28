"""Loopback authenticated attack matrix; all requests stay in-process through MockTransport."""
import json
import os
import re
import time

import httpx
import pytest
from fastapi.testclient import TestClient

from attacks import auth_matrix
from common import config
from common.schemas import CURP_RE
from data import cuentas
from node.app import create_local_app


def test_loopback_target_rejects_public_or_external_paths():
    for url in ("https://arco-mexico.site", "https://example.com", "http://127.0.0.1:8787/path"):
        with pytest.raises(ValueError):
            auth_matrix.LoopbackTarget(url)
    target = auth_matrix.LoopbackTarget(transport=httpx.MockTransport(lambda request: httpx.Response(200)))
    with pytest.raises(ValueError):
        target.request("GET", "/events")


@pytest.mark.skipif(os.name != "posix", reason="POSIX file modes; load_credentials only checks them there")
def test_credentials_must_not_be_group_or_world_readable(tmp_path):
    path = tmp_path / "credentials.json"
    path.write_text("{}")
    path.chmod(0o644)
    with pytest.raises(SystemExit, match="modo 600"):
        auth_matrix.load_credentials(path)


def test_complete_authenticated_matrix_and_report_redaction(arco, monkeypatch, tmp_path, captcha_exempt):
    saved = json.loads(cuentas.provision("sejuve")[0].read_text(encoding="utf-8"))
    node = arco["nodes"]["sejuve"]

    async def refresh_registry():
        return True

    node.refresh_registry = refresh_registry
    app = create_local_app("sejuve", node)
    frozen = (int(time.time()) // 30) * 30 + 10
    app.state.auth.clock = lambda: frozen
    client = TestClient(app)
    captcha = captcha_exempt(app)  # the login asks for a CAPTCHA since #114; same exemption as attacks/

    def handler(request: httpx.Request) -> httpx.Response:
        path = request.url.path.replace("/api/officer", "/api", 1)
        headers = {name: value for name, value in request.headers.items()
                   if name in ("authorization", "content-type")}
        headers.update(captcha)
        response = client.request(request.method, path, params=request.url.params,
                                  content=request.content, headers=headers)
        return httpx.Response(response.status_code, headers=response.headers, content=response.content)

    target = auth_matrix.LoopbackTarget(transport=httpx.MockTransport(handler))
    target.clock = lambda: frozen
    try:
        code, rep = auth_matrix.run(tmp_path / "unused", tmp_path, target=target, credentials=saved)
    finally:
        client.close()
    assert code == 1  # current verifier incorrectly counts legitimate local denials as missing federated logs
    assert [entry["status"] for entry in rep.entries] == (
        ["protected"] * (len(auth_matrix.CASES) - 1) + ["vulnerable"])
    reconciliation = rep.entries[-1]
    assert reconciliation["id"] == "audit_reconciliation"
    assert reconciliation["detail"]["issues_by_code"] == {"MISSING_REQUESTER_LOG": 9}
    assert set(reconciliation["detail"]["chains"].values()) == {"OK"}
    enumeration = next(entry for entry in rep.entries if entry["id"] == "enumeration")
    assert enumeration["detail"]["rate_limit"]["detail"] == "RATE_LIMIT"
    evidence = (tmp_path / "pentest_report.json").read_text() + (tmp_path / "pentest_report.html").read_text()
    for credential in saved.values():
        assert credential["password"] not in evidence
        assert credential["totp_secret"] not in evidence
    assert not re.search(CURP_RE.strip("^$"), evidence)
    assert '"username"' not in evidence
    assert "access_token" not in evidence and "Bearer " not in evidence
    assert config.node_dir("sejuve") != tmp_path  # generated credentials never enter the report directory
