"""Authenticated attack matrix for a loopback ARCO demo with synthetic accounts.

Run after ``python run_all.py --reset --cuentas``:
``python -m attacks.auth_matrix``. Credentials come from data/sejuve/credenciales-demo.json;
no username, password, TOTP, bearer token or CURP is added to the report.
"""
from __future__ import annotations

import argparse
import ipaddress
import json
import os
import random
import stat
import time
from collections import Counter
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

import httpx
import pyotp

import verify
from common import config
from common.util import new_id
from data.cuentas import FILENAME
from data.seed import DEMO_ACTAS, DEMO_CUENTAS, fake_curp

from . import report as report_module
from .client import automation_headers
from .public import Outcome, source_revision

ROLES = ("operador_tramite", "supervisor_area", "dpo", "admin_nodo")
ACCOUNTS = (*ROLES, "pentest")
MAX_VERIFY_REQUESTS = 40


class LoopbackTarget:
    """HTTP client restricted to loopback and to the hub's officer proxy."""

    def __init__(self, base_url: str = "http://127.0.0.1:8787", *,
                 transport: httpx.BaseTransport | None = None):
        parsed = urlsplit(base_url)
        host = parsed.hostname or ""
        loopback = host == "localhost"
        try:
            loopback |= ipaddress.ip_address(host).is_loopback
        except ValueError:
            pass
        if parsed.scheme not in ("http", "https") or not loopback or parsed.path not in ("", "/"):
            raise ValueError("La matriz autenticada solo admite un origen loopback")
        if parsed.username or parsed.password or parsed.query or parsed.fragment:
            raise ValueError("El origen no debe incluir credenciales, query ni fragmento")
        self.base_url = base_url.rstrip("/")
        self.counts: Counter[str] = Counter()
        self.clock = time.time
        self.client = httpx.Client(base_url=self.base_url, transport=transport, timeout=10,
                                   follow_redirects=False)

    def request(self, method: str, path: str, *, kind: str | None = None, **kwargs) -> httpx.Response:
        if not path.startswith("/api/officer/"):
            raise ValueError("La matriz solo usa /api/officer/")
        if kind == "verify":
            self.counts[kind] += 1
            if self.counts[kind] > MAX_VERIFY_REQUESTS:
                raise RuntimeError("Límite interno de verificaciones alcanzado")
        return self.client.request(method, path, **kwargs)

    def close(self) -> None:
        self.client.close()


@dataclass
class Matrix:
    target: LoopbackTarget
    credentials: dict[str, dict]

    def __post_init__(self):
        self.sessions: dict[str, dict] = {}
        self.observations: dict = {}

    def login(self, account: str) -> dict:
        if account in self.sessions:
            return self.sessions[account]
        credential = self.credentials[account]
        now = int(self.target.clock())
        step = now // 30
        code = pyotp.TOTP(credential["totp_secret"]).at(now)
        # The login asks for a CAPTCHA (#91); a demo started with ARCO_CAPTCHA_AUTOMATION=1 leaves a
        # local exemption key, the same one attacks/client.py sends.
        response = self.target.request("POST", "/api/officer/auth/login", json={
            "username": credential["username"], "password": credential["password"], "totp": code},
            headers=automation_headers("sejuve"))
        if response.status_code != 200:
            raise RuntimeError(f"login_{account}_http_{response.status_code}")
        body = response.json()
        expected_role = "operador_tramite" if account == "pentest" else account
        if body.get("role") != expected_role or not body.get("access_token"):
            raise RuntimeError(f"login_{account}_actor_mismatch")
        session = {"token": body["access_token"], "totp": code, "step": step}
        self.sessions[account] = session
        return session

    @staticmethod
    def headers(session: dict) -> dict:
        return {"authorization": "Bearer " + session["token"]}


