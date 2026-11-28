# Un custodio caído ya no tumba la verificación

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-28 07:21, Querétaro.
- **Issue / PR:** BLUEPRINT §1 fila 16 ("nunca peor que hoy"); lo encontré al preparar el Q&A del jurado.
- **Archivos:** `node/client.py`, `verify.py`, `web/src/lib/arco/types.ts`, `web/src/components/panel/lib/api.ts`, pruebas en `tests/test_flow.py`, `tests/test_audit_verify.py`, `web/src/components/panel/lib/api.test.ts`; `doc/qa/politica-legal-seudonimos.md` (pregunta 6).

## Qué estaba mal
Si la CEA o el Registro Civil no contestaban, `peers.post` lanzaba `httpx.HTTPError`, `/api/verify` no lo atrapaba y la respuesta era un 500. Se perdía también la respuesta del otro custodio y la web marcaba los dos como "no respondió". El guion promete "nunca peor que hoy".

## Qué cambió
- **Nodo:** `query_custodian` atrapa el error de ese custodio, deja en la bitácora `direction: in, decision: unavailable` con `CUSTODIAN_UNAVAILABLE` (caído o 5 s sin respuesta) o `CUSTODIAN_ERROR` (error HTTP), y regresa `{"status": "unavailable", "reason", "tx_id"}`. El otro custodio sigue normal.
- **`verify.py`:** si el solicitante registró `unavailable` y el custodio no tiene la entrada, no es `MISSING_CUSTODIAN_LOG`. Si el custodio sí la tiene, sigue siendo `DECISION_MISMATCH`.
- **Web:** `CustodianUnavailable` en los tipos y `fromResult` lo mapea a "no respondió" (la vista ya existía). Antes, un estado desconocido se leía como `allow` y tronaba.
- Sin evento al hub: no es un incidente de seguridad y no debe salir como "bloqueado".

## Cómo se probó
- `.venv\Scripts\python -m pytest -q`: 358 pasan, 8 omitidas.
- `cd web; npx tsc --noEmit`: sin errores. `npx vitest run src/components/panel`: 64 pasan.

## Pendiente
- El nodo espera hasta 5 s por custodio, uno tras otro; con los dos colgados se acerca al corte de 10 s del hub.
- Avisar a Felipe: tocó `types.ts` y `panel/lib/api.ts` (`fromResult` ahora se exporta).
