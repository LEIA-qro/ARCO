# Fallos de login incluidos en la evidencia

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, identidad verificada previamente).
- **Fecha:** 2026-11-27 20:33, Querétaro.
- **Issue / PR:** fix de #16; sin PR por indicación de Alondra.
- **Archivos:** `node/app.py`, `tests/test_login_incidents.py`.

## Qué cambió
Los rechazos de autenticación ahora se clasifican como incidentes para que
el exportador existente los incluya en `incidentes.json`.

## Decisiones
- `git pull --ff-only origin main` antes de implementar; base `85f367f`.
- Rama `fix/login-incidents` en un worktree limpio; conservar el borrador previo de reset aparte.
- Solo cambiar la clasificación de nuevos fallos; accesos exitosos siguen como `auth`.
- Sin cambios a contratos, exportador, schemas, frontend ni controles de bloqueo/MFA.

## Cómo se probó
`../hackaton-cripto-2026/.venv/bin/python -m pytest -q tests/test_login_incidents.py`
Antes del fix: 2 fallos; ambos casos registraban `auth`, no `incident`.

`../hackaton-cripto-2026/.venv/bin/python -m pytest -q`
Después: 168 passed, 1 skipped (núcleo Rust opcional no instalado).
Los dos casos nuevos cubren usuario conocido/desconocido, seis rechazos, recuperación
tras 300 s, ZIP con seis incidentes, verificación de bitácora OK y ausencia de credenciales.
Se ajustó la comprobación de privacidad para leer bytes: el ZIP contiene llaves públicas binarias.

`../hackaton-cripto-2026/.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .`
All checks passed. `git diff --check`: sin errores.

Verificación conjunta en copia temporal (sin merge): `python -m pytest -q -p no:cacheprovider`
con los archivos de ambos fixes: 192 passed, 1 skipped; Ruff también limpio.

## Evidencia ISO / ley
A.8.5 y A.8.15: los fallos de autenticación quedan en bitácora firmada y evidencia.

## Para el pitch / Q&A
La evidencia incluye los intentos fallidos y bloqueos de autenticación sin credenciales.

## Pendiente
Alondra autorizó push, PR y squash merge si todo el CI pasa y no hay conflictos.
Antes del PR: `git pull --no-rebase --no-edit origin main` integró `d1c72b5` (#67)
sin conflictos; añade sesión web real y bearer, sin cambiar el contrato de login.
Se repitieron pytest (168 passed, 1 skipped), Ruff y `git diff --check`: correctos.
Comprobar otra vez main y CI antes del merge. Los registros históricos no se reescriben;
el fix clasifica los nuevos eventos. No se modificó el exportador de Perea.
