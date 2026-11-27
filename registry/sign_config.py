"""Offline signing tool. Private keys stay in ignored *.key files, encrypted with a passphrase."""
import argparse
import copy
import getpass
import json
from pathlib import Path

import yaml
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey

from common.util import b64, canon, now
from .trust import DOMAIN, parse_document


def sign_payload(payload: dict, keys: dict[str, Ed25519PrivateKey]) -> dict:
    payload = copy.deepcopy(payload)
    return {"config": payload, "signatures": [
        {"signer": signer, "alg": "Ed25519", "signature": b64(key.sign(DOMAIN + canon(payload)))}
        for signer, key in keys.items()]}


def public(key) -> str:
    return b64(key.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw))


def demo_bundle(nodes: dict, policies: list[dict], *, version: int = 1, ttl: int = 86400):
    """Generate a synthetic demo authority. Never use this to rotate production anchors."""
    signers = {name: Ed25519PrivateKey.generate() for name in
               ("sti", "dpo_sejuve", "dpo_registro_civil", "dpo_cea")}
    roots = {"signers": {name: public(key) for name, key in signers.items()}, "quorums": [
        ["sti", "dpo_sejuve", "dpo_registro_civil"], ["sti", "dpo_sejuve", "dpo_cea"]]}
    node_keys = {name: {"ed25519": Ed25519PrivateKey.generate(), "x25519": X25519PrivateKey.generate()}
                 for name in nodes}
    payload = {"version": version, "issued_at": now(), "expires_at": now() + ttl,
               "nodes": {name: {**ports, "ed25519_vk": public(node_keys[name]["ed25519"]),
                                "x_pub": public(node_keys[name]["x25519"]), "kem_ek": None}
                         for name, ports in nodes.items()},
               "policies": policies}
    return sign_payload(payload, {k: signers[k] for k in ("sti", "dpo_sejuve")}), roots, signers, node_keys


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("payload", type=Path, help="YAML with a config mapping (unsigned or signed)")
    parser.add_argument("output", type=Path)
    parser.add_argument("--signer", action="append", required=True, metavar="NAME=PRIVATE.key")
    args = parser.parse_args()
    payload = parse_document(args.payload.read_bytes())["config"]
    keys = {}
    for spec in args.signer:
        name, path = spec.split("=", 1)
        password = getpass.getpass(f"Passphrase for {name}: ").encode()
        key = serialization.load_pem_private_key(Path(path).read_bytes(), password=password)
        if not isinstance(key, Ed25519PrivateKey):
            parser.error("All signers must use Ed25519")
        keys[name] = key
    args.output.write_text(yaml.safe_dump(sign_payload(payload, keys), sort_keys=False), encoding="utf-8")
    print(json.dumps({"output": str(args.output), "version": payload["version"], "signers": list(keys)}))


if __name__ == "__main__":
    main()
