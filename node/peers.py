"""Node-to-node transport. Plain HTTP for now.

TODO(Diego Pasaye): mTLS client with ssl.SSLContext (BLUEPRINT §2.Q1). Tests replace `post`.
"""
import httpx

from common import config


async def post(node_id: str, path: str, payload: dict) -> dict:
    async with httpx.AsyncClient(timeout=5) as client:
        resp = await client.post(config.peer_url(node_id) + path, json=payload)
        resp.raise_for_status()
        return resp.json()
