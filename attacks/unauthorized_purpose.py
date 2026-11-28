"""Attack 1 (must, the pitch opener): a tampered client asks Finanzas about refrendo vehicular debt.

SEJUVE's local API has /api/demo/unauthorized, the endpoint an insider-modified client
would use: it skips the local policy check on purpose and queries Finanzas directly with a
purpose no policy authorizes. Expected: the custodian denies with POLICY_NO_PURPOSE and
both sides (SEJUVE out, Finanzas in) record the denial. Run: python -m attacks.run.
"""
from common.schemas import VerifyRequest
from data.seed import DEMO_ACTAS  # synthetic: every CURP starts with "XX"

from . import client
from .report import Report

ID = "unauthorized_purpose"
NAME = "Propósito no autorizado: refrendo vehicular vía Finanzas sin política"
PRIORITY = "must"
EXPECTED = ("El custodio responde deny POLICY_NO_PURPOSE y ambas partes lo dejan "
            "constancia en su bitácora (Finanzas además dispara la alerta).")


def run(report: Report, target: client.Target, *, log=print) -> None:
    # The body carries only synthetic data; the report never quotes it: log fields are
    # whitelisted (report.public_log_entry) and the detail only carries the tx_id.
    body = VerifyRequest(folio=client.fresh_folio(), curp=DEMO_ACTAS[0][0]).model_dump(
        exclude_none=True)
    resp = target.local_post("sejuve", "/api/demo/unauthorized", body)
    if resp.status_code == 401:  # #58: the local APIs need a TOTP session
        report.add(ID, NAME, expected=EXPECTED, priority=PRIORITY, passed=False,
                   observed="HTTP 401 AUTH_REQUIRED: el runner no trae sesión de funcionario "
                            "(--token o --user/--password).")
        log(f"[FALLO] {ID}: sin sesión")
        return
    answer = resp.json()
    tx = answer.get("tx_id")
    if resp.status_code == 429:  # the demo officer quota (30/h) was drained by earlier runs
        report.add(ID, NAME, expected=EXPECTED, priority=PRIORITY, passed=False,
                   observed=f"HTTP 429 RATE_LIMIT (Retry-After: "
                            f"{resp.headers.get('retry-after')} s): la cuota del funcionario "
                            "de demo ya está agotada; reinicia la demo (python run_all.py) "
                            "y vuelve a correr los ataques.")
        log(f"[FALLO] {ID}: cuota agotada")
        return
    sej = _with_tx(target.audit("sejuve"), tx)
    fin = _with_tx(target.audit("finanzas"), tx)
    passed = (resp.status_code == 200 and answer.get("status") == "deny"
              and answer.get("code") == "POLICY_NO_PURPOSE"
              and any(e.get("decision") == "deny" for e in sej)
              and any(e.get("decision") == "deny" and e.get("alert") for e in fin))
    observed = (f"HTTP {resp.status_code}: status={answer.get('status')} "
                f"code={answer.get('code')}; SEJUVE registró {len(sej)} entrada(s) y "
                f"Finanzas {len(fin)} en la bitácora con ese tx_id.")
    report.add(ID, NAME, expected=EXPECTED, observed=observed, passed=passed,
               priority=PRIORITY, log_entries=sej + fin, detail={"tx_id": str(tx)})
    log(f"[{'ok' if passed else 'FALLO'}] {ID}: {observed}")


def _with_tx(entries: list[dict], tx: object) -> list[dict]:
    return [e for e in entries if tx and e.get("tx_id") == tx]
