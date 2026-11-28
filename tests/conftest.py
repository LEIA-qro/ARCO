"""Fresh signed configuration for flow tests, independent of the shipped demo's expiry."""
import json
import secrets

import httpx
import pytest
import yaml

from common import config, keys
from registry.sign_config import demo_bundle
from registry.trust import parse_document
from data.seed import build
from node import app as node_app
from node import peers
from node.auth import current_officer
from node.captcha import AUTOMATION_HEADER
from pki import make_ca


def exempt(app) -> dict:
    """Headers for a test client that logs in by program (no image to read), like attacks/ does.

    Same path as ARCO_CAPTCHA_AUTOMATION=1: a random key held by this app only, never on by default.
    """
    app.state.captcha.automation_key = secrets.token_urlsafe(32)
    return {AUTOMATION_HEADER: app.state.captcha.automation_key}


@pytest.fixture
def captcha_exempt():
    return exempt


def signed_in(app, role="operador_tramite"):
    """Legacy protocol tests isolate auth; test_auth exercises real sessions without this override."""
    app.dependency_overrides[current_officer] = lambda: {
        "officer_ref": "sejuve:op:demo", "role": role,
        "purpose_codes": ["SEJUVE-JUVENTUDES-2026"], "demo_label": "Modo demo"}
    return app


@pytest.fixture
def signed_registry(tmp_path, monkeypatch):
    template = parse_document(config.GLOBAL_CONFIG.read_bytes())["config"]
    nodes = {name: {k: ports[k] for k in ("peer_port", "local_port")}
             for name, ports in template["nodes"].items()}
    doc, roots, signers, node_keys = demo_bundle(nodes, template["policies"])
    for name, node_key in node_keys.items():
        keys.save(tmp_path / name, node_key)  # DATA_DIR of the arco fixture
    source, anchors = tmp_path / "global.yaml", tmp_path / "roots.json"
    source.write_text(yaml.safe_dump(doc))
    anchors.write_text(json.dumps(roots))
    monkeypatch.setattr(config, "GLOBAL_CONFIG", source)
    monkeypatch.setattr(config, "TRUST_ROOTS", anchors)
    return {"document": doc, "signers": signers}


@pytest.fixture
def arco(tmp_path, monkeypatch, signed_registry):
    monkeypatch.setenv("ARCO_NO_HUB", "1")
    build(tmp_path, n=50)
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    nodes = {n: node_app.Node(n) for n in config.NODE_IDS}
    peer_apps = {n: node_app.create_peer_app(n, nodes[n]) for n in config.NODE_IDS}
    sent: list[dict] = []

    async def fake_post(node_id, path, payload, **_):
        sent.append(payload)
        transport = httpx.ASGITransport(app=peer_apps[node_id])
        async with httpx.AsyncClient(transport=transport, base_url="http://peer") as client:
            resp = await client.post(path, json=payload)
            resp.raise_for_status()
            return resp.json()

    monkeypatch.setattr(peers, "post", fake_post)
    local = signed_in(node_app.create_local_app("sejuve", nodes["sejuve"]))
    return {"nodes": nodes, "local": local, "sent": sent, "post": fake_post, "signed_in": signed_in}


@pytest.fixture
def pki(tmp_path, monkeypatch):
    """PKI material in a temp dir, with every PKI helper pointed at it (test_pki, #22)."""
    monkeypatch.setenv("ARCO_PKI_DIR", str(tmp_path))
    make_ca.generate(tmp_path)
    return tmp_path
