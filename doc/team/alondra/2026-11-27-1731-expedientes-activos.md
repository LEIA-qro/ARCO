# Expedientes ligados a un ciudadano y archivo de aserciones

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, cuenta verificada).
- **Fecha:** 2026-11-27 17:31, Querétaro.
- **Issue / PR:** #15; implementación autorizada, PR pendiente de revisión de Alondra.
- **Archivos previstos:** `node/expedientes.py`, `node/app.py`, `node/client.py`, pruebas de expedientes.

## Qué cambió
SQLite conserva folio, estado, propósito y seudónimo. La API normal y la de demo
bloquean otro ciudadano o un folio cerrado antes del envío y reutilizan la alerta local.

## Decisiones
- `git pull --ff-only` sobre main limpio; base `26984f5`. Revisados AGENTS, WORKPLAN, CONTRIBUTING, blueprint, CI y plantilla.
- Rama exclusiva `protocol/expedientes-activos`; tres commits por comportamiento.
- SQLite separado de la bitácora, transacciones atómicas y HMAC existente; sin otra copia de la CURP.
- El primer uso válido registra un expediente OPEN en la demo. No equivale a comprobar un trámite real ni sustituye #16.
- Conservar el cifrado, JWS y mTLS ya integrados; no modificar schemas ni funciones criptográficas.
- Verificar también el folio en el ataque demo: ese endpoint no debe eludir el vínculo.

## Cómo se probó
`.venv/bin/python -m pytest -q tests/test_expedientes.py`: 5 pasan (persistencia,
concurrencia y rechazos). `.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .`:
sin errores. Solo se instaló kyber-py 1.2.0, ya requerido por main. La suite base
tuvo 3 errores de sockets del sandbox. Repetida con permiso de puertos locales:
`.venv/bin/python -m pytest -q`: 109 pasan, 1 omitida (núcleo Rust no instalado).
Integración: `.venv/bin/python -m pytest -q tests/test_expedientes.py tests/test_flow.py tests/test_rate_limit.py`.
Comprobar rechazo antes del envío en ambos endpoints, alerta, reintento válido y reinicio del nodo.

## Evidencia ISO / ley
Controles previstos A.5.15 y A.8.15: rechazo local y alerta. Sin afirmaciones jurídicas.

## Para el pitch / Q&A
Pendiente de validar: un folio abierto queda ligado a un solo ciudadano y la
evidencia firmada se conserva en el expediente, fuera de la respuesta a la pantalla.

## Pendiente
- Guardar evidencias localmente y comprobar la suite completa tras la integración final.
- Revisar los cambios con Alondra antes de crear PR; no hacer push, PR ni merge en esta etapa.
- #16 mantiene pendiente autenticación y roles; esta tarea no añade interfaces de consulta ni cierre de expedientes.
