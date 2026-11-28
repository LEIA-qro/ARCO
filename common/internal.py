"""Shared secret between the nodes and the hub for `POST /internal/event` (issue #97, ARCO-LIVE-01).

The hub listens on 127.0.0.1, but anything that reaches it (a browser tab, a tunnel, a reverse
proxy) would otherwise be able to inject fake events into the live network view. The nodes and the
hub run on the same machine and share DATA_DIR, so a random key in data/hub/ is enough.

run_all.py calls `ensure()` before starting the processes; `secret()` also creates it if missing.
`python run_all.py --reset` deletes it with the rest of data/ and a new one is generated.
"""
import secrets

from common import config
from common.util import write_private

HEADER = "X-ARCO-Internal"
_cache: dict[str, str] = {}


def path():
    return config.node_dir("hub") / "internal.key"


def ensure() -> str:
    target = path()
    try:  # O_EXCL: only one process creates it, already 0600 (KEY-01, #113)
        write_private(target, secrets.token_urlsafe(32), exclusive=True)
    except FileExistsError:
        pass
    return target.read_text(encoding="utf-8").strip()


def secret() -> str:
    key = str(path())
    if key not in _cache:
        value = ensure()
        if not value:  # read while another process was still writing it: don't cache an empty key
            return value
        _cache[key] = value
    return _cache[key]
