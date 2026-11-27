# Límite de consultas y alertas deterministas

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin).
- **Fecha:** 2026-11-27 16:51, Querétaro.
- **Issue / PR:** #14; depende del registro firmado de #13 (PR #34).
- **Archivos:** `node/ratelimit.py`, `node/alerts.py`, `node/app.py`, `node/client.py`, `tests/test_rate_limit.py`, `tests/conftest.py`, `doc/rate-limit.md`.

## Qué cambió
La API local permite como máximo 30 verificaciones por funcionario en una ventana
móvil de una hora. La consulta 31 recibe 429 antes de contactar custodios y queda
en bitácora. Se generan alertas por límite excedido, propósito no autorizado y
código de folio que no coincide.

## Decisiones
- Token bucket con reloj monotónico más tope móvil: un bucket recargable solo permitiría más de 30 consultas espaciadas en una hora.
- Verificación y ataque de demostración comparten cuota; consultar dos custodios cuenta una sola vez.
- Se ignora la identidad enviada por el formulario. Hasta #16 se usa una identidad demo fija del servidor, sin simular autenticación real.
- Los rechazos locales llevan `scope: local` y `direction: local`; no deben conciliarse como transferencias remotas en #17.
- La ventana queda en memoria de una instancia; reinicia al reiniciar el nodo. Varias réplicas necesitan estado compartido.

## Cómo se probó
```sh
.venv/bin/python -m pytest -q
.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .
git diff --check
```
34 pruebas pasan; Ruff sin errores. Se probaron separación de funcionarios,
concurrencia, recuperación de cuota, límite menor en política, intentos de cambiar
la identidad, alertas y ausencia de datos personales en la evidencia de rechazo.

Además se inició `python run_all.py` con un cliente HTTP de comprobación: registro,
hub y cuatro nodos; dos verificaciones exitosas por el proxy del hub; consulta de
Finanzas rechazada; consulta 31 bloqueada y registrada. El lanzador y sus procesos
se detuvieron al terminar. La verificación del flujo usa los stubs de crypto/JWS
actuales; no demuestra todavía el núcleo seguro completo.

## Evidencia ISO / ley
Apoya los controles previstos A.5.15, A.8.15 y A.8.16. La evidencia son el rechazo
en bitácora, el `tx_id` y el evento `incident` del hub. No se afirma certificación.

## Para el pitch / Q&A
Cambiar la identidad en el formulario no evita la cuota. Un intento excedido se
detiene antes de consultar a otra dependencia y deja evidencia del bloqueo.

## Pendiente
- #16: resolver la identidad desde una sesión autenticada y agregar roles/MFA. El estado actual es de un funcionario demo.
- #15: implementar el vínculo folio–ciudadano. Aquí se prueba la alerta ante ese código, sin afirmar que ya exista el vínculo.
- Integrar con #17 los rechazos locales que no tienen contraparte remota.
- Nota creada al sincronizar las reglas nuevas del equipo; el desarrollo había comenzado antes de que se publicara AGENTS.md.
