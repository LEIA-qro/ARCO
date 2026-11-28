"""Generate evidencia.zip: auditable ISO/IEC 27001:2022 + LPDPPSO Qro evidence bundle.

Implements Issue #18 (BLUEPRINT §4, C21, C25, C28, C34).
Usage:
    python -m evidence.export [--data-dir PATH] [--output PATH]
"""
from __future__ import annotations

import argparse
import hashlib
import html
import json
import sqlite3
import sys
import zipfile
from datetime import UTC, datetime
from pathlib import Path

import verify
from cryptography.hazmat.primitives import serialization

from common import config
from common.audit import default_witness_path, load_public_key

ARCO_VERSION = "0.1.0-demo"

# Forbidden keys that must never be exported in audit logs (C8, C23, BLUEPRINT §2.Q5)
FORBIDDEN_AUDIT_KEYS = frozenset({"curp", "cuenta_cea", "subject", "subject_salt", "result"})

# Honest ISO/IEC 27001:2022 Annex A Statement of Applicability (21 controls: §4 + A.5.24)
SOA_CONTROLS: tuple[dict[str, str], ...] = (
    {
        "control": "A.5.3",
        "name": "Segregación de funciones",
        "status": "Implementado",
        "mechanism": "Roles disjuntos operador / supervisor / DPO / admin de nodo exigidos en cada endpoint autenticado (node/auth.py, node/app.py).",
        "evidence": "soa_extract.html (matriz de roles) · audit_logs/*.json",
        "lpdppso": "Arts. 24, 28",
    },
    {
        "control": "A.5.14",
        "name": "Transferencia de información",
        "status": "Implementado",
        "mechanism": "Sobre E2EE híbrido X25519+ML-KEM-768/AES-256-GCM bajo política autorizada con policy_id en bitácora (common/crypto.py, arco_core).",
        "evidence": "audit_logs/*.json",
        "lpdppso": "Arts. 59–64 (60, 61, 63, 64 fr. II)",
    },
    {
        "control": "A.5.15",
        "name": "Control de acceso",
        "status": "Implementado",
        "mechanism": "Deny-by-default con custodio autoritativo, políticas firmadas 2-de-3 (registry/trust.py) y folios ligados por ciudadano (node/expedientes.py).",
        "evidence": "audit_logs/*.json · incidentes.json",
        "lpdppso": "Arts. 11, 12, 25",
    },
    {
        "control": "A.5.17 / A.8.5",
        "name": "Información y tecnologías de autenticación",
        "status": "Implementado",
        "mechanism": "Argon2 + TOTP con bloqueo de 5 min tras 5 fallos (node/auth.py, C29) y llaves por nodo; OIDC estatal en producción.",
        "evidence": "soa_extract.html (perfil de autenticación) · incidentes.json",
        "lpdppso": "Arts. 25, 28",
    },
    {
        "control": "A.5.18",
        "name": "Derechos de acceso",
        "status": "Planificado",
        "mechanism": "Mapeo rol → propósito autorizado con revisión periódica de accesos.",
        "evidence": "soa_extract.html",
        "lpdppso": "Arts. 12, 24",
    },
    {
        "control": "A.5.24",
        "name": "Planificación y preparación para la gestión de incidentes",
        "status": "Parcial",
        "mechanism": "Registro estructurado de rechazos y alertas de seguridad (BAD_SIGNATURE, POLICY_NO_PURPOSE, LOGIN_FAILED, etc.) conforme al Art. 33; plan integral de respuesta y notificación Art. 34 corresponden al SGSI de cada dependencia.",
        "evidence": "incidentes.json",
        "lpdppso": "Arts. 31–35 (33 bitácora)",
    },
    {
        "control": "A.5.28",
        "name": "Recolección de evidencia",
        "status": "Implementado",
        "mechanism": "Paquete evidencia.zip con ordenamiento determinista de entradas, manifiesto SHA-256 de todos los artefactos y reporte de verificación en vivo.",
        "evidence": "manifest.json · verify_report.json",
        "lpdppso": "Arts. 24, 29–30",
    },
    {
        "control": "A.5.31",
        "name": "Requisitos legales, estatutarios, reglamentarios y contractuales",
        "status": "Parcial",
        "mechanism": "Campo legal_basis por política vinculado a LPDPPSO Qro (Arts. 16 fr. II, 60, 63, 64 fr. II); convenios de demo.",
        "evidence": "soa_extract.html",
        "lpdppso": "Arts. 11, 16 fr. II, 60, 63, 64 fr. II",
    },
    {
        "control": "A.5.34",
        "name": "Privacidad y protección de datos personales (PII)",
        "status": "Implementado",
        "mechanism": "Predicados booleanos cerrados, 0 CURPs y 0 valores de resultado en bitácoras; el conector no crea copias nuevas de CURP (C23).",
        "evidence": "manifest.json · audit_logs/*.json",
        "lpdppso": "Arts. 19, 23–24",
    },
    {
        "control": "A.8.3",
        "name": "Restricción de acceso a la información",
        "status": "Implementado",
        "mechanism": "Conexión SQLite de solo lectura (mode=ro) sobre tablas base (vistas restringidas en producción) y catálogo cerrado de predicados.",
        "evidence": "soa_extract.html (catálogo de predicados)",
        "lpdppso": "Arts. 19, 25",
    },
    {
        "control": "A.8.11",
        "name": "Enmascaramiento de datos",
        "status": "Implementado",
        "mechanism": "Pseudónimos HMAC-SHA256 con llave distinta por nodo en bitácoras y eventos del hub (impide cruces entre dependencias).",
        "evidence": "audit_logs/*.json",
        "lpdppso": "Arts. 19, 24",
    },
    {
        "control": "A.8.12",
        "name": "Prevención de fuga de datos (DLP)",
        "status": "Implementado",
        "mechanism": "Aserciones mínimas (solo booleano) con TTL corto (600 s) y vinculación por subject_commit (C20).",
        "evidence": "audit_logs/*.json",
        "lpdppso": "Arts. 19, 61",
    },
    {
        "control": "A.8.15",
        "name": "Registro de eventos (Logging)",
        "status": "Implementado",
        "mechanism": "Cadena hash SHA-256 firmada con Ed25519 por entrada, reconciliación bilateral por tx_id/req_hash (C4/C8) y testigo externo (C21/C25).",
        "evidence": "verify_report.json · audit_logs/*.json · testigo/checkpoints.jsonl",
        "lpdppso": "Arts. 24, 30, 33",
    },
    {
        "control": "A.8.16",
        "name": "Actividades de monitoreo",
        "status": "Implementado",
        "mechanism": "Límite de tasa por funcionario (30/h) y alertas deterministas de anomalías en bitácora y hub (node/ratelimit.py, node/alerts.py, C29).",
        "evidence": "incidentes.json",
        "lpdppso": "Arts. 25, 30",
    },
    {
        "control": "A.8.17",
        "name": "Sincronización de reloj",
        "status": "Parcial",
        "mechanism": "Marcas de tiempo Unix UTC en bitácoras y validación de ventana iat/exp; NTP del Centro de Datos Estatal en producción.",
        "evidence": "audit_logs/*.json",
        "lpdppso": "Art. 30",
    },
    {
        "control": "A.8.20 / A.8.22",
        "name": "Seguridad y segregación de redes",
        "status": "Implementado",
        "mechanism": "Puertos separados para API peer (:900x) con mTLS y CA local (pki/, node/peers.py) y API local (127.0.0.1:800x).",
        "evidence": "soa_extract.html",
        "lpdppso": "Arts. 25, 28",
    },
    {
        "control": "A.8.24",
        "name": "Uso de criptografía",
        "status": "Implementado",
        "mechanism": "Ed25519 en bitácoras, aserciones y checkpoints; sobre híbrido X25519+ML-KEM-768/AES-256-GCM activo (common/crypto.py, arco_core) con campo alg para agilidad (C6).",
        "evidence": "audit_logs/*.pub · verify_report.json",
        "lpdppso": "Arts. 25, 28",
    },
    {
        "control": "A.8.26",
        "name": "Requisitos de seguridad en aplicaciones",
        "status": "Implementado",
        "mechanism": "IDs aleatorios no secuenciales, ausencia de oráculo de existencia (C29) y cabeceras HTTP de seguridad activas vía middleware (common/headers.py, C31).",
        "evidence": "soa_extract.html",
        "lpdppso": "Arts. 24, 25",
    },
    {
        "control": "A.8.28",
        "name": "Codificación segura",
        "status": "Implementado",
        "mechanism": "Validación estricta con Pydantic (extra='forbid') antes de criptografía/BD y consultas SQL parametrizadas (C30).",
        "evidence": "soa_extract.html",
        "lpdppso": "Arts. 24, 25",
    },
    {
        "control": "A.8.29",
        "name": "Pruebas de seguridad en desarrollo y aceptación",
        "status": "Implementado",
        "mechanism": "Suite automatizada de ataques (propósito no autorizado, alteración de bitácora, replay, nodo falso/revocado, enumeración) con resultado esperado vs. observado y las entradas de bitácora que lo registran (C28, `python -m attacks.run`).",
        "evidence": "pentest_report.html · pentest_report.json · verify_report.json · incidentes.json",
        "lpdppso": "Arts. 28, 30",
    },
    {
        "control": "A.8.33",
        "name": "Información de prueba",
        "status": "Implementado",
        "mechanism": "Exclusivamente datos sintéticos generados localmente (CURPs con prefijo XX, cero datos reales de ciudadanos).",
        "evidence": "manifest.json · soa_extract.html",
        "lpdppso": "Arts. 19, 24",
    },
)


