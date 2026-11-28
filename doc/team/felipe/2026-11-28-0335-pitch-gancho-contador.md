# Pitch: el gancho es solo el contador

- **Persona:** Felipe Pacheco Zamorano (con Claude)
- **Fecha:** 2026-11-28 03:35, Querétaro
- **Issue / PR:** rama `cs/pitch-gancho-a`
- **Archivos:** `web/src/components/pitch/escenas/gancho/gancho-a.tsx`, `web/src/components/pitch/archivo.ts`, `doc/design/pitch/ideas/escenas.json`, `web/src/components/pitch/catalogo.json`

## Qué cambió
`gancho-a` queda elegida y termina en el beat 2: el contador gigante y, a los 5 s, «51,370 cada 5 segundos» (sin el punto medio, con «cada 5 segundos» en azul). Sale lo que venía después (PDF, carpetas, copias y «¿?»); el contador sigue corriendo mientras habla el presentador. Las demás opciones del gancho pasan al archivo del laboratorio (no se borran).

## Decisiones
- Pedido de Felipe, textual: "ponlo el A, pero quítale lo que está después del número, o sea después del beat 2, e inviertes el 51 370 cada 5 segundos, quita el punto, y ponle el resalte en azul".
- El `Pdf` y las piezas de las copias siguen en `gancho/comun.tsx`; no se borraron.

## Cómo se probó
```
cd web && node scripts/pitch-catalogo.mjs && npx tsc --noEmit && npm test && npm run build
```
Captura `?escena=gancho-a&t=9` con la CSP real.

## Evidencia ISO / ley
No aplica. La cifra es la de `doc/pitch-analytics.md` (Fortinet, México 2024).

## Pendiente
- La voz del PDF y de «¿cuántas copias?» ahora cae toda sobre el contador: revisar con Perea si se recorta.
