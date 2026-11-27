"""Fresh signed configuration for flow tests, independent of the shipped demo's expiry."""
import json

import httpx
import pytest
import yaml

from common import config
from registry.sign_config import demo_bundle
from registry.trust import parse_document
from data.seed import build
from node import app as node_app
from node import peers


@pytest.fixture
def signed_registry(tmp_path, monkeypatch):
    template = parse_document(config.GLOBAL_CONFIG.read_bytes())["config"]
    nodes = {name: {k: ports[k] for k in ("peer_port", "local_port")}
             for name, ports in template["nodes"].items()}
    doc, roots, keys, _ = demo_bundle(nodes, template["policies"])
    source, anchors = tmp_path / "global.yaml", tmp_path / "roots.json"
    source.write_text(yaml.safe_dump(doc))
    anchors.write_text(json.dumps(roots))
    monkeypatch.setattr(config, "GLOBAL_CONFIG", source)
    monkeypatch.setattr(config, "TRUST_ROOTS", anchors)
    return {"document": doc, "signers": keys}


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
    local = node_app.create_local_app("sejuve", nodes["sejuve"])
    return {"nodes": nodes, "local": local, "sent": sent, "post": fake_post}
