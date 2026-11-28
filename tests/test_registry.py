import asyncio
import copy
import json

import httpx
import pytest
import yaml

from common import config
from common import keys as node_keys_mod
from registry.app import create_app
from registry.sign_config import demo_bundle, sign_payload
from registry.trust import ConfigError, ConfigStore, parse_document, verify_document


@pytest.fixture
def bundle(tmp_path, monkeypatch):
    payload = parse_document(config.GLOBAL_CONFIG.read_bytes())["config"]
    nodes = {name: {k: ports[k] for k in ("peer_port", "local_port")}
             for name, ports in payload["nodes"].items()}
    doc, roots, keys, node_keys = demo_bundle(nodes, payload["policies"])
    for name, node_key in node_keys.items():
        node_keys_mod.save(tmp_path / name, node_key)
    source, anchors = tmp_path / "global.yaml", tmp_path / "roots.json"
    source.write_text(yaml.safe_dump(doc))
    anchors.write_text(json.dumps(roots))
    monkeypatch.setattr(config, "GLOBAL_CONFIG", source)
    monkeypatch.setattr(config, "TRUST_ROOTS", anchors)
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    monkeypatch.setenv("ARCO_NO_HUB", "1")
    return doc, roots, keys, source, anchors


def test_two_distinct_signers_cover_nodes_and_policies(bundle):
    doc, roots, *_ = bundle
    assert verify_document(doc, roots) == doc["config"]
    for section in ("nodes", "policies"):
        forged = copy.deepcopy(doc)
        if section == "nodes":
            forged["config"]["nodes"]["cea"]["x_pub"] = forged["config"]["nodes"]["sejuve"]["x_pub"]
        else:
            forged["config"]["policies"][0]["purpose_code"] = "UNAUTHORIZED"
        with pytest.raises(ConfigError, match="CONFIG_BAD_SIGNATURE"):
            verify_document(forged, roots)


def test_single_signature_or_duplicate_does_not_reach_quorum(bundle):
    doc, roots, *_ = bundle
    bad = {**doc, "signatures": doc["signatures"][:1]}
    with pytest.raises(ConfigError, match="CONFIG_QUORUM"):
        verify_document(bad, roots)
    bad["signatures"] *= 2
    with pytest.raises(ConfigError, match="CONFIG_BAD_SIGNATURE"):
        verify_document(bad, roots)


def test_a_quorum_must_cover_each_custodian(bundle):
    doc, roots, keys, *_ = bundle
    # STI + RC can approve RC but cannot silently authorize CEA.
    signed = sign_payload(doc["config"], {k: keys[k] for k in ("sti", "dpo_registro_civil")})
    with pytest.raises(ConfigError, match="CONFIG_QUORUM"):
        verify_document(signed, roots)


def test_download_cannot_supply_its_own_trust_roots(bundle):
    doc, roots, *_ = bundle
    forged, _, _, _ = demo_bundle(doc["config"]["nodes"], doc["config"]["policies"])
    with pytest.raises(ConfigError, match="CONFIG_BAD_SIGNATURE"):
        verify_document(forged, roots)


def test_even_a_validly_signed_malformed_policy_is_rejected(bundle):
    doc, roots, keys, *_ = bundle
    payload = copy.deepcopy(doc["config"])
    payload["policies"][0]["rate_limit"]["per_officer_per_hour"] = "30"
    malformed = sign_payload(payload, {k: keys[k] for k in ("sti", "dpo_sejuve")})
    with pytest.raises(ConfigError, match="CONFIG_BAD_FORMAT"):
        verify_document(malformed, roots)


def test_cache_survives_restart_and_rejects_rollback_and_equivocation(bundle, tmp_path):
    doc, _, keys, source, anchors = bundle
    cache = tmp_path / "node.cache.yaml"
    store = ConfigStore(source, anchors, cache)
    payload = {**doc["config"], "version": 2}
    signed = sign_payload(payload, {k: keys[k] for k in ("sti", "dpo_sejuve")})
    store.install(yaml.safe_dump(signed).encode())
    restarted = ConfigStore(source, anchors, cache)
    assert restarted.snapshot()["version"] == 2
    with pytest.raises(ConfigError, match="CONFIG_ROLLBACK"):
        restarted.install(yaml.safe_dump(doc).encode())
    payload["expires_at"] += 1
    equivocation = sign_payload(payload, {k: keys[k] for k in ("sti", "dpo_sejuve")})
    with pytest.raises(ConfigError, match="CONFIG_EQUIVOCATION"):
        restarted.install(yaml.safe_dump(equivocation).encode())
    assert restarted.snapshot() == signed["config"]


