# Pitch: «valor» sin «licencias» ni «nube»

- **Persona:** Felipe Pacheco Zamorano (con Claude)
- **Fecha:** 2026-11-28 04:20, Querétaro
- **Issue / PR:** rama `cs/pitch-valor-sin-nube`
- **Archivos:** `web/src/components/pitch/escenas/valor/valor-{a,b,c,f}.tsx`, `doc/design/pitch/ideas/escenas.json`, `web/src/components/pitch/catalogo.json`

## Qué cambió
Se va a quitar del guion «cero licencias, cero nube» (la demo pública corre en la nube), así que sale de todas las animaciones de «valor»:
- `valor-b`: fuera las tarjetas «0 licencias» y «0 nube»; queda el conteo a USD 2.76 M (ahora «La cifra sola», un beat).
- `valor-f`: la columna «Contiene gasto» dice «0 copias que almacenar y resguardar» (ahora «2.76 M frente a 0 copias»).
- `valor-a` y `valor-c`: solo cambian las notas del presentador.

## Cómo se probó
```
cd web && node scripts/pitch-catalogo.mjs && npx tsc --noEmit && npm test && npm run build   # 430 pruebas
```
Capturas de `valor-b` y `valor-f` con la CSP real.

## Evidencia ISO / ley
No aplica. La cifra USD 2.76 M es la de `doc/pitch-analytics.md` (IBM 2024).

## Pendiente
- Perea: quitar «cero licencias, cero nube» de `doc/pitch.md` (sección Valor y Q&A).