def _utc_now_iso() -> str:
    return datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def _read_node_audit_entries(db_path: Path) -> list[dict]:
    """Read signed audit entries from a node's SQLite DB without mutating it."""
    if not db_path.exists():
        return []
    conn = sqlite3.connect(db_path)
    try:
        rows = conn.execute("SELECT body, hash, sig FROM log ORDER BY seq").fetchall()
    finally:
        conn.close()

    entries: list[dict] = []
    for raw_body, digest, sig in rows:
        body = json.loads(raw_body)
        # Strip any forbidden PII/result keys defensively
        clean_body = {k: v for k, v in body.items() if k not in FORBIDDEN_AUDIT_KEYS}
        entries.append({**clean_body, "hash": digest, "sig": sig})
    return entries


def _affected_data_for(reason: str, decision: str) -> str:
    if reason in ("LOGIN_FAILED", "LOGIN_LOCKED", "ROLE_FORBIDDEN"):
        return "Ninguno — incidente de autenticación/autorización sin acceso a BD de ciudadanos."
    if reason.startswith("CONFIG_"):
        return "Ninguno — incidente de validación de configuración firmada; se conservó versión válida previa."
    if reason in ("BAD_SIGNATURE", "BAD_CLAIMS", "SUBJECT_COMMIT_MISMATCH") and decision == "incident":
        return "Ninguno expuesto en bitácora — respuesta de custodio rechazada antes de aceptar resultado."
    return "Ninguno — solicitud bloqueada antes de acceso a BD."


