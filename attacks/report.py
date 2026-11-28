"""pentest_report.json + .html: one entry per attack (C28, BLUEPRINT §3/§4, A.8.29).

Each entry carries attack, time, expected, observed, pass/fail and the audit log entries
that recorded it. Log fields are whitelisted: metadata and pseudonyms only, never a CURP
or a result value (C8, C23). Written into data/ so evidence/export.py (#18) packs it.
No external dependencies: the HTML is printable, inline CSS, no CDN.
"""
from __future__ import annotations

import html
import json
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path

from common.util import now

VERSION = 1

# Only audit fields that carry metadata (never "curp", "cuenta_cea", "subject",
# "subject_salt", "result": those are FORBIDDEN_AUDIT_KEYS in evidence/export.py).
PUBLIC_LOG_FIELDS = frozenset({
    "ts", "node", "seq", "hash", "sig", "direction", "scope", "decision", "reason", "peer",
    "tx_id", "req_hash", "purpose_code", "policy_id", "officer_ref", "subject_pseudonym",
    "predicates", "alert", "assertion_hash",
})


def iso_local(t: int | None = None) -> str:
    return datetime.fromtimestamp(now() if t is None else t).astimezone().isoformat(timespec="seconds")


def public_log_entry(entry: dict) -> dict:
    """Whitelist an audit entry so nothing sensitive can leak into the report."""
    return {key: entry[key] for key in PUBLIC_LOG_FIELDS if key in entry}


@dataclass
class Report:
    out_dir: Path
    entries: list[dict] = field(default_factory=list)

    def add(self, attack_id: str, name: str, *, expected: str, observed: str,
            passed: bool, priority: str = "must", log_entries: list[dict] | None = None,
            detail: dict | None = None) -> dict:
        entry = {"id": attack_id, "name": name, "priority": priority,
                 "time": iso_local(), "expected": expected, "observed": observed,
                 "pass": passed,
                 "log_entries": [public_log_entry(e) for e in (log_entries or [])]}
        if detail:
            entry["detail"] = detail
        self.entries.append(entry)
        return entry

    def save(self) -> dict[str, Path]:
        self.out_dir.mkdir(parents=True, exist_ok=True)
        doc = {"version": VERSION, "tool": "python -m attacks.run",
               "generated_at": iso_local(), "attacks": self.entries}
        paths: dict[str, Path] = {}
        for suffix, payload in (("json", json.dumps(doc, ensure_ascii=False, indent=2).encode()),
                                ("html", render_html(doc).encode())):
            path = self.out_dir / f"pentest_report.{suffix}"
            path.write_bytes(payload)
            paths[suffix] = path
        return paths


def render_html(doc: dict) -> str:
    rows = []
    for attack in doc["attacks"]:
        badge = "ok" if attack["pass"] else "FALLO"
        logs = "".join(
            f"<tr><td>{html.escape(str(e.get('node', '')))}</td>"
            f"<td>{html.escape(str(e.get('seq', '')))}</td>"
            f"<td>{html.escape(str(e.get('decision', e.get('reason', ''))))}</td>"
            f"<td><code>{html.escape(str(e.get('reason', '')))}</code></td>"
            f"<td><code>{html.escape(str(e.get('tx_id', '')))}</code></td></tr>"
            for e in attack["log_entries"]) or "<tr><td colspan=5>—</td></tr>"
        rows.append(f"""
  <section>
   <h2>{html.escape(attack['name'])} <span class="{'ok' if attack['pass'] else 'bad'}">{badge}</span></h2>
   <p><b>Ataque:</b> <code>{html.escape(attack['id'])}</code> · <b>Hora:</b> {html.escape(attack['time'])}
      · <b>Prioridad:</b> {html.escape(attack['priority'])}</p>
   <p><b>Esperado:</b> {html.escape(attack['expected'])}</p>
   <p><b>Observado:</b> {html.escape(attack['observed'])}</p>
   <h3>Entradas de bitácora que lo registran</h3>
   <table><tr><th>nodo</th><th>seq</th><th>decisión</th><th>motivo</th><th>tx_id</th></tr>{logs}</table>
  </section>""")
    return f"""<!doctype html><html lang="es"><head><meta charset="utf-8">
<title>ARCO · Reporte de pruebas de intrusión (C28)</title>
<style>
 body{{font:14px/1.5 system-ui,sans-serif;max-width:60em;margin:2em auto;padding:0 1em;color:#111}}
 h1{{font-size:1.4em}} h2{{font-size:1.1em;margin:.6em 0 .2em}} h3{{font-size:.95em;margin:.8em 0 .2em}}
 table{{border-collapse:collapse;width:100%;font-size:.9em}}
 th,td{{border:1px solid #bbb;padding:2px 6px;text-align:left}}
 code{{font-size:.9em;word-break:break-all}}
 .ok{{color:#0a7a0a;font-weight:bold}} .bad{{color:#b00020;font-weight:bold}}
 section{{border:1px solid #ccc;border-radius:6px;padding:0 1em 1em;margin:1em 0}}
 footer{{color:#555;font-size:.85em;margin-top:2em}}
</style></head><body>
<h1>ARCO · Reporte de pruebas de intrusión</h1>
<p>Generado {html.escape(doc['generated_at'])} con <code>{html.escape(doc['tool'])}</code>.
Ataques guionizados contra la demo viva; cada uno deja entrada en la bitácora del nodo.
Datos exclusivamente sintéticos (CURPs que empiezan con <code>XX</code>).</p>
{''.join(rows)}
<footer>ARCO · evidencia A.8.29 / art. 33 LPDPPSO Qro · este archivo entra a evidencia.zip (#18)</footer>
</body></html>"""
