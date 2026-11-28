"""Attack runner: python -m attacks.run [--only id1,id2] [--probes N] [--out DIR].

Authorized public deployment: add --target https://host --authorization-confirmed.
The local demo must be running (python run_all.py); the runner checks SEJUVE's local API first.
The local APIs are behind TOTP sessions (#58): give it an existing bearer token (--token)
or login as a provisioned officer (--user NAME, password in ARCO_PENTEST_PASSWORD or
prompted; the TOTP code comes from data/<node>/<user>-enrollment.key).

Writes data/pentest_report.json + .html (evidence/export.py packs them, C28) and prints a
pass/fail line per attack. One failing attack never stops the rest.
"""
import argparse
import getpass
import os
import sys
import traceback
from pathlib import Path

from common import config

from . import (
    client,
    enumerate,
    replay,
    report,
    rogue_node,
    tamper_log,
    unauthorized_purpose,
)

ATTACKS = {
    unauthorized_purpose.ID: unauthorized_purpose,   # must: the pitch opener
    replay.ID: replay,                               # should: leaves deny traffic in RC
    tamper_log.ID: tamper_log,                       # must: tamper the log replay just filled
    rogue_node.ID: rogue_node,
    enumerate.ID: enumerate,  # last: the probes spend the demo officer quota
}


def main(argv: list[str] | None = None) -> int:
    args = parse(argv)
    if args.target:
        from . import public
        return public.run(args)
    selected = {attack_id: ATTACKS[attack_id] for attack_id in args.only or ATTACKS}
    if not client.demo_running():
        sys.exit("La demo no responde en el API local de SEJUVE. Corre `python run_all.py` "
                 "en otra terminal y vuelve a intentarlo.")
    token = session_token(args)
    rep = report.Report(out_dir=Path(args.out) if args.out else config.DATA_DIR)
    target = client.Live(token)
    for attack_id, module in selected.items():
        try:
            if attack_id == tamper_log.ID:
                module.run(rep, config.node_dir("registro_civil") / "audit.db")
            elif attack_id == enumerate.ID:
                module.run(rep, target, probes=args.probes)
            else:
                module.run(rep, target)
        except Exception as exc:  # one broken attack must not stop the rest
            rep.add(attack_id, module.NAME, expected="(ver módulo)",
                    observed=f"{type(exc).__name__}: {exc}", passed=False,
                    priority=ATTACKS[attack_id].PRIORITY)
            traceback.print_exc()
    paths = rep.save()
    ok = sum(entry["pass"] for entry in rep.entries)
    print(f"\n{ok}/{len(rep.entries)} ataques con el resultado esperado. Reporte: "
          f"{paths['json']} y {paths['html']}")
    return 0 if ok == len(rep.entries) else 1


def session_token(args) -> str:
    """Bearer token for the local APIs: reuse one, or TOTP-login as a provisioned officer."""
    if args.token:
        return args.token
    password = args.password or os.environ.get("ARCO_PENTEST_PASSWORD") or getpass.getpass(
        f"Contraseña de {args.user}: ")
    return client.login(args.user, password)


def parse(argv) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--only", help="ids separados por coma (default: todos, en orden)")
    parser.add_argument("--probes", type=int, default=31,
                        help="consultas de enumeración antes de rendirse (default 31)")
    parser.add_argument("--out", help="directorio del reporte (default: data/)")
    remote = parser.add_argument_group("despliegue público autorizado")
    remote.add_argument("--target", help="origen HTTPS exacto; activa solo los casos públicos acotados")
    remote.add_argument("--authorization-confirmed", action="store_true",
                        help="confirma autorización y alcance verificados antes de cualquier petición")
    auth = parser.add_argument_group("sesión de funcionario (los API locales piden TOTP, #58)")
    auth.add_argument("--token", help="bearer token de una sesión ya abierta (ej. la del UI)")
    auth.add_argument("--user", default="pentest", help="cuenta con inscripción TOTP en data/")
    auth.add_argument("--password", help="mejor por ARCO_PENTEST_PASSWORD o el prompt")
    args = parser.parse_args(argv)
    if args.only:
        if not args.target:
            unknown = set(args.only.split(",")) - set(ATTACKS)
            if unknown:
                parser.error(f"ataques desconocidos: {', '.join(sorted(unknown))}")
        args.only = args.only.split(",")
    return args


if __name__ == "__main__":
    raise SystemExit(main())
