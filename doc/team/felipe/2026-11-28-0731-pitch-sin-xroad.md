# Pitch sin X-Road ni Estonia: «Viabilidad» arranca en el conector

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 07:31
- **Issue / PR:** — / rama `cs/pitch-sin-xroad` (sin PR)
- **Archivos:** `web/src/components/pitch/escenas/piloto/piloto-h.tsx`, `piloto-g.tsx`, `piloto-i.tsx`, `piloto-j.tsx`, `viabilidad.tsx`, `web/src/components/pitch/catalogo.json`, `doc/design/pitch/ideas/escenas.json`

## Qué cambió
- `piloto-h` ya no tiene la parte 1 (país conectado + cifra `>1,345 años laborales` + fuente). Arranca sobre el plano gris a media distancia (Registro Civil a la izquierda, el resto llena el cuadro), baja a Registro Civil, se monta el conector y luego la fila suma SEJUVE, CEA y Finanzas. Glifos, riel y sin punto viajero, igual que antes.
- Beats: `{ dur: 3.8, hold: 3 }` (arranque + conector) y `{ dur: 2.8, hold: 3.6 }` (la fila). 13.2 s en `?auto=1` (antes 15 s).
- Archivadas `piloto-g`, `piloto-i`, `piloto-j`: se quitó la cifra y la fuente; no se rehicieron. `viabilidad.tsx` ya no exporta `ESTONIA`, `FUENTE_ESTONIA` ni `CifraEstonia`; `VOZ_1`/`VOZ_2` sin Estonia.
- `escenas.json`: `se_ve`/`pasa`/`riesgo` de piloto-g…j y la línea de `choques` que nombraba X-Road. Catálogo regenerado.

## Decisiones
- Motivo: Querétaro ya opera X-Road (Roksnet, beta); nombrarlo invita «¿por qué no usan el que ya tenemos?».
- No se tocó `doc/pitch.md` ni `doc/pitch-analytics.md` (son de Perea). Siguen nombrando X-Road/Estonia: él decide el guion.

## Cómo se probó
```
grep -rni "x-road\|xroad\|estonia" web/src        # 0
cd web && npx tsc --noEmit && npm test && npm run build   # 477 tests, build ok
```
Pitch completo en `?auto=1`: 163.6 s (2:43.6) ≤ 3:00. Capturas de piloto-h en t = 0.3, 1.0, 2.2, 8.4, 13 revisadas con la CSP real.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Es viable: corre encima de los sistemas que el estado ya usa, y es modular: cada institución se suma sin detener a las demás.»

## Pendiente
- Perea: quitar X-Road/Estonia del guion (`doc/pitch.md`, beat de viabilidad) si coincide.
