"""Locations of the generated PKI material. Keys are never committed (CI blocks *.key).

Override the directory with ARCO_PKI_DIR (tests point it at tmp_path).
"""
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def pki_dir() -> Path:
    return Path(os.environ.get("ARCO_PKI_DIR", ROOT / "pki" / "out"))


def ca_cert() -> Path:
    return pki_dir() / "ca.crt"


def ca_key() -> Path:
    return pki_dir() / "ca.key"


def cert(node_id: str) -> Path:
    return pki_dir() / f"{node_id}.crt"


def key(node_id: str) -> Path:
    return pki_dir() / f"{node_id}.key"