def test_expired_cache_fails_closed_but_can_recover(bundle, tmp_path, monkeypatch):
    doc, _, keys, source, anchors = bundle
    store = ConfigStore(source, anchors, tmp_path / "node.cache.yaml")
    at = doc["config"]["expires_at"]
    monkeypatch.setattr("registry.trust.now", lambda: at)
    with pytest.raises(ConfigError, match="CONFIG_EXPIRED"):
        store.snapshot()
    payload = {**doc["config"], "version": 2, "issued_at": at, "expires_at": at + 3600}
    store.install(yaml.safe_dump(sign_payload(payload, {k: keys[k] for k in ("sti", "dpo_sejuve")})).encode())
    assert store.snapshot()["version"] == 2


def test_duplicate_yaml_keys_are_rejected():
    with pytest.raises(ConfigError, match="CONFIG_BAD_FORMAT"):
        parse_document(b"config: {}\nconfig: {}\nsignatures: []")


def test_registry_serves_exact_signed_bytes(bundle):
    _, _, _, source, _ = bundle
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=create_app(source)),
                                     base_url="http://registry") as client:
            resp = await client.get("/global_config.yaml")
            assert resp.content == source.read_bytes()
            assert resp.headers["cache-control"] == "no-store"
    asyncio.run(go())


def test_bad_one_signature_update_is_logged_and_valid_cache_kept(bundle, monkeypatch):
    from node.app import Node
    doc, _, _, _, _ = bundle
    node = Node("sejuve")
    emitted = []
    monkeypatch.setattr("common.events.emit", lambda **event: emitted.append(event))
    raw = yaml.safe_dump({**doc, "signatures": doc["signatures"][:1]}).encode()
    async def get(self, url):
        return httpx.Response(200, content=raw, request=httpx.Request("GET", url))
    monkeypatch.setattr(httpx.AsyncClient, "get", get)
    assert asyncio.run(node.refresh_registry()) is False
    assert node.audit.entries()[-1]["reason"] == "CONFIG_QUORUM"
    assert emitted[-1]["kind"] == "incident" and emitted[-1]["reason"] == "CONFIG_QUORUM"
    assert node.registry.snapshot() == doc["config"]


def test_registry_offline_uses_valid_cache_until_expiry(bundle, monkeypatch):
    from node.app import Node
    doc, _, _, _, _ = bundle
    node = Node("sejuve")
    async def get(self, url):
        raise httpx.ConnectError("offline")
    monkeypatch.setattr(httpx.AsyncClient, "get", get)
    assert asyncio.run(node.refresh_registry()) is False
    assert node.registry.snapshot()["version"] == 1
    monkeypatch.setattr("registry.trust.now", lambda: doc["config"]["expires_at"])
    with pytest.raises(ConfigError, match="CONFIG_EXPIRED"):
        node.registry.snapshot()


def test_expired_node_blocks_queries_and_refresh_recovers(bundle, monkeypatch, captcha_exempt):
    from node.app import Node, create_local_app
    doc, _, keys, _, _ = bundle
    node = Node("sejuve")
    app = create_local_app("sejuve", node)
    import pyotp
    secret = app.state.auth.create("admin", "synthetic-admin-password", "admin_nodo", [])
    at = doc["config"]["expires_at"]
    monkeypatch.setattr("registry.trust.now", lambda: at)
    replacement = {**doc["config"], "version": 2, "issued_at": at, "expires_at": at + 3600}
    raw = yaml.safe_dump(sign_payload(replacement, {k: keys[k] for k in ("sti", "dpo_sejuve")})).encode()
    async def get(self, url):
        return httpx.Response(200, content=raw, request=httpx.Request("GET", url))
    monkeypatch.setattr(httpx.AsyncClient, "get", get)
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://local",
                                     headers=captcha_exempt(app)) as client:
            blocked = await client.post("/api/verify", json={})
            assert blocked.status_code == 503
            assert blocked.json()["detail"] == "CONFIG_EXPIRED"
            login = await client.post("/api/auth/login", json={"username": "admin",
                                      "password": "synthetic-admin-password", "totp": pyotp.TOTP(secret).now()})
            auth_header = {"Authorization": "Bearer " + login.json()["access_token"]}
            refreshed = await client.post("/api/registry/refresh", headers=auth_header)
            assert refreshed.status_code == 200
            assert refreshed.json()["version"] == 2
    asyncio.run(go())
