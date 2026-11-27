"""Node keys for this machine's demo, plus a local registry signed for them.

    python -m data.keys            # only creates what is missing (run_all.py calls this)
    python -m data.keys --force    # new node keys and a new local authority

Writes data/<node>/{ed25519,x25519,mlkem768}.key (gitignored) and data/authority/ with
global_config.yaml, trust_roots.json and bad_policy_1sig.yaml. Ports and policies are copied from
config/global_config.yaml; the public keys are the new ones, signed 2-of-3 with registry.sign_config.
The node private keys never leave this machine and never go to Git, which is why every demo laptop
provisions its own authority instead of sharing one. Signer private keys are discarded: to renew,
run with --force. registry.demo is the variant that keeps them, encrypted.
"""
import argparse
import json
import shutil
import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import config, keys  # noqa: E402
from registry.sign_config import demo_bundle  # noqa: E402
from registry.trust import parse_document  # noqa: E402

TEMPLATE = config.ROOT / "config" / "global_config.yaml"
TTL = 7 * 24 * 3600  # the demo is tomorrow; a longer validity would only widen the window


def provisioned(data_dir: Path) -> bool:
    authority = data_dir / "authority"
    return (all(keys.exist(data_dir / node) for node in config.NODE_IDS)
            and (authority / "global_config.yaml").exists() and (authority / "trust_roots.json").exists())


def provision(data_dir: Path, template: Path = TEMPLATE, ttl: int = TTL) -> dict:
    """New node keys and a new local authority in data_dir. Returns the signed document."""
    payload = parse_document(template.read_bytes())["config"]
    nodes = {name: {k: ports[k] for k in ("peer_port", "local_port")}
             for name, ports in payload["nodes"].items()}
    doc, roots, _signers, node_keys = demo_bundle(nodes, payload["policies"], ttl=ttl)
    for node, node_key in node_keys.items():
        keys.save(data_dir / node, node_key)
        # A cache signed by the previous authority would no longer verify against the new anchors.
        (data_dir / node / "global_config.cache.yaml").unlink(missing_ok=True)
    authority = data_dir / "authority"
    shutil.rmtree(authority, ignore_errors=True)
    authority.mkdir(parents=True)
    (authority / "global_config.yaml").write_text(yaml.safe_dump(doc, sort_keys=False, allow_unicode=True),
                                                  encoding="utf-8")
    (authority / "trust_roots.json").write_text(json.dumps(roots, indent=2) + "\n", encoding="utf-8")
    (authority / "bad_policy_1sig.yaml").write_text(
        yaml.safe_dump({**doc, "signatures": doc["signatures"][:1]}, sort_keys=False), encoding="utf-8")
    return doc


def ensure(data_dir: Path | None = None) -> bool:
    """Provision only if something is missing. Returns True if it created new keys."""
    data_dir = data_dir or config.DATA_DIR
    if provisioned(data_dir):
        return False
    provision(data_dir)
    return True


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--force", action="store_true", help="replace existing node keys and authority")
    args = parser.parse_args()
    if args.force:
        provision(config.DATA_DIR)
    elif not ensure():
        print("Las llaves de nodo y el registro local ya existen. Usa --force para generar nuevos.")
        return
    print(f"Llaves de nodo en {config.DATA_DIR}/<nodo>/ y registro firmado en {config.DATA_DIR / 'authority'}")


if __name__ == "__main__":
    main()
