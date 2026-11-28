# Pitch: el cierre en «Mis datos» es una tarjeta que se despliega y lleva al formulario real de denuncia

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 06:01
- **Issue / PR:** sin issue / rama `cs/pitch-misdatos-denuncia` (sin PR; base `cs/pitch-vista`)
- **Archivos:** `web/src/components/pitch/escenas/panel-real/mis-datos.tsx`, `panel-real/index.ts`, `web/src/components/pitch/escenas/consulta/consulta-g.tsx` (solo los beats 6 y 7)

## Qué cambió
- Beat 6 (2.6 s + 1.6 de espera): `/mis-datos/` con un perfil (glifo de persona + CURP `XX····A1`) y una sola tarjeta, la del intento bloqueado. El cursor la despliega en su sitio y aparece «Denunciar esta consulta».
- Beat 7 (1.2 s + 1.5): clic en el botón y la página pasa al formulario real de denuncia («Denunciar esta consulta», la consulta denunciada, «¿Por qué la denuncias?»), sin llenar ni enviar.
- Fuera el segundo cuadro del detalle. Los ~6.9 s del cierre y los 54.8 s de la escena no cambian.

## Decisiones
- Retoque 06:10: la fecha de la tarjeta va en una pastilla (fondo `muted`, totalmente redondeada) con un reloj (`Clock`) a la izquierda. La pastilla son clases sobre el `<time>` real y el reloj es un injerto; solo en la tarjeta, no en la ficha del formulario. La tarjeta abierta termina en y≈971 del lienzo (margen seguro 984).
- No es 1:1 con el producto (autorizado por Felipe) y el producto no se toca. Reales: `MarcoMisDatos`, `TusConsultas` (la fila) y `FormularioDenuncia` (la pantalla a la que lleva ese botón en el producto). Del pitch, injertados con portales dentro de los nodos reales: el glifo del perfil y el desplegable con el botón (`Button` + `BOTON_PRINCIPAL` + `T.denunciar` del producto). En el producto la fila no se despliega: abre el detalle y el botón vive ahí.
- Sin nombre en el perfil: los datos simulados no traen uno; solo glifo + CURP.
- El desplegable escribe `height` por ref con el reloj del pitch (excepción a «no animes height»): es un nodo chico y así es determinista y reversible.
- Escala 2.3 (la frase de la tarjeta queda en 39 px, el botón igual) para que la tarjeta abierta quepa en el margen seguro.
- El servidor de capturas fue en el 3391: el 3393 lo tenía ocupado otro proceso que no era mío y no lo toqué.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
node <scratchpad>/pitch/foto-escena.mjs 3391 consulta-g <t> <salida.png> 29156
```
tsc sin errores; 442 pruebas pasan; build bien. Capturas sin errores de consola ni de CSP: cerrada (48.9), desplegándose (49.4–50.0 cada 0.2), con el botón (51.5), el clic (52.55), el cruce (52.9) y el formulario (54) a 1920×1080; 1366×768; tema claro; movimiento reducido. En `<scratchpad>/pitch/misdatos-denuncia/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
Si preguntan: en el producto la consulta se abre en su detalle y ahí está «Denunciar esta consulta»; el formulario que se ve es el real.

## Pendiente
- No se vio en movimiento en un navegador con ventana.
- Los selectores de los injertos dependen de la estructura de `TusConsultas` y `MarcoMisDatos`.
