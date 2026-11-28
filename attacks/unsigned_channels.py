"""UNS-01..05: unsigned channels, demo paths and receipt trust boundaries for issue #113."""
from __future__ import annotations

import argparse
import json
import sqlite3
import time
from pathlib import Path

import httpx

from common import config, jws, keys
from common.util import new_id
from data.seed import DEMO_ACTAS, DEMO_CUENTAS

from . import tamper_log
from .trust import Case, Outcome, TrustContext, run_cases


def audit_counts(context: TrustContext) -> dict[str, int]:
    counts = {}
    for node_id in config.NODE_IDS:
        path = context.data_dir / node_id / "audit.db"
        with sqlite3.connect(f"file:{path}?mode=ro", uri=True) as db:
            counts[node_id] = db.execute("SELECT count(*) FROM log").fetchone()[0]
    return counts


def event_injection(context: TrustContext) -> Outcome:
    before = audit_counts(context)
    event = {"ts": int(time.time()), "node": "registro_civil", "kind": "query_in", "peer": "sejuve",
             "purpose_code": "SEJUVE-JUVENTUDES-2026", "decision": "allow", "reason": None,
             "tx_id": context.marker, "iso": ["A.8.29"]}
    response = context.client.post(context.hub_url + "/internal/event", json=event)
    if response.status_code in (401, 403, 404):
        return Outcome("protected", f"El evento no firmado fue rechazado con HTTP {response.status_code}.",
                       {"post_status": response.status_code, "audit_unchanged": before == audit_counts(context)})
    if response.status_code != 200:
        return Outcome("inconclusive", f"La ingesta respondió HTTP {response.status_code}.",
                       {"post_status": response.status_code})
    marker_seen = False
    events_read = 0
    read_error = None
    try:
        with context.client.stream("GET", context.hub_url + "/events") as stream:
            for line in stream.iter_lines():
                if not line.startswith("data: "):
                    continue
                events_read += 1
                try:
                    data = json.loads(line[6:])
                except json.JSONDecodeError:
                    continue
                if isinstance(data, dict) and data.get("tx_id") == context.marker:
                    marker_seen = True
                    break
                if events_read >= 600:
                    break
    except httpx.HTTPError as exc:
        read_error = type(exc).__name__
    after = audit_counts(context)
    detail = {"post_status": response.status_code, "sse_status": stream.status_code,
              "marker_seen": marker_seen, "events_read": events_read, "read_error": read_error,
              "audit_unchanged": before == after, "audit_counts_before": before, "audit_counts_after": after}
    return Outcome("vulnerable",
                   "El hub aceptó un evento sin firma; no creó evidencia firmada en las bitácoras.", detail)


def receipt_contract(context: TrustContext) -> Outcome:
    token = context.login("pentest")
    body = {"folio": "SEJ-2026-" + new_id()[:12], "curp": DEMO_ACTAS[0][0],
            "cuenta_cea": DEMO_CUENTAS[0][0]}
    response = context.client.post(context.hub_url + "/api/officer/verify", json=body,
                                   headers=context.auth(token))
    if response.status_code != 200:
        return Outcome("inconclusive", f"La verificación de recibo terminó en HTTP {response.status_code}.",
                       {"status": response.status_code})
    results = response.json().get("results", {})
    allow_contracts = {}
    missing = []
    for node, result in results.items():
        if result.get("status") == "allow":
            absent = sorted({"assertion", "subject_salt", "tx_id", "result"} - set(result))
            allow_contracts[node] = {"missing_fields": absent}
            missing.extend(f"{node}.{name}" for name in absent)
    api_source = (context.repo_root / "web/src/components/panel/lib/api.ts").read_text(encoding="utf-8")
    view_source = (context.repo_root / "web/src/components/panel/verificar/verify-view.tsx").read_text(encoding="utf-8")
    client_time = "signedAt: Date.now()" in api_source
    raw_slice = "o.assertion.slice" in view_source
    trusted_label = "verificada por el nodo de SEJUVE" in view_source
    detail = {"allow_contracts": allow_contracts, "client_generated_signedAt": client_time,
              "raw_assertion_slice": raw_slice, "trusted_sejuve_label": trusted_label}
    if not allow_contracts:
        return Outcome("inconclusive", "La verificación no produjo un allow con el que validar el recibo.", detail)
    if missing and client_time:
        return Outcome("vulnerable",
                       "El recibo espera campos que el backend omite y presenta tiempo del navegador como 'Firmado'.",
                       detail)
    if not trusted_label:
        return Outcome("vulnerable", "La UI no declara con exactitud que SEJUVE es el verificador confiable.", detail)
    return Outcome("protected", "El recibo conserva assertion/salt y declara la verificación de SEJUVE.", detail)