def _corrective_action_for(reason: str, decision: str = "deny") -> str:
    actions = {
        "POLICY_NO_PURPOSE": "Solicitud bloqueada por política deny-by-default; checkpoint emitido al testigo.",
        "PREDICATE_NOT_ALLOWED": "Predicado rechazado por catálogo cerrado del custodio; incidente registrado.",
        "SUBJECT_FIELDS_NOT_ALLOWED": "Campos excedentes bloqueados antes de evaluación; principio de proporcionalidad (Art. 19).",
        "BAD_SIGNATURE": "Firma criptográfica rechazada; revisar integridad de llaves del nodo emisor.",
        "BAD_CLAIMS": "Claims JWS inválidos rechazados; revisar configuración y sincronía del nodo emisor.",
        "SUBJECT_COMMIT_MISMATCH": "Compromiso criptográfico de sujeto no coincide; aserción descartada.",
        "REPLAY": "Token jti duplicado rechazado por caché anti-replay.",
        "EXPIRED": "Solicitud expirada rechazada fuera de ventana temporal.",
        "RATE_LIMIT": "Límite de consultas por funcionario aplicado; revisar posible enumeración.",
        "UNKNOWN_NODE": "Nodo no autorizado o revocado rechazado por la capa de aplicación.",
        "LOGIN_FAILED": "Intento fallido de autenticación MFA registrado en bitácora.",
        "LOGIN_LOCKED": "Cuenta bloqueada temporalmente (5 min) tras 5 intentos fallidos (C29).",
        "ROLE_FORBIDDEN": "Operación denegada por segregación de roles (A.5.3).",
        "FOLIO_MISSING": "Consulta rechazada por ausencia de folio de expediente.",
        "FOLIO_SUBJECT_MISMATCH": "Folio vinculado a otro sujeto rechazado (C15); posible consulta indebida.",
    }
    if reason in actions:
        return actions[reason]
    if reason.startswith("CONFIG_"):
        return "Actualización de configuración rechazada por quórum/integridad; se mantiene última caché válida."
    if decision == "deny":
        return "Solicitud bloqueada y registrada en bitácora firmada con checkpoint al testigo."
    return "Incidente de seguridad registrado en bitácora firmada para revisión del DPO."


