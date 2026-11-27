"""Run one node with both listeners: python -m node.main <node_id>"""
import asyncio
import contextlib
import sys

import uvicorn

from common import config

from .app import Node, create_local_app, create_peer_app


class _Server(uvicorn.Server):
    @contextlib.contextmanager
    def capture_signals(self):  # two servers in one process: let Ctrl+C / terminate stop both
        yield


async def serve(node_id: str) -> None:
    ports = config.CONFIG["nodes"][node_id]
    node = Node(node_id)
    # TODO(Diego Pasaye): mTLS on the peer listener: ssl_keyfile, ssl_certfile, ssl_ca_certs,
    # ssl_cert_reqs=ssl.CERT_REQUIRED (BLUEPRINT §2.Q1).
    peer = _Server(uvicorn.Config(create_peer_app(node_id, node), host="127.0.0.1",
                                  port=ports["peer_port"], log_level="warning"))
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
