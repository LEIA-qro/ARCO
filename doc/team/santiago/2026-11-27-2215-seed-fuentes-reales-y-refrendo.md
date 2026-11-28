# Seed con forma real (Censo 2020) y refrendo en vez de predial

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-27 22:15, Querétaro.
- **Issue / PR:** sin issue; pedido de Santiago.
- **Archivos:** `data/seed.py`, `tests/test_seed.py`, `doc/datos-fuentes.md`; renombre del predicado en `common/schemas.py`, `node/`, `attacks/`, `web/src/` y docs.

## Qué cambió
- El seed sigue inventando personas, pero con edades, sexo y municipios del Censo 2020 de Querétaro. Las cuentas de la CEA solo van a sus 17 municipios (San Juan del Río tiene la JAPAM).
- CURP con la estructura de RENAPO: posición 17 según el año de nacimiento y dígito verificador.
- Finanzas ya no guarda predial (es municipal), sino **refrendo vehicular**: el predicado pasa de `adeudo_predial` a `adeudo_refrendo_vehicular`, y la tabla de Finanzas de `predial` a `refrendo`.

## Decisiones
- Datos reales de personas: no (LPDPPSO, A.8.33, y la guarda de CI rechaza CURPs sin `XX`). Solo estadísticas públicas.
- El nombre del predicado está en `common/schemas.py` (congelado): el cambio es un literal y no cambia ningún formato. Avisar a Alondra y a Felipe.
- En la web solo cambian el literal del predicado y los textos visibles. Los identificadores internos (`unauthorizedPredial`, `id: "predial"`) se quedan para no chocar con el trabajo de Felipe.
- `DEMO_ACTAS` y `DEMO_CUENTAS` no cambian: los usan la web, los ataques y las pruebas.
- El 49.8 % de hombres que se leía en el PDF es de El Marqués; el estatal es 48.8 %.
- El instructivo oficial de la CURP no se pudo bajar (ordenjuridico.gob.mx rechaza la conexión, gobernacion.gob.mx no resuelve). El algoritmo se probó contra el ejemplo publicado.

## Cómo se probó
- `.venv\Scripts\python -m pytest -q`: 226 pasan (5 pruebas nuevas en `test_seed.py`).
- `ruff check --select E9,F63,F7,F82,F401,F811 .`: limpio.
- Web: `npm ci`, `npx tsc --noEmit` sin errores. `npx vitest run`: 239 pasan; fallan 2 de `src/components/mapa/frontera.test.ts`, que también fallan en main sin este cambio (parecen rutas con `\` en Windows).

## Para el pitch / Q&A
"Las personas son inventadas, pero la mezcla de edades, sexo y municipios es la del Censo 2020. Finanzas guarda el refrendo vehicular, que sí es estatal; el predial es municipal." Ver `doc/datos-fuentes.md`.

## Pendiente
- Perea: cambiar "predial" por "refrendo vehicular" en el guion si tiene otra copia, y en el storyboard v3 (`doc/design/pitch/`).
- Felipe: `frontera.test.ts` falla en Windows. Cuando pueda, renombrar `unauthorizedPredial` y `id: "predial"`.
- Citar las reglas de operación reales del programa de SEJUVE en la política (hoy `Reglas de Operación Programa __`).
- Confirmar el artículo exacto del refrendo en la Ley de Hacienda del Estado de Querétaro.
