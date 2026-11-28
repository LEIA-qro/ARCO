# Landing: el mapa del hero más grande en escritorio

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 04:15
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-mapa-grande`)
- **Archivos:** `web/src/components/inicio/inicio.tsx`, `web/src/components/mapa/diorama.tsx`, `web/src/components/mapa/neon/vuelo/{camara-guion.ts,escena-guion.ts,guion-neon.test.ts}`

## Qué cambió
Felipe: al abrir la portada en escritorio el mapa se veía muy chico frente al título y al espacio vacío. Ahora el estado llena casi todo el alto libre: a 1920×1080 pasa de unos 705 px de alto a unos 920 px (+30 %). Las tomas de cerca (consultas, bloqueo, resumen) no cambian de tamaño.

## Decisiones
- Opción nueva del motor compartido, apagada por omisión: `planoGeneral` en `Diorama` (una función del tamaño del display que devuelve cuánto acercar el plano general). La cámara del guion la aplica solo a la toma del estado, con tope 1.22: más cerca, el contorno se saldría de la zona segura. El acceso y el pitch no la usan.
- En la portada vale 1.22 desde 1024 px de ancho y 1 en celular (ahí el mapa ya ocupa la mitad de arriba).
- La zona segura de escritorio crece en vertical (arriba 104 → 88 px, abajo 72 → 28 px): el estado puede acercarse a la cabecera y al borde inferior. No toca el botón "Entrar" ni el rótulo "Simulación".

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # tsc limpio · 431 pruebas (1 nueva) · build ok
node foto-cdp.mjs "http://127.0.0.1:3355/?tema=oscuro" …      # hero a 2560×1440, 1920×1080, 1728×1117, 1440×900, 1366×768 y 390×844
./secciones.sh grande 1920 1080 oscuro                        # resto de secciones
```
- En los cinco tamaños de escritorio el estado queda entero, entre la cabecera y el borde inferior, sin tocar el texto. En 390×844 se ve igual que antes.
- "Qué es ARCO" y "Bloqueo" a 1920×1080 conservan su encuadre.
- Prueba nueva: con el tope, todo el contorno sigue dentro de la zona segura y la toma de zona es idéntica.
- Consola sin errores.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No medí de nuevo el scroll (solo cambia la distancia de una toma) ni comparé byte a byte acceso y pitch (la opción está apagada por omisión).
- Verlo en un monitor real.
- Falta desplegar (sesión principal).
