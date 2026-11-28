"""Keyed pseudonyms for logs (BLUEPRINT §1 row 3). Different key per node."""
import hashlib
import hmac
import os

from . import config
from .util import write_private


def node_key(node_id: str) -> bytes:
    path = config.node_dir(node_id) / "hmac.key"  # *.key is gitignored
    if not path.exists():
        write_private(path, os.urandom(32))
    return path.read_bytes()


def pseudonym(key: bytes, value: str) -> str:
    return "ps:" + hmac.new(key, value.encode(), hashlib.sha256).hexdigest()[:32]
