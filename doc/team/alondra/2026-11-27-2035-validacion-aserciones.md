# Validación de respuestas antes de archivar aserciones

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, identidad verificada previamente).
- **Fecha:** 2026-11-27 20:35, Querétaro.
- **Issue / PR:** fix de protocolo relacionado con #15; sin PR por indicación de Alondra.
- **Archivos previstos:** `node/client.py`, `tests/test_assertion_validation.py`.

## Qué cambió
El solicitante comprueba vigencia, propósito, sobre y correspondencia de la respuesta
antes de archivar. Los rechazos generan un error controlado y un incidente sin datos sensibles.

## Decisiones
- `git pull --ff-only origin main` antes del segundo fix; base `85f367f`.
- Rama independiente `fix/assertion-validation`, sin incluir el fix de login ni el borrador de reset.
- BLUEPRINT §2.Q2/Q4/Q6: aserciones válidas hasta 600 s; tolerancia de reloj de 30 s.
- Mantener los contratos congelados y funciones criptográficas; validar del lado solicitante.
- Rechazos con HTTP 502 genérico y bitácora/evento de incidente usando códigos existentes.
- Comprobar además emisor/destinatario del sobre, correlación, compromiso de sujeto y tipos estrictos.
- Los rechazos válidos conservan el contrato `Deny` sin añadir `exp`; se comprueban `iat` y `tx_id`.

## Cómo se probó
`../hackaton-cripto-2026/.venv/bin/python -m pytest -q tests/test_assertion_validation.py -k invalid_signed --tb=short`
Antes del fix: 13 failed, 5 deselected. Siete respuestas inválidas se aceptaban con 200
(expiración, reloj futuro, TTL y finalidad); las otras seis producían 500 sin incidente.

`../hackaton-cripto-2026/.venv/bin/python -m pytest -q tests/test_assertion_validation.py tests/test_flow.py tests/test_expedientes.py --tb=short`
Tras el fix: 35 passed; después se añadieron casos de sobre ilegible y contrato de rechazo.

`../hackaton-cripto-2026/.venv/bin/python -m pytest -q`
190 passed, 1 skipped (Rust opcional no instalado). Las 24 regresiones nuevas cubren
vigencia/TTL, tolerancia de reloj, finalidad, correlación, firma, sobre, compromiso de sujeto,
rechazos sin `exp`, no archivar ni emitir allow al rechazar y ausencia de datos sensibles.

`../hackaton-cripto-2026/.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .`
All checks passed. `git diff --check`: sin errores.

Verificación conjunta en copia temporal de `git archive HEAD`, añadiendo los tres archivos
del fix de login: `python -m pytest -q -p no:cacheprovider` → 192 passed, 1 skipped.
`ruff check --select E9,F63,F7,F82,F401,F811 .` → All checks passed. No se hizo merge.

## Evidencia ISO / ley
A.8.15 y A.8.24: verificar vigencia y finalidad antes de usar o archivar la prueba firmada.

## Para el pitch / Q&A
Una firma válida también debe corresponder a la solicitud, propósito y periodo de uso.

## Pendiente
Alondra autorizó push, PR y squash merge si todo el CI pasa y no hay conflictos.
Antes del PR: `git pull --no-rebase --no-edit origin main` incorporó #67 y después
`ad5029c` (#68, fix de login ya mergeado), sin conflictos ni reescritura de historial.
Se repitieron pytest (192 passed, 1 skipped), Ruff y `git diff --check`: correctos.
Comprobar otra vez main y CI antes del merge; verificación conjunta completada.
Las pruebas usan nodos en proceso y datos temporales: no se intervino la demo.
Una respuesta inválida puede dar discrepancia bilateral frente al allow del custodio;
el incidente conserva esa evidencia, sin alterar el verificador de Perea.
