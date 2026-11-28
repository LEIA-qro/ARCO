"""Who is the client of a CAPTCHA request, and when to believe it (issue #91, H3).

The hub proxies the officer API to the node over 127.0.0.1, so the node sees every browser as
the hub. The hub tells the node the browser's address in `x-arco-client`; the node believes that
header only if the request also carries `x-arco-relay` with the key in data/hub-relay.key, which
only the hub sends. Anything else that reaches the node directly is counted by its own address.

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
import secrets
from pathlib import Path

from . import config

RELAY_HEADER = "x-arco-relay"
CLIENT_HEADER = "x-arco-client"
TRUSTED_PROXIES_ENV = "ARCO_TRUSTED_PROXIES"
_cache: dict[Path, str] = {}


def key_path() -> Path:
    return config.DATA_DIR / "hub-relay.key"


def relay_key() -> str:
    """The shared hub-node key: created once (0600, atomically) by whichever process asks first."""
    path = key_path()
    if path in _cache:
        return _cache[path]
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_name(f".{path.name}.{secrets.token_hex(8)}")
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as stream:
            stream.write(secrets.token_urlsafe(32))
        try:
            os.link(tmp, path)  # fails if another process won the race: then its key is the key
        except FileExistsError:
            pass
        finally:
            tmp.unlink(missing_ok=True)
    _cache[path] = path.read_text(encoding="utf-8").strip()
    return _cache[path]


def from_hub(presented: str | None) -> bool:
    return bool(presented) and hmac.compare_digest(presented.encode(), relay_key().encode())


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
