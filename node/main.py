"""Run one node with both listeners: python -m node.main <node_id>

Peer API: mTLS, requires a client cert signed by the ARCO CA (issue #20, §2.Q1).
Local API: plain HTTP on 127.0.0.1 only, for the officer UI via the hub (C2).
"""
import asyncio
import contextlib
import ssl
import sys

import uvicorn

from common import config
from pki import paths, tls

from .app import Node, create_local_app, create_peer_app


class _Server(uvicorn.Server):
    @contextlib.contextmanager
    def capture_signals(self):  # two servers in one process: let Ctrl+C / terminate stop both
        yield


async def serve(node_id: str) -> None:
    ports = config.CONFIG["nodes"][node_id]
    node = Node(node_id)
    if tls.missing_material(node_id):
        sys.exit(f"Falta material PKI para {node_id}. Corre: python pki/make_ca.py")
    peer = _Server(uvicorn.Config(create_peer_app(node_id, node), host="127.0.0.1",
                                  port=ports["peer_port"], log_level="warning",
                                  ssl_certfile=str(paths.cert(node_id)),
                                  ssl_keyfile=str(paths.key(node_id)),
                                  ssl_ca_certs=str(paths.ca_cert()),
                                  ssl_cert_reqs=ssl.CERT_REQUIRED))
    local = _Server(uvicorn.Config(create_local_app(node_id, node), host="127.0.0.1",
                                   port=ports["local_port"], log_level="warning"))
    await asyncio.gather(peer.serve(), local.serve())


if __name__ == "__main__":
    if len(sys.argv) != 2 or sys.argv[1] not in config.NODE_IDS:
        sys.exit(f"usage: python -m node.main {{{'|'.join(config.NODE_IDS)}}}")
    try:
        asyncio.run(serve(sys.argv[1]))
    except KeyboardInterrupt:
        pass
