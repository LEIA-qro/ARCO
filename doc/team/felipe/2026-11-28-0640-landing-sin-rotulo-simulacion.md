# Landing: sin el rótulo «Simulación» fijo abajo a la derecha

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 06:40
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-sin-simulacion`)
- **Archivos:** `web/src/components/inicio/inicio.tsx`

## Qué cambió
Felipe pidió quitar el rótulo «Simulación» que flotaba fijo en la esquina inferior derecha de la portada. Se quitó.

## Decisiones
- El aviso de datos sintéticos sigue en el pie de la página («Simulación con datos sintéticos.»), en la escena de valor («Ejemplo · datos de prueba») y en el login: la verdad en pantalla se conserva, solo sale el rótulo flotante.
- No se toca el login ni el pitch, que tienen su propio rótulo.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
node foto-cdp.mjs "http://127.0.0.1:3355/?tema=oscuro" …   # 1920×1080 y 390×844
```
tsc limpio, pruebas en verde, build ok; en las capturas la esquina inferior derecha ya no tiene el rótulo y el pie conserva el aviso.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Falta desplegar (sesión principal).