def build_incidents(entries_by_node: dict[str, list[dict]], generated_at: str) -> dict:
    """Build Art. 33 LPDPPSO Qro incident log from deny / security-incident entries."""
    incidents: list[dict] = []
    counter = 0

    for node_id in sorted(entries_by_node):
        for entry in entries_by_node[node_id]:
            decision = entry.get("decision")
            if decision not in ("deny", "incident"):
                continue
            counter += 1
            reason = str(entry.get("reason") or entry.get("code") or "SECURITY_DENY")
            incidents.append(
                {
                    "incident_id": f"INC-{node_id.upper()}-{counter:04d}",
                    "ts": entry.get("ts"),
                    "node": node_id,
                    "peer": entry.get("peer"),
                    "tx_id": entry.get("tx_id"),
                    "seq": entry.get("seq"),
                    "decision": decision,
                    "nature": reason,
                    "purpose_code": entry.get("purpose_code"),
                    "affected_data": _affected_data_for(reason, decision),
                    "corrective_actions": _corrective_action_for(reason, decision),
                    "preventive_actions": (
                        "Mantener política deny-by-default, verificación bilateral de bitácoras y revisión periódica por el DPO."
                    ),
                    "lpdppso_ref": "Art. 33 LPDPPSO Qro",
                    "iso_controls": ["A.5.24", "A.8.15"],
                }
            )

    return {
        "schema_version": "1.0",
        "lpdppso_ref": "Art. 33 LPDPPSO Qro",
        "generated_at": generated_at,
        "total_incidents": len(incidents),
        "incidents": incidents,
    }


