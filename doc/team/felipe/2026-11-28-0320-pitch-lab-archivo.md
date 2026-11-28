# Laboratorio de pitch: archivo de opciones descartadas

- **Persona:** Felipe Pacheco Zamorano (con Claude)
- **Fecha:** 2026-11-28 03:20, Querétaro
- **Issue / PR:** rama `cs/pitch-lab-archivo`
- **Archivos:** `web/src/components/pitch/archivo.ts` (nuevo), `web/src/components/pitch/laboratorio/laboratorio.tsx`

## Qué cambió
La galería del laboratorio muestra solo las opciones que siguen compitiendo (30). Las 17 descartadas pasan a una sección plegable «Archivo» al final: no se borra ninguna animación, todas siguen abriendo con `?escena=<id>`. Las elegidas llevan la marca «elegida».

## Decisiones (de Felipe)
- Problema: se queda `problema-b` (barras y columna). Solución: `solucion-a` (login real).
- El mapa solo va en el login y en el piloto: al archivo las demás escenas con mapa (`gancho-b`, `consulta-a/b/d`, `bloqueo-b/f`, `valor-c`, `cierre-c`).
- Dentro de una escena, ↑/↓ recorre solo su grupo (vigentes o archivo).
- Para devolver una opción a la lista: quitar su id de `ARCHIVADAS` en `archivo.ts`.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build   # 433 pruebas
```
Captura de la galería servida con la CSP real.

## Evidencia ISO / ley
No aplica.

## Pendiente
- Archivar «Demo 1» y «Demo 2» cuando entre la demo única; decidir gancho, valor, piloto y cierre.
