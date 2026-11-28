"""Node keys. Private parts live in data/<node>/*.key (gitignored, raw bytes, like hmac.key and
pki/out/). Public parts are only ever read from the signed registry, never from a peer or a file.

Demo-grade: the files are not encrypted. Production would keep them in an HSM or the OS keystore.
"""
from dataclasses import dataclass
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from . import config, crypto
from .util import b64, private_dir, ub64, write_private

FILES = {"ed25519": "ed25519.key", "x25519": "x25519.key", "mlkem768": "mlkem768.key"}
LENGTHS = {"ed25519": 32, "x25519": 32, "mlkem768": crypto.DK_LEN}


class MissingKeys(RuntimeError):
    pass


@dataclass(frozen=True, repr=False)
class NodeKeys:
    ed25519: bytes   # Ed25519 signing seed
    x25519: bytes    # X25519 private scalar
    mlkem768: bytes  # ML-KEM-768 decapsulation key

    def public(self) -> dict:
        """The three fields this node publishes in the registry (registry/trust.py NodeConfig)."""
        vk = Ed25519PrivateKey.from_private_bytes(self.ed25519).public_key().public_bytes_raw()
        return {"ed25519_vk": b64(vk), "x_pub": b64(crypto.x25519_public(self.x25519)),
                "kem_ek": b64(crypto.kem_public(self.mlkem768))}


def generate() -> NodeKeys:
    _, dk = crypto.kem_keygen()
    return NodeKeys(ed25519=Ed25519PrivateKey.generate().private_bytes_raw(),
                    x25519=crypto.x25519_keygen()[0], mlkem768=dk)


def save(directory: Path, keys: NodeKeys) -> None:
    private_dir(directory)
    for field, name in FILES.items():
        write_private(directory / name, getattr(keys, field))


def exist(directory: Path) -> bool:
    return all((directory / name).exists() for name in FILES.values())


def load(node_id: str) -> NodeKeys:
    directory = config.node_dir(node_id)
    if not exist(directory):
        raise MissingKeys(f"Faltan las llaves de {node_id} en {directory}. Corre: python -m data.keys")
    values = {field: (directory / name).read_bytes() for field, name in FILES.items()}
    for field, value in values.items():
        if len(value) != LENGTHS[field]:
            raise MissingKeys(f"{directory / FILES[field]} está dañado. Corre: python -m data.keys --force")
    return NodeKeys(**values)


def peer(node_id: str) -> dict[str, bytes]:
    """A node's public keys from the verified registry snapshot. Raises KeyError for unknown nodes."""
    entry = config.snapshot()["nodes"][node_id]
    if not entry.get("kem_ek"):
        raise crypto.EnvelopeError(f"{node_id} has no ML-KEM key in the signed registry")
    return {"ed25519_vk": ub64(entry["ed25519_vk"]), "x_pub": ub64(entry["x_pub"]),
            "kem_ek": ub64(entry["kem_ek"])}
