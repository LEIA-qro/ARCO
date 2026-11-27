# Esqueleto funcional, plan de trabajo e issues asignados

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 16:00
- **Issue / PR:** #11–#26 / #27, #28
- **Archivos:** `common/`, `node/`, `hub/app.py`, `config/`, `data/seed.py`, `run_all.py`, `tests/`, `WORKPLAN.md`

## Qué cambió
El flujo completo corre con `python run_all.py`: SEJUVE → Registro Civil / CEA / Finanzas → hub (SSE) → UI. El cifrado, las firmas, el mTLS y el registro firmado quedaron como stubs con su firma final de función, para que cada persona reemplace su pieza sin bloquear a nadie. Se crearon 16 issues con dueño (#11–#26). El hub pasó al puerto 8787, porque 8080 lo ocupa Open WebUI en el escritorio de Santiago.

## Decisiones
- Contratos congelados en `common/schemas.py` con `extra="forbid"` y patrones estrictos (C30).
- "No encontrado" responde el mismo `false` que un predicado falso: no hay oráculo de existencia (C29).
- `req_hash` se calcula sobre el sobre, nunca sobre el texto en claro (C8); `subject_commit` amarra la respuesta al ciudadano (C20).
- Eventos al hub sin esperar respuesta: si el hub se cae, la verificación sigue (C7).
- `run_all.py` revisa los 9 puertos antes de arrancar.

## Cómo se probó
```
pytest -q
python run_all.py
```
12 tests en verde. Con sockets reales: elegible → permitido, fuera de rango → `false`, ataque a Finanzas → `POLICY_NO_PURPOSE` registrado en las dos bitácoras, inyección en el CURP → 422, y 18 eventos SSE recibidos.

## Evidencia ISO / ley
A.8.28 (validación de entradas), A.8.3 (BD de solo lectura), A.8.15 (bitácora encadenada), A.8.33 (datos sintéticos, CURPs `XX…`). Art. 19 LPDPPSO Qro: cada custodio recibe solo los campos de su predicado (`SUBJECT_FIELDS_NOT_ALLOWED`).

## Para el pitch / Q&A
"Si preguntan por un CURP que no existe, el sistema responde lo mismo que si la persona no cumple: no se puede usar para averiguar quién está registrado."

## Pendiente
Reemplazar los stubs: crypto (#11, #29), JWS (#12), registro firmado (#13), mTLS (#20).