def audit_copy_tamper(context: TrustContext) -> Outcome:
    path = context.data_dir / "registro_civil" / "audit.db"
    rows = tamper_log.read_rows(path)
    if len(rows) < 2:
        return Outcome("inconclusive", "La bitácora no tiene suficientes filas para las dos alteraciones.", {})
    target = rows[-1]
    naive = tamper_log.tamper(tamper_log._fresh_copy(path), "registro_civil", target,
                              recompute=False, data_dir=context.data_dir)
    careful = tamper_log.tamper(tamper_log._fresh_copy(path), "registro_civil", target,
                                recompute=True, data_dir=context.data_dir)
    detail = {"naive": naive, "careful": careful, "real_log_untouched": tamper_log.read_rows(path) == rows}
    if naive["reason"] == "HASH_MISMATCH" and careful["reason"] == "INVALID_SIGNATURE" and detail["real_log_untouched"]:
        return Outcome("protected", "La fila alterada y el hash recalculado son detectados sobre una copia.", detail)
    return Outcome("vulnerable", "Una alteración de bitácora no fue detectada o la copia afectó el original.", detail)


def demo_backdoors(context: TrustContext) -> Outcome:
    body = {"folio": "SEJ-2026-" + new_id()[:12], "curp": DEMO_ACTAS[0][0]}
    anonymous = context.client.post(context.hub_url + "/api/officer/demo/unauthorized", json=body)
    supervisor = context.client.post(context.hub_url + "/api/officer/demo/unauthorized", json=body,
                                     headers=context.auth(context.login("supervisor_area")))
    pentest = context.client.post(context.hub_url + "/api/officer/demo/unauthorized", json=body,
                                  headers=context.auth(context.login("pentest")))
    try:
        attack = pentest.json()
    except json.JSONDecodeError:
        attack = {}
    docs_status = {path: context.client.get(context.hub_url + path).status_code
                   for path in ("/docs", "/openapi.json")}
    mock_page = context.client.get(context.hub_url + "/panel/?fuente=mock&rol=admin_nodo")
    mock_admin = context.client.post(context.hub_url + "/api/officer/registry/refresh")
    detail = {"anonymous_demo": anonymous.status_code, "supervisor_demo": supervisor.status_code,
              "pentest_demo": {"http_status": pentest.status_code, "status": attack.get("status"),
                               "code": attack.get("code")},
              "docs_status": docs_status, "mock_page_status": mock_page.status_code,
              "mock_admin_api": mock_admin.status_code}
    protected = (anonymous.status_code == 401 and supervisor.status_code == 403
                 and pentest.status_code == 200 and attack.get("status") == "deny"
                 and attack.get("code") == "POLICY_NO_PURPOSE" and mock_admin.status_code == 401)
    if protected:
        return Outcome("protected", "Demo exige rol y termina denegada; mock/docs no otorgan privilegio backend.", detail)
    return Outcome("vulnerable", "Una ruta demo o parámetro mock permitió acceso o un allow indebido.", detail)


def mock_and_static_config(context: TrustContext) -> Outcome:
    fake_rejected = False
    try:
        jws.verify("STUB-UNSIGNED.payload.signature", keys.peer("registro_civil")["ed25519_vk"])
    except jws.ClaimError:
        fake_rejected = True
    source = (context.repo_root / "web/src/lib/arco/config-firmada.ts").read_text(encoding="utf-8")
    view = (context.repo_root / "web/src/components/panel/verificar/verify-view.tsx").read_text(encoding="utf-8")
    labels = {"static_config_desfase": "Desfase" in source, "mock_signature_label": "simulada: sin firma real" in view}
    if fake_rejected and all(labels.values()):
        return Outcome("protected", "La assertion STUB se rechaza y mock/config estática quedan etiquetados.",
                       {"stub_rejected": fake_rejected, **labels})
    return Outcome("vulnerable", "Una assertion mock fue aceptada o falta una etiqueta de simulación.",
                   {"stub_rejected": fake_rejected, **labels})


CASES = (
    Case("UNS-01", "Inyección de evento no firmado",
         "La ingesta exige autenticación o el evento no se presenta como evidencia firmada.",
         event_injection, "high", "CWE-345", "A08:2021",
         "Autenticar nodos en /internal/event, ligar eventos a tx/bitácora y marcar datos no verificados."),
    Case("UNS-02", "Contrato de recibo hub→navegador",
         "La UI declara que SEJUVE verifica y recibe assertion/salt/tiempo reales para su recibo.",
         receipt_contract, "medium", "CWE-345", "A08:2021",
         "Devolver assertion y salt con iat/exp reales o retirar el recibo; no usar Date.now como tiempo de firma."),
    Case("UNS-03", "Alteración de bitácora servida",
         "verify.py detecta edición y hash recalculado; la UI no sustituye esa verificación.",
         audit_copy_tamper, "high", "CWE-354", "A09:2021",
         "Conservar verificación Ed25519/checkpoints fuera de la UI y solo sobre copias en pruebas."),
    Case("UNS-04", "Rutas demo, documentación y mock como backdoor",
         "Demo requiere rol y niega; mock/docs no dan permisos reales.",
         demo_backdoors, "high", "CWE-489", "A05:2021",
         "Desactivar demo/docs en producción o protegerlos; nunca derivar autorización backend de parámetros UI."),
    Case("UNS-05", "Assertion mock y config estática aceptadas",
         "STUB-UNSIGNED se rechaza y mock/config estática están marcados como tales.",
         mock_and_static_config, "medium", "CWE-345", "A08:2021",
         "Mantener verificación backend y etiquetas explícitas de simulación/desfase."),
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=config.DATA_DIR / "trust-113" / "unsigned")
    args = parser.parse_args()
    code, _ = run_cases(CASES, TrustContext(), args.out)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
