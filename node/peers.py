"""Node-to-node transport over mTLS (issue #20, BLUEPRINT §2.Q1). Tests replace `post`."""
import ssl

import httpx

from common import config
from pki import tls

_contexts: dict[str, ssl.SSLContext] = {}


def _context(client_id: str) -> ssl.SSLContext:
    if client_id not in _contexts:  # per process: load our own chain once
        _contexts[client_id] = tls.client_context(client_id)
    return _contexts[client_id]


async def post(node_id: str, path: str, payload: dict, *, client_id: str = "sejuve") -> dict:
    async with httpx.AsyncClient(timeout=5, verify=_context(client_id)) as client:
        resp = await client.post(config.peer_url(node_id) + path, json=payload)
        resp.raise_for_status()
        return resp.json()
