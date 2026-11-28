# Evidencia ISO/LPDPPSO, analítica/pitch y auditoría documental pre-entrega

- **Persona:** Diego Perea (DS3)
- **Fecha:** 2026-11-27 22:55
- **Issues / PRs:** #18 (PR #48), #19 (PRs #46, #53, #54, #59, #65), auditoría documental (`docs/audit-pre-entrega`)
- **Archivos:** `evidence/export.py`, `doc/pitch.md`, `doc/pitch-analytics.md`, `WORKPLAN.md`, `web/STACK.md`, `BLUEPRINT.md`, `CONTRIBUTING.md`, `doc/registry.md`, `doc/rate-limit.md`, `doc/qa/red-team-perea-*.md`, `doc/mentoria_2026-11-27_150057.md`, `doc/design/veredicto/*.md`, `doc/brand/final/README.md`

## Qué cambió
- **Exportador de evidencia (`#18`, PR #48 + actualización SoA):** `evidence/export.py` genera `evidencia.zip` determinista con `soa_extract.html`, `incidentes.json` (Art. 33 LPDPPSO Qro), `verify_report.json`, `audit_logs/`, `testigo/checkpoints.jsonl`, `pentest_report.*` (integrado vía PR #61) y `manifest.json` SHA-256. En la auditoría pre-entrega se actualizó `SOA_CONTROLS` para reflejar como `Implementado` los controles ya activos en `main` (`A.5.3`, `A.5.14`, `A.5.15`, `A.5.17/A.8.5`, `A.8.16`, `A.8.20/A.8.22`, `A.8.24`, `A.8.26`).
- **Pitch y analítica (`#19`, PRs #46, #53, #59, #65):** Guion esqueleto en `doc/pitch.md` (v4.0) y cifras verificadas en `doc/pitch-analytics.md`; agregado recordatorio en `doc/pitch.md` para recortar a ≤395 palabras y consolidar con la presentación `/pitch` de Felipe.
- **Auditoría documental y legal pre-entrega:** Sincronizados `WORKPLAN.md`, `web/STACK.md`, `BLUEPRINT.md` (layout real, `run_all.py`, llaves locales demo honestas, Art. 34 con recálculo HMAC no invertible, siglas `LPDPPSO Qro`), `CONTRIBUTING.md`, `doc/registry.md`, `doc/rate-limit.md`, `doc/qa/politica-legal-seudonimos.md`, `doc/pitch-analytics.md` y `doc/brand/final/README.md`. Movidos `red-team-perea-*.md` de raíz a `doc/qa/` y sanitizadas rutas locales/notas internas en `doc/mentoria_2026-11-27_150057.md` y `doc/design/veredicto/`. `common/pseudonym.py` restringe `hmac.key` a `0o600` en POSIX. `doc/COMPILADO.md` se omite del PR para regenerarlo con `doc/team/combinar.py` justo antes de la entrega final.

## Cómo se probó
```bash
python doc/team/combinar.py
pytest -q tests/test_evidence.py
```

## Pendiente
- Auditoría Legal & Compliance (actualizar `doc/qa/politica-legal-seudonimos.md`, verificar Arts. 12/19/33 y Anexo A).
- Consolidar y recortar `doc/pitch.md` junto con Felipe para alinear con `/pitch`.
