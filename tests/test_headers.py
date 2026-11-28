"""Security headers on the hub, node APIs and registry (issue #21, C31).

Always: nosniff, X-Frame-Options: DENY, Referrer-Policy: no-referrer,
Cache-Control: no-store on API responses. HSTS only on TLS listeners (peer).
CSP: 'unsafe-inline' in script-src only until the web build ships its hashes.
"""
import shutil
import subprocess

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from common import config, headers, internal
from hub import app as hub_app
from node import app as node_app
from registry.app import create_app

BASE = headers._BASE  # the three headers every response must carry


def test_hub_responses_carry_headers():
    client = TestClient(hub_app.app)
    event = {"ts": 0, "node": "sejuve", "kind": "verify"}
    api = client.post("/internal/event", json=event,  # API response: no-store too
                      headers={internal.HEADER: internal.secret()})
    assert api.status_code == 200
    for name, value in BASE.items():
        assert api.headers[name] == value
    assert api.headers["Cache-Control"] == "no-store"
    assert api.headers["Content-Security-Policy"].startswith("default-src 'self'")
    page = client.get("/")  # static or fallback page: base headers, no no-store
    for name, value in BASE.items():
        assert page.headers[name] == value
    assert "Cache-Control" not in page.headers
    assert "Strict-Transport-Security" not in page.headers  # hub is plain HTTP


def test_registry_responses_carry_headers():
    client = TestClient(create_app())  # YAML only: every path counts as API
    response = client.get("/global_config.yaml")
    assert response.status_code == 200
    for name, value in BASE.items():
        assert response.headers[name] == value
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["Content-Security-Policy"] == "default-src 'self'"


@pytest.fixture
def node_apps(signed_registry, tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    node = node_app.Node("sejuve")
    return (node_app.create_local_app("sejuve", node),
            node_app.create_peer_app("sejuve", node))


def test_local_api_headers_no_hsts(node_apps):
    local, _ = node_apps
    client = TestClient(local)
    response = client.get("/api/audit")
    assert response.status_code == 401  # protected API errors still need the headers
    for name, value in BASE.items():
        assert response.headers[name] == value
    assert response.headers["Cache-Control"] == "no-store"
    assert "Strict-Transport-Security" not in response.headers  # plain HTTP listener


def test_peer_api_headers_with_hsts(node_apps):
    _, peer = node_apps
    client = TestClient(peer)
    response = client.post("/v1/query", json={})  # invalid envelope: still our headers
    for name, value in BASE.items():
        assert response.headers[name] == value
    assert response.headers["Cache-Control"] == "no-store"
    assert response.headers["Strict-Transport-Security"] == headers._HSTS[1]


def test_hsts_and_csp_are_options():
    app = FastAPI()
    headers.add_security_headers(app, csp=None)
    client = TestClient(app)
    response = client.get("/anything")
    for name, value in BASE.items():
        assert response.headers[name] == value
    assert "Cache-Control" not in response.headers  # not an API path
    assert "Content-Security-Policy" not in response.headers
    assert "Strict-Transport-Security" not in response.headers


def test_csp_tightens_when_the_build_ships_hashes(tmp_path, monkeypatch):
    hashes = tmp_path / "csp-hashes.txt"
    hashes.write_text("'sha256-AAA='\n'sha256-BBB='\n")
    monkeypatch.setattr(headers, "HASHES_FILE", hashes)
    monkeypatch.setattr(headers, "WEB_OUT", tmp_path)
    script_src = headers.hub_csp().split("script-src ")[1].split(";")[0]
    assert script_src == "'self' 'sha256-AAA=' 'sha256-BBB='"
    assert "unsafe-inline" not in script_src  # strict CSP, no code change needed


def test_hub_csp_allows_the_same_origin_map_worker_and_nothing_inline_for_objects():
    csp = headers.hub_csp()
    for directive in ("worker-src 'self'", "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'"):
        assert directive in csp.split("; ")


def test_csp_reads_the_file_the_web_build_writes(tmp_path, monkeypatch):
    """web/scripts/csp-hashes.mjs: one quoted 'sha256-…' per line, trailing newline (issue #97)."""
    out = tmp_path / "out"
    (out / "panel").mkdir(parents=True)
    (out / "index.html").write_text("<script src='/a.js'></script><script>alert(1)</script>", encoding="utf-8")
    (out / "panel" / "index.html").write_text("<script>alert(1)</script>", encoding="utf-8")
    script = config.ROOT / "web" / "scripts" / "csp-hashes.mjs"
    if shutil.which("node") is None:
        pytest.skip("node is not installed")
    subprocess.run(["node", str(script), str(out)], check=True, capture_output=True)
    monkeypatch.setattr(headers, "HASHES_FILE", out / "csp-hashes.txt")
    monkeypatch.setattr(headers, "WEB_OUT", out)
    script_src = headers.hub_csp().split("script-src ")[1].split(";")[0]
    assert script_src == "'self' 'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='"


def test_csp_falls_back_without_hashes(tmp_path, monkeypatch):
    monkeypatch.setattr(headers, "HASHES_FILE", tmp_path / "missing.txt")
    monkeypatch.setattr(headers, "WEB_OUT", tmp_path)
    script_src = headers.hub_csp().split("script-src ")[1].split(";")[0]
    assert script_src == "'self' 'unsafe-inline'"  # UI keeps working until the build ships hashes
