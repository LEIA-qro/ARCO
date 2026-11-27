"""Local listener settings and verified federation configuration (C12)."""
import json
import os
from contextvars import ContextVar
from pathlib import Path

from registry.trust import ConfigStore, parse_document, verify_document

ROOT = Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / "config" / "nodes.json").read_text(encoding="utf-8"))
NODE_IDS = tuple(CONFIG["nodes"])
HUB_URL = CONFIG["hub"]
DATA_DIR = Path(os.environ.get("ARCO_DATA_DIR", ROOT / "data"))
GLOBAL_CONFIG = Path(os.environ.get("ARCO_GLOBAL_CONFIG", ROOT / "config/global_config.yaml"))
TRUST_ROOTS = Path(os.environ.get("ARCO_TRUST_ROOTS", ROOT / "config/trust_roots.json"))
REGISTRY_URL = CONFIG["registry"]
active_registry: ContextVar[ConfigStore | None] = ContextVar("arco_registry", default=None)


def snapshot() -> dict:
    store = active_registry.get()
    if store is not None:
        return store.snapshot()
    roots = json.loads(TRUST_ROOTS.read_text(encoding="utf-8"))
    return verify_document(parse_document(GLOBAL_CONFIG.read_bytes()), roots)


def policies() -> list[dict]:
    return snapshot()["policies"]


def peer_url(node_id: str) -> str:
    return f"https://127.0.0.1:{snapshot()['nodes'][node_id]['peer_port']}"


def local_url(node_id: str) -> str:
    return f"http://127.0.0.1:{CONFIG['nodes'][node_id]['local_port']}"


def node_dir(node_id: str) -> Path:
    path = DATA_DIR / node_id
    path.mkdir(parents=True, exist_ok=True)
    return path
