"""Bounded, unauthenticated checks for an explicitly authorized public ARCO deployment.

Run through ``python -m attacks.run --target https://host --authorization-confirmed``.
No response bodies, event values, credentials or bearer tokens are added to the report.
"""
from __future__ import annotations

import argparse
import json
import socket
import ssl
import subprocess
import time
from collections import Counter
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Literal
from urllib.parse import urlsplit, urlunsplit

import httpx

from common import config
from common.util import new_id

from . import report as report_module

Status = Literal["protected", "vulnerable", "inconclusive"]
TIMEOUT = httpx.Timeout(10.0, connect=5.0)
PUBLIC_LIMITS = {"verify": 31, "event": 1, "sse": 2}
SENSITIVE_EVENT_FIELDS = {"curp", "cuenta_cea", "subject", "subject_salt", "result", "officer_ref"}
PUBLIC_PENDING = (
    "Matriz autenticada pública: fuera de alcance; la matriz autorizada se ejecuta solo en loopback "
    "con attacks.auth_matrix.",
    "Identificación exacta de la revisión desplegada: pendiente; source_commit corresponde solo al checkout local.",
)


@dataclass
class Outcome:
    status: Status
    observed: str
    detail: dict = field(default_factory=dict)

    @property
    def passed(self) -> bool:
        return self.status == "protected"


@dataclass(frozen=True)
class Case:
    id: str
    name: str
    expected: str
    run: Callable[["PublicTarget"], Outcome]
    severity: str
    cwe: str
    owasp: str
    remediation: str
    requires_auth: bool = False


class PublicTarget:
    """Same-origin client with hard caps for the state-changing/public-resource probes."""

    def __init__(self, base_url: str, *, transport: httpx.BaseTransport | None = None):
        parsed = urlsplit(base_url)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("El objetivo debe ser una URL HTTPS sin credenciales")
        if parsed.path not in ("", "/") or parsed.query or parsed.fragment:
            raise ValueError("El objetivo debe ser solamente el origen HTTPS")
        self.base_url = urlunsplit((parsed.scheme, parsed.netloc, "", "", ""))
        self.host = parsed.hostname
        self.port = parsed.port or 443
        self.counts: Counter[str] = Counter()
        self.marker = "pentest-" + new_id()[:12]
        self.client = httpx.Client(
            base_url=self.base_url,
            timeout=TIMEOUT,
            follow_redirects=False,
            verify=True,
            transport=transport,
            headers={"user-agent": "ARCO-authorized-security-assessment/1"},
        )

    def _charge(self, kind: str | None) -> None:
        if kind:
            self.counts[kind] += 1
            if self.counts[kind] > PUBLIC_LIMITS.get(kind, 100):
                raise RuntimeError(f"Se alcanzó el límite autorizado para {kind}")

    def request(self, method: str, path: str, *, kind: str | None = None, **kwargs) -> httpx.Response:
        if not path.startswith("/") or urlsplit(path).netloc:
            raise ValueError("Las rutas deben permanecer en el origen autorizado")
        self._charge(kind)
        return self.client.request(method, path, **kwargs)

    def stream(self, method: str, path: str, *, kind: str = "sse", **kwargs):
        if not path.startswith("/") or urlsplit(path).netloc:
            raise ValueError("Las rutas deben permanecer en el origen autorizado")
        self._charge(kind)
        return self.client.stream(method, path, **kwargs)

    def close(self) -> None:
        self.client.close()


def source_revision() -> str:
    try:
        return subprocess.check_output(["git", "rev-parse", "HEAD"], text=True, cwd=config.ROOT,
                                       stderr=subprocess.DEVNULL).strip()
    except (OSError, subprocess.CalledProcessError):
        return "unknown"


def _tls_version(target: PublicTarget, version: ssl.TLSVersion) -> bool:
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    context.check_hostname = True
    context.verify_mode = ssl.CERT_REQUIRED
    context.load_default_certs()
    context.minimum_version = version
    context.maximum_version = version
    with socket.create_connection((target.host, target.port), timeout=5) as sock:
        sock.settimeout(5)
        with context.wrap_socket(sock, server_hostname=target.host):
            return True