def build_soa_html(
    verify_report: dict,
    incidents_doc: dict,
    generated_at: str,
) -> str:
    """Render a self-contained, printable HTML Statement of Applicability (ISO 27001:2022 + LPDPPSO Qro)."""
    counts = {"Implementado": 0, "Parcial": 0, "Planificado": 0}
    rows_html: list[str] = []

    for item in SOA_CONTROLS:
        status = item["status"]
        counts[status] = counts.get(status, 0) + 1
        badge_cls = {
            "Implementado": "badge-ok",
            "Parcial": "badge-warn",
            "Planificado": "badge-plan",
        }.get(status, "badge-plan")
        rows_html.append(
            "<tr>"
            f"<td><strong>{html.escape(item['control'])}</strong><br>"
            f"<span class='muted'>{html.escape(item['name'])}</span></td>"
            f"<td><span class='badge {badge_cls}'>{html.escape(status)}</span></td>"
            f"<td>{html.escape(item['mechanism'])}</td>"
            f"<td><code>{html.escape(item['evidence'])}</code></td>"
            f"<td>{html.escape(item['lpdppso'])}</td>"
            "</tr>"
        )

    verify_status = "OK" if verify_report.get("ok") else "ATENCIÓN / FALLO"
    verify_cls = "badge-ok" if verify_report.get("ok") else "badge-fail"
    rec = verify_report.get("reconciliation", {})
    cp = verify_report.get("checkpoints", {})
    total_entries = sum(
        c.get("entries", 0) for c in verify_report.get("chains", {}).values()
    )

    return f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>ARCO — Extracto de Declaración de Aplicabilidad (SoA)</title>
