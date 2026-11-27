# Guía de Q&A de política, legal y seudónimos

- **Persona:** Felipe Pacheco Zamorano (con Claude Code)
- **Fecha:** 2026-11-27 17:17
- **Issue / PR:** sin issue / sin PR (commit local en `doc/qa-politica-legal`, sin push)
- **Archivos:** `doc/qa/politica-legal-seudonimos.md`

## Qué cambió
Solo documentación. Hay una guía de estudio para las preguntas del jurado que le tocan a Felipe (BLUEPRINT §5, "Q&A owners"): 18 preguntas con respuesta hablada, referencia al repo y límite honesto. Al final trae las frases a evitar, 13 discrepancias entre el BLUEPRINT y el código, y 13 preguntas que el repo no contesta. No se tocó código.

## Decisiones
- Todo sale del repo (`main` en `b614d1d`) y cada afirmación lleva archivo y sección o línea. No se citó ninguna ley de memoria ni se buscó en internet.
- Las diferencias entre el BLUEPRINT y el código no se resolvieron: quedan listadas con las dos referencias para que el equipo decida.
- Lo que no tiene respuesta en el repo va en "Sin respuesta en el repo" en lugar de improvisarse.

## Cómo se probó
```
git ls-files | grep -v '^web/'
grep -rn "FOLIO_MISSING\|requires_folio\|FOLIO_SUBJECT\|expedientes" --include="*.py" .
grep -n "ssl\|https\|verify" node/peers.py node/main.py
```
Se leyeron completos `BLUEPRINT.md`, `WORKPLAN.md`, `config/`, `registry/`, `node/`, `common/` (jws, pseudonym, audit, schemas), `hub/app.py`, `doc/mentoria_2026-11-27_150057.md`, `red-team-perea-verdict.md` y las notas de Alondra, Santiago y Pasaye. Los grep confirman que no existen `verify.py`, `evidence/` ni `attacks/`, que `requires_folio` no se usa en `node/policy.py` y que el transporte ya usa mTLS. No se corrió `pytest`: no cambió código.

## Evidencia ISO / ley
No aplica (no cambia el sistema). La guía resume A.5.31 y A.5.34 y los artículos de la LPDPPSO Qro tal como están en BLUEPRINT §4.

## Para el pitch / Q&A
"Nadie pregunta nada por default: cada pregunta permitida es un renglón de una política firmada, y la dependencia que tiene el dato la vuelve a revisar antes de contestar."

## Pendiente
- Alondra: la firma del custodio no es obligatoria con el 2-de-3 actual (D1), y #15 y #16 siguen abiertos (D3, D4). Hay que ajustar la respuesta de BLUEPRINT §1 fila 18 o el quórum.
- Alondra / Perea: el seudónimo de la consulta a CEA sale del número de cuenta y no de la CURP (D5); afecta al rastreador y a la lista de notificación.
- Perea: la frase del pitch sobre detectar el borrado depende de #17 (D7).
- Santiago / Felipe: actualizar la tabla "Qué es real y qué es stub" de `WORKPLAN.md` (D9).
- Con mentores de la STI o jurídico: órgano garante vigente, plazo de conservación, convenio y reglas de operación (H2, H3, H4).
- Releer la guía si entran #15, #16, #17 o #26 antes del pitch: varias discrepancias dejarían de serlo.
