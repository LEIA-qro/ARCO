# Hub: test de atomicidad del SSE

- **Persona:** Felipe Pacheco Zamorano (agente: Claude Code)
- **Fecha:** 2026-11-27 17:52
- **Issue / PR:** sin issue; sigue al PR #41

## Qué cambió
Dos tests nuevos en `tests/test_hub.py`. No cambia `hub/app.py`.
- `test_sse_event_racing_the_subscription_arrives_exactly_once`: un evento publicado mientras un cliente se conecta llega una sola vez (ni perdido ni duplicado).
- `test_proxy_forwards_the_callers_content_type_as_is`: el proxy reenvía el `content-type` del cliente aunque no sea JSON.

## Por qué
Un validador hizo pruebas de mutación sobre el PR #41: 40 mutaciones, casi todas detectadas, pero dos sobrevivían. Meter un `await` entre suscribir la cola y copiar el historial (evento duplicado o perdido) no rompía ningún test, y era justo el bug que el PR decía corregir. Fijar el `content-type` en JSON tampoco.

## Cómo lo probé
```
pytest -q tests/test_hub.py            → 30 passed
mutación "await entre add y list"      → el test nuevo falla
mutación "list, await, add"            → el test nuevo falla
pytest -q                              → toda la suite en verde
```

## Pendiente
- Ningún test del SSE pasa por ASGI real (`Request.is_disconnected`); se llama al handler directo.
- El test de desconexión no tiene timeout: si esa salida se rompe, el CI se cuelga en vez de fallar.
- El timeout real del cliente hacia SEJUVE (`_upstream_client`) no tiene cobertura.