<style>
  body {{ font-family: system-ui, -apple-system, sans-serif; color: #1a1a1a; margin: 24px; line-height: 1.45; }}
  h1, h2 {{ color: #0f2942; margin-bottom: 8px; }}
  .subtitle {{ color: #4a5568; margin-top: 0; }}
  .callout {{ background: #f0f4f8; border-left: 4px solid #0f2942; padding: 12px 16px; margin: 16px 0; }}
  .grid {{ display: flex; flex-wrap: wrap; gap: 12px; margin: 16px 0; }}
  .card {{ border: 1px solid #cbd5e0; border-radius: 6px; padding: 10px 14px; min-width: 170px; background: #fff; }}
  .card strong {{ display: block; font-size: 1.1rem; }}
  table {{ width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 0.9rem; }}
  th, td {{ border: 1px solid #cbd5e0; padding: 8px 10px; text-align: left; vertical-align: top; }}
  th {{ background: #edf2f7; color: #0f2942; }}
  code {{ background: #edf2f7; padding: 1px 4px; border-radius: 3px; font-size: 0.85em; }}
  .muted {{ color: #4a5568; font-size: 0.85em; }}
  .badge {{ display: inline-block; padding: 2px 8px; border-radius: 12px; font-weight: 600; font-size: 0.82em; }}
  .badge-ok {{ background: #c6f6d5; color: #22543d; }}
  .badge-warn {{ background: #fefcbf; color: #744210; }}
  .badge-plan {{ background: #e2e8f0; color: #2d3748; }}
  .badge-fail {{ background: #fed7d7; color: #822727; }}
  footer {{ margin-top: 24px; font-size: 0.82rem; color: #4a5568; border-top: 1px solid #cbd5e0; padding-top: 10px; }}
</style>
</head>
<body>
  <h1>ARCO — Extracto de Declaración de Aplicabilidad (SoA)</h1>
  <p class="subtitle">Arquitectura de Resguardo y Consulta Oficial · Estado de Querétaro · Generado: {html.escape(generated_at)}</p>

  <div class="callout">
    <strong>Alcance normativo (ISO/IEC 27001:2022 cl. 6.1.3 y 9.1):</strong>
    ARCO no reclama certificación ISO de software; el conector <strong>genera evidencia de operación para controles del Anexo A dentro del SGSI de cada dependencia estatal</strong>
    (SEJUVE, Registro Civil, CEA y Secretaría de Finanzas). Ninguna dependencia federal forma parte de la arquitectura.
  </div>

  <div class="grid">
    <div class="card"><span class="muted">Verificación criptográfica</span><span class="badge {verify_cls}">{verify_status}</span></div>
    <div class="card"><span class="muted">Entradas auditadas</span><strong>{total_entries}</strong></div>
    <div class="card"><span class="muted">Transacciones conciliadas</span><strong>{rec.get('transactions', 0)} ({html.escape(str(rec.get('status', 'N/A')))})</strong></div>
    <div class="card"><span class="muted">Checkpoints testigo</span><strong>{cp.get('checked', 0)} ({html.escape(str(cp.get('status', 'N/A')))})</strong></div>
    <div class="card"><span class="muted">Incidentes (Art. 33)</span><strong>{incidents_doc.get('total_incidents', 0)}</strong></div>
    <div class="card"><span class="muted">Controles Anexo A (21)</span><strong>{counts['Implementado']} Imp · {counts['Parcial']} Parc · {counts['Planificado']} Plan</strong></div>
  </div>

  <h2>1. Matriz de Controles ISO/IEC 27001:2022 Anexo A y LPDPPSO Querétaro</h2>
  <table>
    <thead>
      <tr>
        <th>Control Anexo A</th>
        <th>Estado</th>
        <th>Mecanismo en ARCO</th>
        <th>Evidencia en este ZIP</th>
        <th>Fundamento LPDPPSO Qro</th>
      </tr>
    </thead>
    <tbody>
      {"".join(rows_html)}
    </tbody>
  </table>

  <h2>2. Mapeo al Documento de Seguridad (Arts. 29–30 LPDPPSO Qro)</h2>
  <ul>
    <li><strong>Inventario de tratamientos y transferencias:</strong> Catálogo cerrado de predicados (<code>edad_en_rango</code> en Registro Civil, <code>cuenta_activa_en_municipio</code> en CEA; bloqueo por defecto en Finanzas conforme a Arts. 12 y 19 LPDPPSO Qro).</li>
    <li><strong>Monitoreo y revisión:</strong> <code>verify_report.json</code> verifica cadenas SHA-256, firmas Ed25519 por entrada, reconciliación bilateral (<code>tx_id</code> + <code>req_hash</code>) y testigo externo (<code>testigo/checkpoints.jsonl</code>).</li>
    <li><strong>Bitácora de vulneraciones (Art. 33):</strong> Exportada en <code>incidentes.json</code> con fecha, naturaleza, datos afectados y acciones correctivas/preventivas.</li>
  </ul>

  <h2>3. Política de Retención y Purga (Art. 18 LPDPPSO Qro)</h2>
  <p>
    Las bitácoras de ARCO almacenan únicamente metadatos operativos y pseudónimos HMAC-SHA256 con llave local por nodo (cero CURPs y cero valores booleanos de resultado).
    Al concluir el plazo legal de conservación aplicable a cada dependencia, los registros pueden purgarse conforme al calendario documental vigente, a diferencia de una blockchain inmutable.
  </p>

  <h2>4. Declaración de Datos Sintéticos (A.8.33), Cobertura Piloto y Armonización Legal</h2>
  <ul>
    <li><strong>Datos sintéticos (A.8.33):</strong> Este paquete proviene exclusivamente de bases de datos sintéticas generadas para demostración (CURPs con prefijo <code>XX</code>).</li>
    <li><strong>Cobertura piloto (C24):</strong> Registro Civil cubre actas registradas en el Estado de Querétaro; CEA cubre los 17 municipios bajo su operación (San Juan del Río opera con JAPAM y recurre a revisión documental en la fase piloto).</li>
    <li><strong>Armonización legal:</strong> Referencias basadas en la LPDPPSO del Estado de Querétaro (L.S.A. 26/01/2018, ref. 30/09/2021), con cautela respecto a la transición orgánica derivada de la LGPDPPSO federal (DOF 20/03/2025).</li>
  </ul>

  <footer>
    ARCO v{html.escape(ARCO_VERSION)} · Evidencia generada sin dependencias externas · Cero PII / cero llaves privadas incluidas.
  </footer>
</body>
</html>
"""


def export_evidence(
    data_dir: Path | None = None,
    output_path: Path | None = None,
    node_ids: tuple[str, ...] | list[str] | None = None,
    witness_path: Path | None = None,
) -> Path:
    """Build evidencia.zip with manifest, live verification report, audit logs, public keys, SoA, incidents and, if attacks.run wrote it, pentest_report (C28)."""
    base_dir = data_dir if data_dir is not None else config.DATA_DIR
    nodes = tuple(node_ids) if node_ids is not None else config.NODE_IDS
    w_path = witness_path if witness_path is not None else default_witness_path(base_dir)

    generated_at = _utc_now_iso()
    if output_path is None:
        date_tag = datetime.now(UTC).strftime("%Y-%m-%d")
        output_path = base_dir / f"evidencia_{date_tag}.zip"
    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    verify_report = verify.verify_all(
        data_dir=base_dir,
        node_ids=nodes,
        witness_path=w_path,
    )

    payloads: dict[str, bytes] = {}
    entries_by_node: dict[str, list[dict]] = {}

    for node_id in nodes:
        db_path = base_dir / node_id / "audit.db"
        entries = _read_node_audit_entries(db_path)
        entries_by_node[node_id] = entries
        payloads[f"audit_logs/{node_id}.json"] = json.dumps(
            {"node": node_id, "entries": entries},
            indent=2,
            ensure_ascii=False,
        ).encode("utf-8")

        vk = load_public_key(node_id, data_dir=base_dir)
        if vk is not None:
            raw_pub = vk.public_bytes(
                encoding=serialization.Encoding.Raw,
                format=serialization.PublicFormat.Raw,
            )
            payloads[f"audit_logs/{node_id}.pub"] = raw_pub

    if w_path.exists():
        payloads["testigo/checkpoints.jsonl"] = w_path.read_bytes()

    for name in ("pentest_report.json", "pentest_report.html"):  # written by attacks.run (C28, A.8.29)
        report_path = base_dir / name
        if report_path.exists():
            payloads[name] = report_path.read_bytes()

    incidents_doc = build_incidents(entries_by_node, generated_at)
    payloads["incidentes.json"] = json.dumps(
        incidents_doc,
        indent=2,
        ensure_ascii=False,
    ).encode("utf-8")

    payloads["verify_report.json"] = json.dumps(
        verify_report,
        indent=2,
        ensure_ascii=False,
    ).encode("utf-8")

    soa_html = build_soa_html(verify_report, incidents_doc, generated_at)
    payloads["soa_extract.html"] = soa_html.encode("utf-8")

    file_hashes = {
        arcname: {
            "sha256": hashlib.sha256(content).hexdigest(),
            "bytes": len(content),
        }
        for arcname, content in sorted(payloads.items())
    }

    manifest = {
        "arco_version": ARCO_VERSION,
        "generated_at": generated_at,
        "verification_ok": bool(verify_report.get("ok")),
        "nodes": list(nodes),
        "privacy_guarantee": {
            "zero_pii": True,
            "zero_curp": True,
            "zero_result_values": True,
            "zero_private_keys": True,
            "statement": (
                "Este paquete contiene únicamente metadatos firmados, llaves públicas Ed25519 y reportes de cumplimiento; "
                "no incluye CURPs, números de cuenta CEA, resultados booleanos ni llaves privadas."
            ),
        },
        "files": file_hashes,
    }
    manifest_bytes = json.dumps(manifest, indent=2, ensure_ascii=False).encode("utf-8")

    with zipfile.ZipFile(output_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("manifest.json", manifest_bytes)
        for arcname, content in sorted(payloads.items()):
            zf.writestr(arcname, content)

    return output_path


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Export ARCO auditable compliance evidence bundle (evidencia.zip)."
    )
    parser.add_argument("--data-dir", type=Path, default=None, help="Path to ARCO data directory")
    parser.add_argument("--output", type=Path, default=None, help="Output zip file path")
    args = parser.parse_args(argv)

    out = export_evidence(data_dir=args.data_dir, output_path=args.output)
    print(f"Evidence bundle written to {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
