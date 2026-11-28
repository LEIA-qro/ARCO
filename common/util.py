import base64
import json
import os
import time
import uuid
from pathlib import Path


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


def private_dir(path) -> Path:
    """mkdir -p, the last level 0700 (KEY-01, #113). Parents keep the default mode."""
    path = Path(path)
    path.mkdir(mode=0o700, parents=True, exist_ok=True)
    if os.name == "posix":
        os.chmod(path, 0o700)  # mkdir ignores mode when the directory already existed
    return path


def write_private(path, data: bytes | str, *, exclusive: bool = False) -> Path:
    """Write a secret so it is 0600 from the moment it exists (KEY-01, CWE-732, #113).

    The mode goes into os.open, so there is no window where the file is readable by others, and
    fchmod fixes the umask and files that existed before with a wider mode. exclusive=True fails
    with FileExistsError if the file is already there (only one process creates it).
    On Windows the mode does nothing: the protection there is the user profile's ACL (BLUEPRINT §1).
    """
    path = Path(path)
    if isinstance(data, str):
        data = data.encode("utf-8")
    flags = os.O_WRONLY | os.O_CREAT | (os.O_EXCL if exclusive else os.O_TRUNC) | getattr(os, "O_BINARY", 0)
    fd = os.open(path, flags, 0o600)
    try:
        if hasattr(os, "fchmod"):
            os.fchmod(fd, 0o600)
        view = memoryview(data)
        while view:
            view = view[os.write(fd, view):]
    finally:
        os.close(fd)
    return path
