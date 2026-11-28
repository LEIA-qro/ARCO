"""Cuentas de prueba para el arnés de punta a punta (tests/e2e/captcha/run.mjs).

Corre contra el checkout que se prueba y con ARCO_DATA_DIR apuntando al directorio temporal del
arnés: nunca toca data/ del repo. Las contraseñas y semillas TOTP se generan aquí, al vuelo, y solo
salen por stdout hacia el proceso que lo llamó. No se escriben en disco ni en la bitácora.

    python cuentas.py --root <checkout> crear usuario1 usuario2 ...   -> {"usuario1": {"password", "secret"}}
    python cuentas.py --root <checkout> fallos usuario                -> número de fallos de contraseña
"""
import argparse
import json
import os
import secrets
import sqlite3
import sys
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", required=True)
    parser.add_argument("accion", choices=("crear", "fallos"))
    parser.add_argument("usuarios", nargs="+")
    args = parser.parse_args()
    if "ARCO_DATA_DIR" not in os.environ:
        sys.exit("ARCO_DATA_DIR es obligatorio: el arnés nunca usa data/ del repo")
    root = Path(args.root).resolve()
    sys.path.insert(0, str(root))
    os.chdir(root)
    from common import config  # noqa: E402  (del checkout que se prueba)

    if args.accion == "crear":
        from node.auth import Auth  # noqa: E402

        auth = Auth("sejuve")
        out = {}
        for name in args.usuarios:
            password = secrets.token_urlsafe(18)
            secret = auth.create(name, password, "operador_tramite", ["SEJUVE-JUVENTUDES-2026"])
            out[name] = {"password": password, "secret": secret}
        print(json.dumps(out))
        return
    db = sqlite3.connect(f"file:{config.node_dir('sejuve') / 'auth.db'}?mode=ro", uri=True)
    try:
        row = db.execute("SELECT failures FROM attempts WHERE name=?", (args.usuarios[0],)).fetchone()
    finally:
        db.close()
    print(row[0] if row else 0)


if __name__ == "__main__":
    main()