def transport_security(target: PublicTarget) -> Outcome:
    response = target.request("GET", "/")
    parsed = urlsplit(target.base_url)
    insecure = urlunsplit(("http", parsed.netloc, "/", "", ""))
    redirect = target.client.get(insecure)
    location = redirect.headers.get("location", "")
    modern: dict[str, str] = {}
    for label, version in (("TLS1.2", ssl.TLSVersion.TLSv1_2), ("TLS1.3", ssl.TLSVersion.TLSv1_3)):
        try:
            modern[label] = "accepted" if _tls_version(target, version) else "rejected"
        except (OSError, ssl.SSLError) as exc:
            modern[label] = f"rejected ({type(exc).__name__})"
    legacy: dict[str, str] = {}
    for label, version in (("TLS1.0", ssl.TLSVersion.TLSv1), ("TLS1.1", ssl.TLSVersion.TLSv1_1)):
        try:
            _tls_version(target, version)
            legacy[label] = "accepted"
        except (OSError, ssl.SSLError) as exc:
            legacy[label] = f"rejected ({type(exc).__name__})"
    protected = (response.status_code == 200 and redirect.status_code in (301, 308)
                 and location == target.base_url + "/"
                 and all(value == "accepted" for value in modern.values())
                 and all(value.startswith("rejected") for value in legacy.values()))
    detail = {"https_status": response.status_code, "http_status": redirect.status_code,
              "redirect_location": location, "modern_tls": modern, "legacy_tls": legacy,
              "hsts": response.headers.get("strict-transport-security")}
    if protected and response.headers.get("strict-transport-security"):
        return Outcome("protected", "HTTPS válido, HTTP redirige a HTTPS, TLS 1.0/1.1 rechazados y HSTS presente.", detail)
    if response.status_code == 200:
        return Outcome("vulnerable", "La configuración de transporte no cumple una o más condiciones esperadas.", detail)
    return Outcome("inconclusive", f"La raíz HTTPS respondió HTTP {response.status_code}; no se pudo validar el transporte.", detail)


def security_headers(target: PublicTarget) -> Outcome:
    page = target.request("GET", "/")
    api = target.request("GET", "/api/officer/auth/session")
    required = {
        "x-content-type-options": "nosniff",
        "x-frame-options": "DENY",
        "referrer-policy": "no-referrer",
    }
    missing = [f"{name}={value}" for name, value in required.items() if page.headers.get(name) != value]
    csp = page.headers.get("content-security-policy", "")
    if "default-src 'self'" not in csp:
        missing.append("content-security-policy default-src 'self'")
    script_unsafe = "script-src" in csp and "'unsafe-inline'" in csp.split("script-src", 1)[1].split(";", 1)[0]
    if script_unsafe:
        missing.append("script-src sin 'unsafe-inline'")
    if not page.headers.get("strict-transport-security"):
        missing.append("strict-transport-security")
    if "no-store" not in api.headers.get("cache-control", ""):
        missing.append("cache-control no-store en API")
    detail = {"page_status": page.status_code, "api_status": api.status_code,
              "missing_or_weak": missing, "csp": csp,
              "hsts": page.headers.get("strict-transport-security"),
              "permissions_policy": page.headers.get("permissions-policy")}
    if not missing:
        return Outcome("protected", "Las cabeceras revisadas tienen los valores esperados y CSP no permite scripts inline.", detail)
    severity_note = "CSP permite scripts inline; no se demostró XSS. " if script_unsafe else ""
    return Outcome("vulnerable", severity_note + "Faltan o son débiles: " + ", ".join(missing) + ".", detail)


