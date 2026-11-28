"""Test accounts, one per role, on every node (random password and TOTP), for the demo and the pentest.

    python -m data.cuentas          # or: python run_all.py --reset --cuentas

Writes data/<node>/credenciales-demo.json in the format the pentest asked for:

    {"operador_tramite": {"username": "...", "password": "...", "totp_secret": "..."}, ...}

plus data/<node>/<user>-enrollment.key, which attacks/ reads to compute the TOTP code. There is a
fifth account, "pentest" (operador_tramite), so the attacks don't use up the demo operator's quota.

Nothing here is a default credential: every install gets its own random passwords and secrets, they
live only under data/ (ignored by git) and `run_all.py --reset` deletes them. Production uses the
state's identity provider instead (BLUEPRINT, C5).
"""
import json
import secrets
import sqlite3
import sys
from pathlib import Path

import pyotp

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import config  # noqa: E402
from node.auth import Auth  # noqa: E402

PURPOSE = "SEJUVE-JUVENTUDES-2026"
ACCOUNTS = {  # key in the JSON -> (username, role, purposes)
    "operador_tramite": ("operador", "operador_tramite", [PURPOSE]),
    "supervisor_area": ("supervisor", "supervisor_area", []),
    "dpo": ("dpo", "dpo", []),
    "admin_nodo": ("admin", "admin_nodo", []),
    "pentest": ("pentest", "operador_tramite", [PURPOSE]),
}
FILENAME = "credenciales-demo.json"


def existing_users(auth: Auth) -> set[str]:
    with auth.db() as db:
        return {name for (name,) in db.execute("SELECT name FROM users")}


def provision(node_id: str) -> tuple[Path, list[str]]:
    """Create the accounts that don't exist yet on one node. Returns the file and what was skipped."""
    auth = Auth(node_id)
    target = config.node_dir(node_id) / FILENAME
    saved = json.loads(target.read_text(encoding="utf-8")) if target.exists() else {}
    present, skipped = existing_users(auth), []
    for key, (username, role, purposes) in ACCOUNTS.items():
        if username in present:
            if key not in saved:  # created by hand: its password isn't ours to know
                skipped.append(username)
            continue
        password = secrets.token_urlsafe(18)  # 24 characters
        try:
            secret = auth.create(username, password, role, purposes)
        except sqlite3.IntegrityError:
            skipped.append(username)
            continue
        saved[key] = {"username": username, "password": password, "totp_secret": secret}
        enrollment = config.node_dir(node_id) / f"{username}-enrollment.key"
        enrollment.write_text(pyotp.TOTP(secret).provisioning_uri(username, issuer_name=f"ARCO {node_id}"),
                              encoding="utf-8")
        enrollment.chmod(0o600)
    target.write_text(json.dumps(saved, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    target.chmod(0o600)
    return target, skipped


def main() -> None:
    for node_id in config.NODE_IDS:
        target, skipped = provision(node_id)
        note = f" (ya existían sin contraseña guardada: {', '.join(skipped)})" if skipped else ""
        print(f"Cuentas de {node_id}: {target}{note}")
    print("Son de prueba: no las subas a Git ni las pegues en el chat. El hub (8787) usa las de sejuve.")


if __name__ == "__main__":
    main()