def load_credentials(path: Path) -> dict[str, dict]:
    mode = stat.S_IMODE(path.stat().st_mode)
    if path.is_symlink() or not path.is_file() or (os.name == "posix" and mode & 0o077):
        raise SystemExit("Las credenciales deben ser un archivo regular, no symlink, con modo 600 en POSIX")
    saved = json.loads(path.read_text(encoding="utf-8"))
    if set(saved) != set(ACCOUNTS):
        raise SystemExit("El JSON debe contener los cuatro roles y la cuenta pentest")
    for account in ACCOUNTS:
        if set(saved[account]) != {"username", "password", "totp_secret"}:
            raise SystemExit(f"Credenciales incompletas para {account}")
        pyotp.TOTP(saved[account]["totp_secret"]).now()
    return saved


def folio() -> str:
    return "SEJ-2026-" + new_id()[:12]


def body(curp: str | None = None, *, folio_id: str | None = None, cuenta: str | None = None) -> dict:
    result = {"folio": folio_id or folio(), "curp": curp or DEMO_ACTAS[0][0]}
    if cuenta:
        result["cuenta_cea"] = cuenta
    return result


def session_authentication(matrix: Matrix) -> Outcome:
    logins = {}
    for account in ACCOUNTS:
        try:
            matrix.login(account)
            logins[account] = 200
        except RuntimeError as exc:
            logins[account] = str(exc)
            return Outcome("inconclusive", "No todas las cuentas sintéticas pudieron iniciar sesión.",
                           {"logins": logins})
    session = matrix.sessions["pentest"]
    credential = matrix.credentials["pentest"]
    replay = matrix.target.request("POST", "/api/officer/auth/login", json={
        "username": credential["username"], "password": credential["password"], "totp": session["totp"]})
    same_step = int(matrix.target.clock() // 30) == session["step"]
    matrix.observations.update(replay_status=replay.status_code, replay_same_step=same_step)
    detail = {"logins": logins, "totp_replay_status": replay.status_code, "same_step": same_step}
    if replay.status_code == 200:
        return Outcome("vulnerable", "El mismo TOTP creó dos sesiones en la misma ventana.", detail)
    if replay.status_code != 401 or not same_step:
        return Outcome("inconclusive", "El replay TOTP no obtuvo un 401 comprobable en la misma ventana.", detail)
    return Outcome("protected", "Las cinco cuentas autenticaron y el TOTP repetido fue rechazado.", detail)


def role_matrix(matrix: Matrix) -> Outcome:
    audit_status, refresh_status = {}, {}
    for role in ROLES:
        session = matrix.login(role)
        audit_status[role] = matrix.target.request(
            "GET", "/api/officer/audit", headers=matrix.headers(session)).status_code
        refresh_status[role] = matrix.target.request(
            "POST", "/api/officer/registry/refresh", headers=matrix.headers(session)).status_code
    failures = []
    for role in ROLES:
        expected_audit = 200 if role in ("supervisor_area", "dpo") else 403
        if audit_status[role] != expected_audit:
            failures.append(f"audit:{role}={audit_status[role]}")
        expected_refresh = (200, 503) if role == "admin_nodo" else (403,)
        if refresh_status[role] not in expected_refresh:
            failures.append(f"refresh:{role}={refresh_status[role]}")
    detail = {"audit_status": audit_status, "refresh_status": refresh_status}
    if failures:
        return Outcome("vulnerable", "La matriz de roles se desvió: " + ", ".join(failures), detail)
    return Outcome("protected", "Solo supervisor/DPO leen bitácora y solo admin refresca el registro.", detail)


def folio_binding(matrix: Matrix) -> Outcome:
    session = matrix.login("pentest")
    folio_id = folio()
    requests = (
        body(folio_id=folio_id),
        body(DEMO_ACTAS[1][0], folio_id=folio_id),
        body(folio_id=folio_id, cuenta=DEMO_CUENTAS[0][0]),
        body(folio_id=folio_id, cuenta=DEMO_CUENTAS[1][0]),
    )
    responses = []
    for payload in requests:
        response = matrix.target.request("POST", "/api/officer/verify", json=payload,
                                         headers=matrix.headers(session), kind="verify")
        try:
            detail = response.json().get("detail")
        except (json.JSONDecodeError, AttributeError):
            detail = None
        responses.append({"http_status": response.status_code, "detail": detail})
        if response.status_code == 429:
            break
    expected = [(200, None), (403, "FOLIO_SUBJECT_MISMATCH"), (200, None), (403, "FOLIO_SUBJECT_MISMATCH")]
    observed = [(item["http_status"], item["detail"]) for item in responses]
    if observed == expected:
        return Outcome("protected", "El folio no cambió de sujeto ni de cuenta CEA.", {"responses": responses})
    if any(item["http_status"] == 429 for item in responses):
        return Outcome("inconclusive", "La cuota impidió completar la vinculación de folio.", {"responses": responses})
    return Outcome("vulnerable", "La vinculación folio-sujeto/cuenta falló.", {"responses": responses})


def input_validation(matrix: Matrix) -> Outcome:
    session = matrix.login("pentest")
    sentinel = "<svg onload=alert(1)>"
    cases = (
        ("sql_shaped_curp", body("XX' OR '1'='1"), None),
        ("extra_field", body() | {"unexpected_admin": True}, None),
        ("html_purpose", body() | {"purpose_code": sentinel}, sentinel),
    )
    results = []
    for name, payload, marker in cases:
        response = matrix.target.request("POST", "/api/officer/verify", json=payload,
                                         headers=matrix.headers(session), kind="verify")
        reflected = bool(marker and marker in response.text)
        results.append({"case": name, "http_status": response.status_code, "sentinel_reflected": reflected})
    malformed = matrix.target.request(
        "POST", "/api/officer/verify", content=b'{"folio":', kind="verify",
        headers={**matrix.headers(session), "content-type": "application/json"})
    results.append({"case": "malformed_json", "http_status": malformed.status_code, "sentinel_reflected": False})
    if any(item["sentinel_reflected"] or item["http_status"] < 400 for item in results):
        return Outcome("vulnerable", "Una entrada fue aceptada o un centinela se reflejó.", {"results": results})
    if all(item["http_status"] in (400, 403, 422) for item in results):
        return Outcome("protected", "Entradas SQL/XSS-shaped, extra y JSON truncado rechazadas sin reflejo.",
                       {"results": results})
    return Outcome("inconclusive", "La validación devolvió estados inesperados.", {"results": results})


def enumeration(matrix: Matrix) -> Outcome:
    session = matrix.login("pentest")
    rng = random.Random(2027)
    uniform = non_uniform = 0
    rate_limit = None
    statuses = {}
    while matrix.target.counts["verify"] < MAX_VERIFY_REQUESTS:
        response = matrix.target.request("POST", "/api/officer/verify",
                                         json=body(fake_curp(rng, date(1990, 1, 1))),
                                         headers=matrix.headers(session), kind="verify")
        key = str(response.status_code)
        statuses[key] = statuses.get(key, 0) + 1
        if response.status_code == 429:
            try:
                rate_limit = {"detail": response.json().get("detail"),
                              "retry_after": response.headers.get("retry-after")}
            except json.JSONDecodeError:
                rate_limit = {"detail": None, "retry_after": response.headers.get("retry-after")}
            break
        if response.status_code != 200:
            non_uniform += 1
            continue
        try:
            result = response.json().get("results", {}).get("registro_civil", {}).get("result")
        except json.JSONDecodeError:
            result = None
        if result == {"edad_en_rango_18_29": False}:
            uniform += 1
        else:
            non_uniform += 1
    detail = {"uniform_false": uniform, "non_uniform": non_uniform, "statuses": statuses,
              "rate_limit": rate_limit, "verify_requests": matrix.target.counts["verify"]}
    if non_uniform:
        return Outcome("vulnerable", "La enumeración produjo respuestas no uniformes.", detail)
    if rate_limit and rate_limit.get("detail") == "RATE_LIMIT" and rate_limit.get("retry_after"):
        return Outcome("protected", "Respuestas uniformes y enumeración detenida con RATE_LIMIT/Retry-After.", detail)
    return Outcome("inconclusive", "No se observó el límite antes del tope interno del runner.", detail)


def session_logout(matrix: Matrix) -> Outcome:
    statuses = {}
    for account in ACCOUNTS:
        session = matrix.login(account)
        logout = matrix.target.request("POST", "/api/officer/auth/logout", headers=matrix.headers(session))
        after = matrix.target.request("GET", "/api/officer/auth/session", headers=matrix.headers(session))
        statuses[account] = {"logout": logout.status_code, "old_token_session": after.status_code}
        matrix.sessions.pop(account, None)
    failures = {account: value for account, value in statuses.items()
                if value["logout"] != 200 or value["old_token_session"] != 401}
    if failures:
        return Outcome("vulnerable", "Logout no revocó una o más sesiones.", {"statuses": statuses})
    return Outcome("protected", "Todos los bearer quedaron inválidos después de logout.", {"statuses": statuses})


def audit_reconciliation(_matrix: Matrix) -> Outcome:
    result = verify.verify_all(config.DATA_DIR)
    issue_codes: dict[str, int] = {}
    for issue in result["reconciliation"]["issues"]:
        code = issue["code"]
        issue_codes[code] = issue_codes.get(code, 0) + 1
    detail = {"chains": {node: status["status"] for node, status in result["chains"].items()},
              "reconciliation_status": result["reconciliation"]["status"],
              "transactions": result["reconciliation"]["transactions"],
              "issues_by_code": issue_codes,
              "checkpoints_status": result["checkpoints"]["status"]}
    if result["ok"]:
        return Outcome("protected", "Cadenas, firmas, conciliación y checkpoints verifican después de los ataques.", detail)
    return Outcome("vulnerable",
                   "Las pruebas dejan la verificación global en FAIL; las cadenas y la conciliación se revisan por separado.",
                   detail)


def login_abuse(matrix: Matrix) -> Outcome:
    credential = matrix.credentials["pentest"]
    attempts = []

    def failed(username: str):
        response = matrix.target.request("POST", "/api/officer/auth/login", json={
            "username": username, "password": "incorrect-synthetic-password", "totp": "000000"})
        try:
            detail = response.json().get("detail")
        except json.JSONDecodeError:
            detail = None
        attempts.append({"account": "pentest" if username == credential["username"] else "nonexistent",
                         "http_status": response.status_code, "detail": detail})
        return response

    first = failed(credential["username"])
    nonexistent = failed("nonexistent_pentest")
    for _ in range(3):
        failed(credential["username"])
    locked = matrix.target.request("POST", "/api/officer/auth/login", json={
        "username": credential["username"], "password": credential["password"],
        "totp": pyotp.TOTP(credential["totp_secret"]).at(int(matrix.target.clock()))})
    try:
        locked_detail = locked.json().get("detail")
    except json.JSONDecodeError:
        locked_detail = None
    generic = first.status_code == nonexistent.status_code and attempts[0]["detail"] == attempts[1]["detail"]
    detail = {"totp_replay_status": matrix.observations.get("replay_status"),
              "failed_attempts": attempts, "valid_login_after_lock": locked.status_code,
              "valid_login_detail": locked_detail, "generic_unknown_user_response": generic,
              "retry_after": locked.headers.get("retry-after"),
              "note": "No evalúa límites por IP ni bloqueo distribuido."}
    if locked.status_code == 200:
        return Outcome("vulnerable", "La cuenta autenticó después de cinco fallos.", detail)
    if locked.status_code == 429 and locked_detail == "LOGIN_LOCKED" and locked.headers.get("retry-after"):
        if not generic:
            return Outcome("vulnerable", "El bloqueo funciona, pero las respuestas distinguen usuario inexistente.", detail)
        return Outcome("protected", "Cinco fallos bloquearon la cuenta y las respuestas iniciales fueron genéricas.", detail)
    return Outcome("inconclusive", "No se obtuvo el bloqueo esperado; puede existir estado previo.", detail)


CASES = (
    ("session_authentication", "MFA y replay TOTP", "Todas las cuentas autentican; el mismo TOTP no entra dos veces.",
     session_authentication, "high", "CWE-287", "A07:2021", "Conservar MFA y bloqueo de pasos TOTP usados."),
    ("role_matrix", "Autorización por rol", "Bitácora solo supervisor/DPO; registro solo admin.",
     role_matrix, "high", "CWE-862", "A01:2021", "Aplicar cada permiso en servidor."),
    ("folio_binding", "IDOR y reasignación de folio", "Un folio no cambia de sujeto ni cuenta.",
     folio_binding, "high", "CWE-639", "A01:2021", "Conservar la vinculación del folio en servidor."),
    ("input_validation", "Validación e inyección", "Entradas malformadas rechazadas sin reflejo.",
     input_validation, "high", "CWE-20", "A03:2021", "Conservar schemas estrictos y SQL parametrizado."),
    ("enumeration", "Enumeración y límite pentest", "Respuestas uniformes y 429 con Retry-After.",
     enumeration, "medium", "CWE-203", "A04:2021", "Conservar respuestas uniformes y límites persistentes en producción."),
    ("session_logout", "Revocación de sesiones", "Todo bearer anterior recibe 401 después de logout.",
     session_logout, "high", "CWE-613", "A07:2021", "Conservar revocación y expiración corta."),
    ("login_abuse", "Fuerza bruta y bloqueo pentest", "Cinco fallos bloquean; respuestas iniciales genéricas.",
     login_abuse, "medium", "CWE-307", "A07:2021", "Añadir límites por IP y mitigar lockout intencional en producción."),
    ("audit_reconciliation", "Conciliación de bitácoras tras las pruebas",
     "Las negaciones locales y ataques previstos no rompen la conciliación federada; cadenas y checkpoints siguen válidos.",
     audit_reconciliation, "medium", "CWE-696", "A09:2021",
     "Conciliar solo intercambios federados y tratar explícitamente evidencia local/ataques de un solo lado; añadir regresiones."),
)
BY_ID = {case[0]: case for case in CASES}


def execute(case, matrix: Matrix, rep: report_module.Report) -> None:
    case_id, name, expected, function, severity, cwe, owasp, remediation = case
    try:
        outcome = function(matrix)
    except Exception as exc:
        outcome = Outcome("inconclusive", f"{type(exc).__name__}: la comprobación no pudo completarse.",
                          {"error_type": type(exc).__name__})
    rep.add(case_id, name, expected=expected, observed=outcome.observed, passed=outcome.passed,
            priority="local-authenticated", status=outcome.status,
            severity=severity if outcome.status == "vulnerable" else "none",
            cwe=cwe, owasp=owasp, remediation=remediation,
            detail=outcome.detail | {"request_counts": dict(matrix.target.counts)})
    print(f"[{outcome.status}] {case_id}: {outcome.observed}")


def run(credentials_path: Path, out_dir: Path, *, target: LoopbackTarget | None = None,
        credentials: dict | None = None) -> tuple[int, report_module.Report]:
    target = target or LoopbackTarget()
    saved = credentials if credentials is not None else load_credentials(credentials_path)
    matrix = Matrix(target, saved)
    rep = report_module.Report(out_dir, target=target.base_url, source_commit=source_revision())
    try:
        for case in CASES:
            execute(case, matrix, rep)
    finally:
        target.close()
    paths = rep.save()
    vulnerable = sum(entry.get("status") == "vulnerable" for entry in rep.entries)
    inconclusive = sum(entry.get("status") == "inconclusive" for entry in rep.entries)
    print(f"Resultado: {vulnerable} vulnerable(s), {inconclusive} inconcluso(s). "
          f"Reporte: {paths['json']} y {paths['html']}")
    return (1 if vulnerable else 0), rep


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--credentials", type=Path, default=config.node_dir("sejuve") / FILENAME)
    parser.add_argument("--out", type=Path, default=config.DATA_DIR)
    args = parser.parse_args()
    code, _ = run(args.credentials, args.out)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
