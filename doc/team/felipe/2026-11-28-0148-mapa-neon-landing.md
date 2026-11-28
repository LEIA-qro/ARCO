# Landing sobre la maqueta neon: velos de contraste para tema claro

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 01:48
- **Issue / PR:** sin issue / sin PR (rama `cs/mapa-neon-landing`, sobre `cs/mapa-neon`)
- **Archivos:** `web/src/components/inicio/inicio.tsx`

## Qué cambió
La landing ya pintaba con el motor neon (rama `cs/mapa-neon`). En oscuro quedó bien sin tocar nada. En claro se veía mal: los degradados `from-background` (blanco) caían sobre la maqueta, que es oscura en los dos temas, y dejaban una banda gris ancha. Ahora los velos oscuros solo aplican en `dark:` y en claro hay un velo propio, sólido bajo el texto, que se desvanece en curva (`veloClaro`). El rótulo "Simulación" en escritorio usa `text-white/55` porque siempre cae sobre la maqueta.

## Decisiones
- No toqué `zonaSegura`, `SECCIONES`, `Cabecera` ni `momentos.tsx`: los encuadres ya caen bien en 1920, 1366 y 390, y el PR 118 cambia esos archivos.
- Velo claro con 6 paradas `color-mix` (alfa 100/86/60/32/12/0) en lugar de un `from/via/to` lineal, para que la banda gris sea angosta.
- Se descartó un corte duro (velo sólido con borde) porque dejaba la maqueta como un rectángulo pegado.
- Única línea en común con el PR 118: la del `<p>` "Simulación" (él cambia `z-10` a `z-[1]`; yo agrego `lg:text-white/55`). El conflicto se resuelve quedándose con los dos cambios.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I …/scratchpad/pitch/servir-csp.py web/out 3382
…/scratchpad/neon/landing/fotos.sh v3 claro ; …/fotos.sh v3 oscuro
```
48 archivos y 387 pruebas pasan, y el build sale bien. Saqué capturas de las 5 secciones en 1920×1080, 1366×768 y 390×844, en oscuro y en claro, y también con movimiento reducido emulado (inicio y bloqueo). No hubo errores de consola ni de CSP.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
La página de inicio y el acceso usan la misma maqueta de Querétaro. Al pulsar "Entrar" se sigue viendo el mismo mapa.

## Pendiente
- Cuando entre el PR 118, revisar en claro sus secciones de ancho completo (`CONTENIDO`), que ponen una banda del 93 % de `--background` encima del mapa.
- Falta probar el scroll real con ventana y en un teléfono físico.
