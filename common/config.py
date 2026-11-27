"""Static configuration for the walking skeleton.

TODO(Alondra): replace policies.json with the 2-of-3 signed global_config served by the
registry (BLUEPRINT §2.Q3, C12).
"""
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = json.loads((ROOT / "config" / "nodes.json").read_text(encoding="utf-8"))
POLICIES = json.loads((ROOT / "config" / "policies.json").read_text(encoding="utf-8"))
NODE_IDS = tuple(CONFIG["nodes"])
HUB_URL = CONFIG["hub"]
DATA_DIR = Path(os.environ.get("ARCO_DATA_DIR", ROOT / "data"))


def peer_url(node_id: str) -> str:
    return f"http://127.0.0.1:{CONFIG['nodes'][node_id]['peer_port']}"


def local_url(node_id: str) -> str:
    return f"http://127.0.0.1:{CONFIG['nodes'][node_id]['local_port']}"


def node_dir(node_id: str) -> Path:
    path = DATA_DIR / node_id
    path.mkdir(parents=True, exist_ok=True)
    return path
