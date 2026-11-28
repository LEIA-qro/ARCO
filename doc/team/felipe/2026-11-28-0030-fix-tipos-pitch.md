# Arreglo: `main` no compilaba tras cruzarse #104 (pitch) y #108 (dogfood)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 00:30
- **Issue / PR:** sin issue / este PR
- **Archivos:** `web/src/components/mis-datos/tus-consultas.tsx`, `web/src/components/pitch/piezas/guiones/verificar.ts`

## Qué cambió
#108 añadió dos propiedades obligatorias (`denunciadas` en `TusConsultas` y `folioConsultado` en `VerifyController`) y #104, fusionado casi a la vez, usa esos componentes en el pitch sin pasarlas. Cada PR compilaba solo; juntos, `tsc` y `npm run build` fallaban en `main`.

## Decisiones
- `denunciadas` pasa a ser opcional con un conjunto vacío por defecto: el pitch no denuncia nada.
- El guion del pitch llena `folioConsultado` con el folio cuando ya hay resultado.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 269 pruebas en verde, build correcto.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
El CI no corre `tsc` ni el build de la web en los PR: por eso no lo detectó. Conviene agregarlo.
