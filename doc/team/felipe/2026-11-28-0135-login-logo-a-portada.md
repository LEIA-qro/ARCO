# Login: el logo lleva a la portada

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 01:35
- **Issue / PR:** sin issue / este PR
- **Archivos:** `web/src/components/acceso/pantalla.tsx`

## Qué cambió
En `/acceso/`, hacer clic en el logo de ARCO lleva a `/`. Antes no hacía nada y el login no tenía camino a la portada.

## Decisiones
- En escritorio el logo vive dentro del mapa, que es una sección decorativa e inerte: se pone encima un enlace con la misma caja (misma posición y tamaño) en vez de sacar el logo del mapa, para no tocar el motor compartido.
- En móvil el logo de la banda superior se envuelve en el enlace.
- Es la primera parada de Tab, con nombre "ARCO, ir al inicio".

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 282 pruebas en verde, build correcto. Sin ventana (Brave por CDP, CSP real) a 1366×768, 1920×1080 y 390×844: la caja del enlace coincide con la del logo, el clic real lleva a `/`, sin errores de consola.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
Falta desplegar (sesión principal).
