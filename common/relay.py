"""Who is the client of a CAPTCHA request, and when to believe it (issue #91, H3).

The hub proxies the officer API to the node over 127.0.0.1, so the node sees every browser as
the hub. The hub tells the node the browser's address in `x-arco-client`; the node believes that
header only if the request also carries `X-ARCO-Internal` with the hub-node secret of
common/internal.py (data/hub/internal.key, the same one the nodes use to publish events to the
hub). Anything else that reaches the node directly is counted by its own address.

The hub itself reads the TCP peer, never a forwarded header, unless that peer is a proxy named
in ARCO_TRUSTED_PROXIES (comma-separated IPs). Then, and only then, it takes the last entry of
X-Forwarded-For: the address that proxy saw. run_all.py starts the hub with uvicorn's
--no-proxy-headers so uvicorn doesn't rewrite the peer from X-Forwarded-For on its own.

Production (Caddy on the same host, see BLUEPRINT C32): Caddy sets X-Forwarded-For to the
remote address it saw (its default, ignoring what the client sent when it has no
trusted_proxies), and the container runs with ARCO_TRUSTED_PROXIES=127.0.0.1.
"""
import hmac
import ipaddress
import os

from . import internal

RELAY_HEADER = internal.HEADER.lower()
CLIENT_HEADER = "x-arco-client"
TRUSTED_PROXIES_ENV = "ARCO_TRUSTED_PROXIES"


def from_hub(presented: str | None) -> bool:
    expected = internal.secret()
    return bool(presented and expected) and hmac.compare_digest(presented.encode(), expected.encode())


def trusted_proxies() -> set[str]:
    return {p.strip() for p in os.environ.get(TRUSTED_PROXIES_ENV, "").split(",") if p.strip()}


def client_address(peer: str | None, forwarded_for: str | None) -> str:
    """The browser's address as the hub should count it."""
    peer = peer or ""
    if forwarded_for and peer in trusted_proxies():
        last = forwarded_for.split(",")[-1].strip()
        try:
            return str(ipaddress.ip_address(last))
        except ValueError:
            return peer
    return peer
