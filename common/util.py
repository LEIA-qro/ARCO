import base64
import json
import time
import uuid


def canon(obj) -> bytes:
    """Canonical JSON bytes: sorted keys, no spaces. Used for hashing and signing."""
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode()


def b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def ub64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def now() -> int:
    return int(time.time())


def new_id() -> str:
    """Random identifier. Never sequential (C29)."""
    return uuid.uuid4().hex