def unauthenticated_officer_api(target: PublicTarget) -> Outcome:
    checks = (("GET", "/api/officer/auth/session"), ("GET", "/api/officer/audit"),
              ("POST", "/api/officer/registry/refresh"))
    statuses = {f"{method} {path}": target.request(method, path).status_code for method, path in checks}
    exposed = [route for route, status in statuses.items() if 200 <= status < 300]
    if exposed:
        return Outcome("vulnerable", "Rutas de funcionario accesibles sin sesión: " + ", ".join(exposed), {"statuses": statuses})
    if all(status in (401, 403, 404) for status in statuses.values()):
        return Outcome("protected", "Las rutas revisadas exigen sesión o no están expuestas; ninguna devolvió éxito.", {"statuses": statuses})
    return Outcome("inconclusive", "Las rutas no devolvieron éxito, pero sí respuestas inesperadas.", {"statuses": statuses})


def cors_and_methods(target: PublicTarget) -> Outcome:
    origin = "https://attacker.invalid"
    preflight = target.request("OPTIONS", "/api/officer/auth/login", headers={
        "origin": origin, "access-control-request-method": "POST",
        "access-control-request-headers": "authorization,content-type"})
    trace = target.request("TRACE", "/api/officer/auth/session")
    allowed = preflight.headers.get("access-control-allow-origin", "")
    detail = {"options_status": preflight.status_code, "allow_origin": allowed,
              "allow_credentials": preflight.headers.get("access-control-allow-credentials"),
              "trace_status": trace.status_code}
    if allowed == "*" or allowed.lower() == origin or trace.status_code < 400:
        return Outcome("vulnerable", "CORS refleja un origen no confiable o TRACE devolvió éxito.", detail)
    return Outcome("protected", "CORS no autoriza el origen sintético y TRACE no devolvió éxito.", detail)


def event_injection(target: PublicTarget) -> Outcome:
    event = {"ts": int(time.time()), "node": "sejuve", "kind": "attack", "peer": "registro_civil",
             "purpose_code": None, "decision": None, "reason": "authorized-security-test",
             "tx_id": target.marker, "iso": ["A.8.29"]}
    response = target.request("POST", "/internal/event", json=event, kind="event")
    detail = {"status": response.status_code, "marker_id": target.marker}
    if response.status_code in (401, 403, 404):
        return Outcome("protected", f"El evento sintético fue rechazado con HTTP {response.status_code}.", detail)
    if response.status_code == 200:
        return Outcome("vulnerable", "El hub aceptó un evento válido sin autenticación; el marcador se comprobará en SSE.", detail)
    return Outcome("inconclusive", f"El envío terminó en HTTP {response.status_code}, sin confirmar aceptación.", detail)


def event_disclosure(target: PublicTarget) -> Outcome:
    event_count = 0
    marker_seen = False
    sensitive: set[str] = set()
    with target.stream("GET", "/events") as response:
        status = response.status_code
        content_type = response.headers.get("content-type", "")
        if status != 200:
            return Outcome("protected" if status in (401, 403, 404) else "inconclusive",
                           f"GET /events sin sesión respondió HTTP {status}.", {"status": status})
        try:
            for line in response.iter_lines():
                if not line.startswith("data: "):
                    continue
                event_count += 1
                try:
                    data = json.loads(line[6:])
                except json.JSONDecodeError:
                    continue
                if isinstance(data, dict):
                    sensitive.update(SENSITIVE_EVENT_FIELDS.intersection(data))
                    marker_seen |= data.get("tx_id") == target.marker
                if marker_seen or event_count >= 600:
                    break
        except httpx.HTTPError as exc:
            return Outcome("vulnerable", "SSE es público; la lectura se interrumpió antes de agotar el historial.",
                           {"status": status, "content_type": content_type, "events_read": event_count,
                            "marker_seen": marker_seen, "sensitive_fields": sorted(sensitive),
                            "read_error": type(exc).__name__})
    return Outcome("vulnerable", "GET /events abrió un stream público" +
                   (" y reprodujo el evento sintético inyectado." if marker_seen else "."),
                   {"status": status, "content_type": content_type, "events_read": event_count,
                    "marker_seen": marker_seen, "sensitive_fields": sorted(sensitive)})


