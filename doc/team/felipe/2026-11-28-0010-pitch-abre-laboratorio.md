# /pitch/ abre el laboratorio de escenas

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 00:10
- **Issue / PR:** #19 / (este PR)
- **Archivos:** `web/src/app/pitch/page.tsx`, `web/src/app/pitch/ir-al-laboratorio.tsx`

## Qué cambió
`/pitch/` era un marcador ("Presentación en preparación"). Ahora lleva a `/pitch/laboratorio/`, donde están las 52 escenas candidatas. El enlace "Presentación" de la portada ya llega a algo que se puede ver.

## Decisiones
- Redirección en el cliente con `replace`, para que Atrás no rebote; queda un enlace visible por si el script no corre.
- Es temporal: cuando exista el pitch encadenado, `/pitch/` será ese.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
Tipos sin errores, 282 pruebas, build correcto. Comprobado en el sitio tras desplegar.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
El pitch encadenado con las escenas elegidas, la vista de presentador y las transiciones.
