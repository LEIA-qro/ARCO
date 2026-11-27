"""Provision a NEW synthetic demo authority in an empty directory; never overwrite trust anchors."""
import argparse
import getpass
import json
from pathlib import Path

import yaml
from cryptography.hazmat.primitives import serialization

from common import keys as node_keys_mod

from .sign_config import demo_bundle
from .trust import parse_document


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--template", type=Path, default=Path("config/global_config.yaml"))
    parser.add_argument("--version", type=int, default=1)
    parser.add_argument("--ttl-hours", type=int, default=24)
    args = parser.parse_args()
    if args.out.exists() and any(args.out.iterdir()):
        parser.error("Choose a new empty directory; existing anchors are never overwritten")
    if args.version < 1 or not 1 <= args.ttl_hours <= 168:
        parser.error("version must be positive and TTL must be 1..168 hours")
    password = getpass.getpass("New demo key passphrase: ").encode()
    if len(password) < 12 or password != getpass.getpass("Repeat passphrase: ").encode():
        parser.error("Use matching passphrases of at least 12 bytes")
    template = parse_document(args.template.read_bytes())["config"]
    nodes = {name: {k: ports[k] for k in ("peer_port", "local_port")}
             for name, ports in template["nodes"].items()}
    doc, roots, signers, node_keys = demo_bundle(nodes, template["policies"], version=args.version,
                                               ttl=args.ttl_hours * 3600)
    args.out.mkdir(parents=True, exist_ok=True)
    for name, key in signers.items():
        target = args.out / f"{name}.key"
        target.write_bytes(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                            serialization.BestAvailableEncryption(password)))
        target.chmod(0o600)
    for node, keys in node_keys.items():
        node_keys_mod.save(args.out / node, keys)  # raw node keys, the layout of data/<node>/
    (args.out / "global_config.yaml").write_text(yaml.safe_dump(doc, sort_keys=False, allow_unicode=True), encoding="utf-8")
    (args.out / "trust_roots.json").write_text(json.dumps(roots, indent=2) + "\n", encoding="utf-8")
    (args.out / "bad_policy_1sig.yaml").write_text(yaml.safe_dump({**doc, "signatures": doc["signatures"][:1]},
                                                              sort_keys=False), encoding="utf-8")
    print(f"New synthetic authority written to {args.out}; install its public anchors locally on each demo node.")


if __name__ == "__main__":
    main()