CASES = (
    Case("transport_security", "Transporte HTTPS y versiones TLS",
         "HTTP redirige a HTTPS; el certificado valida; TLS 1.2/1.3 funcionan y TLS 1.0/1.1 se rechazan; HSTS está activo.",
         transport_security, "medium", "CWE-326", "A02:2021", "Exigir TLS moderno, redirección HTTPS y HSTS en el proxy."),
    Case("security_headers", "Cabeceras de seguridad del hub y la API",
         "nosniff, DENY, no-referrer, HSTS, no-store en API y CSP sin script-src unsafe-inline.",
         security_headers, "low", "CWE-693", "A05:2021",
         "Compilar y desplegar csp-hashes.txt; retirar unsafe-inline de script-src y conservar las demás cabeceras."),
    Case("unauthenticated_officer_api", "Acceso anónimo al API de funcionario",
         "Sesión, bitácora y refresco de registro rechazan acceso anónimo.",
         unauthenticated_officer_api, "high", "CWE-862", "A01:2021",
         "Exigir autenticación y la autorización de rol en cada ruta; no exponer APIs internas."),
    Case("cors_and_methods", "CORS con origen hostil y método TRACE",
         "No se refleja ni permite un origen arbitrario y TRACE no devuelve éxito.",
         cors_and_methods, "medium", "CWE-942", "A05:2021",
         "Mantener CORS cerrado y desactivar métodos HTTP innecesarios en la aplicación y el proxy."),
    Case("event_injection", "Inyección anónima de eventos del hub",
         "POST /internal/event exige autenticación de servicio y rechaza el marcador sintético.",
         event_injection, "medium", "CWE-862", "A01:2021",
         "Restringir la ingesta a nodos autenticados, idealmente por red interna y credencial de servicio con rotación."),
    Case("event_disclosure", "Lectura anónima del historial y stream SSE",
         "GET /events exige sesión/autorización y no revela historial ni eventos inyectados.",
         event_disclosure, "medium", "CWE-200", "A01:2021",
         "Exigir autorización para SSE, limitar historial por audiencia y revisar que ningún evento contenga PII."),
)
BY_ID = {case.id: case for case in CASES}


def execute(case: Case, target: PublicTarget, rep: report_module.Report) -> None:
    try:
        outcome = case.run(target)
    except Exception as exc:  # a failed probe must not suppress the remaining evidence
        outcome = Outcome("inconclusive", f"{type(exc).__name__}: la comprobación no pudo completarse.",
                          {"error_type": type(exc).__name__})
    rep.add(case.id, case.name, expected=case.expected, observed=outcome.observed,
            passed=outcome.passed, priority="live", status=outcome.status,
            severity=case.severity if outcome.status == "vulnerable" else "none",
            cwe=case.cwe, owasp=case.owasp, remediation=case.remediation,
            detail=outcome.detail | {"request_counts": dict(target.counts)})
    print(f"[{outcome.status}] {case.id}: {outcome.observed}")


def run(args: argparse.Namespace) -> int:
    if not args.authorization_confirmed:
        raise SystemExit("El modo público requiere --authorization-confirmed tras verificar el alcance.")
    selected_ids = args.only or [case.id for case in CASES if not case.requires_auth]
    unknown = set(selected_ids) - set(BY_ID)
    if unknown:
        raise SystemExit("Casos públicos desconocidos: " + ", ".join(sorted(unknown)))
    target = PublicTarget(args.target)
    rep = report_module.Report(
        Path(args.out) if args.out else config.DATA_DIR,
        target=target.base_url,
        source_commit=source_revision(),
        pending=list(PUBLIC_PENDING),
    )
    try:
        for case_id in selected_ids:
            execute(BY_ID[case_id], target, rep)
    finally:
        target.close()
    paths = rep.save()
    vulnerable = sum(entry.get("status") == "vulnerable" for entry in rep.entries)
    inconclusive = sum(entry.get("status") == "inconclusive" for entry in rep.entries)
    print(f"Resultado: {vulnerable} vulnerable(s), {inconclusive} inconcluso(s). "
          f"Reporte: {paths['json']} y {paths['html']}")
    return 1 if vulnerable else 0
