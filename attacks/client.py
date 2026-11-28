"""Endpoints of the running demo (live) or the in-process stand-in used by tests (issue #22).

The live target talks to the local node APIs on 127.0.0.1 (officer surface, plain HTTP as
per BLUEPRINT §2) and reads each node's /api/audit. Peer-to-peer sends always go through
node.peers.post so they carry the mTLS client certificate exactly like a node would.
"""
import asyncio
from typing import Protocol

import httpx

from common import config
from node import peers

TIMEOUT = 10


class Target(Protocol):
    def local_post(self, node_id: str, path: str, body: dict) -> httpx.Response: ...
    def audit(self, node_id: str) -> list[dict]: ...


class Live:
    """The demo started with python run_all.py; ports come from config/nodes.json."""

    def local_post(self, node_id: str, path: str, body: dict) -> httpx.Response:
        port = config.CONFIG["nodes"][node_id]["local_port"]
        return httpx.post(f"http://127.0.0.1:{port}{path}", json=body, timeout=TIMEOUT)

    def audit(self, node_id: str) -> list[dict]:
        port = config.CONFIG["nodes"][node_id]["local_port"]
        resp = httpx.get(f"http://127.0.0.1:{port}/api/audit", timeout=TIMEOUT)
        resp.raise_for_status()
        return resp.json()


class Asgi:
    """In-process stand-in for tests: the local app is served through ASGITransport."""

    def __init__(self, local_apps: dict[str, object]):
        self.local_apps = local_apps

    def local_post(self, node_id: str, path: str, body: dict) -> httpx.Response:
        async def go() -> httpx.Response:
            transport = httpx.ASGITransport(app=self.local_apps[node_id])
            async with httpx.AsyncClient(transport=transport, base_url="http://local") as client:
                return await client.post(path, json=body)

        return asyncio.run(go())

    def audit(self, node_id: str) -> list[dict]:
        async def go() -> httpx.Response:
            transport = httpx.ASGITransport(app=self.local_apps[node_id])
            async with httpx.AsyncClient(transport=transport, base_url="http://local") as client:
                return await client.get("/api/audit")

        return asyncio.run(go()).json()


def peer_post(node_id: str, path: str, payload: dict) -> dict:
    """One mTLS node-to-node POST as sejuve (node/peers.py picks the client certificate)."""
    return asyncio.run(peers.post(node_id, path, payload, client_id="sejuve"))


def demo_running() -> bool:
    """True if SEJUVE's local API answers on its configured port."""
    try:
        Live().audit("sejuve")
        return True
    except httpx.HTTPError:
        return False
