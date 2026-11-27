"""Fresh signed configuration for flow tests, independent of the shipped demo's expiry."""
import json

import pytest
import yaml

from common import config
from registry.sign_config import demo_bundle
from registry.trust import parse_document


@pytest.fixture
def signed_registry(tmp_path, monkeypatch):
    template = parse_document(config.GLOBAL_CONFIG.read_bytes())["config"]
    nodes = {name: {k: ports[k] for k in ("peer_port", "local_port")}
             for name, ports in template["nodes"].items()}
    doc, roots, _, _ = demo_bundle(nodes, template["policies"])
    source, anchors = tmp_path / "global.yaml", tmp_path / "roots.json"
    source.write_text(yaml.safe_dump(doc))
    anchors.write_text(json.dumps(roots))
    monkeypatch.setattr(config, "GLOBAL_CONFIG", source)
    monkeypatch.setattr(config, "TRUST_ROOTS", anchors)
    return doc
