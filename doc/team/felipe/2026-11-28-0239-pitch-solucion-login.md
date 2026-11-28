# Pitch: solucion-a abre con el login real de ARCO (sin CAPTCHA) en vez del reveal del logo

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 02:39
- **Issue / PR:** sin issue / rama `cs/pitch-solucion-login` (sobre `cs/login-flujo-real`, PR 133); PR sin abrir
- **Archivos:** `web/src/components/pitch/escenas/acceso-real.tsx` (nuevo), `escenas/solucion/solucion-a.tsx`, `escenas/gancho/gancho-c.tsx`, `doc/design/pitch/ideas/escenas.json`, `web/src/components/pitch/catalogo.json`

## Qué cambió
- `solucion-a` ya no abre con el lockup que entra y se va a la esquina. Abre con la pantalla de acceso real: mapa a la izquierda (SEJUVE pregunta a Registro Civil y vuelve «FIRMADO») y «Entrar a ARCO» a la derecha, sin CAPTCHA.
- El cursor fantasma escribe `sejuve_op01` y una contraseña enmascarada y se queda sobre «Continuar». El clic del presentador es el clic en «Continuar»: el login se va, el lockup se queda donde estaba y sigue la terminal, el comprobante «Sí» y «0 documentos copiados» sin cambios.
- La pieza del login que tenía `gancho-c` pasó a `escenas/acceso-real.tsx` (`LoginReal`) y la usan las dos escenas.
- Del momento «problema» se queda `problema-b` (Barras y columna ARCO 0). No se tocó.

## Decisiones
- CAPTCHA: no hizo falta tocar `components/acceso/`. El formulario solo lo pinta si el servicio trae `captcha`; el servicio del pitch (`SERVICIO_QUIETO`) no lo trae.
- Tecleo: `FormularioAcceso` guarda su estado adentro y no acepta valores por props. Se le escribe fijando el valor del `<input>` real y despachando su evento `input` (lo recibe el `onChange` del producto); los textos salen de `useDiscreto`.
- Foco: el puerto es `inert`, así que el anillo del campo activo se pone desde la escena con las mismas clases de `focus-visible` del producto.
- Escala 2 con columna de 28 rem (la página a 960×540 px): etiquetas a 28 px, título a 64 px. A la derecha el relleno es de 48 px para que el formulario acabe en la zona segura.
- Mapa: `MapaPitch` (guion 4.9 s → 8.7 s atado al beat 0), no `MapaAcceso`, que corre con su propio reloj. Sin la bruma del tema: el mapa queda oscuro en los dos temas, con lockup y rótulo claros encima.
- No se muestra el paso del código TOTP: dejaba una pantalla sin resolver durante la voz. El clic lleva directo a la analogía.
- Tiempos: beat 0 de 1.2 s a 4.0 s (cabe bajo «Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial»); beat 1 de 2.4 s a 2.9 s. En `?auto=1` la escena pasa de 21.3 s a 23.5 s.
- `escenas.json`: solo cambió `se_ve` de `solucion-a` (el `tipo` sigue `hibrida`) y se regeneró el catálogo.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
node scripts/pitch-catalogo.mjs
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3392
node <scratchpad>/pitch/foto-escena.mjs 3392 solucion-a <t> <salida.png> <cdp> [1366 768] [ms] [tema=claro]
```
- `tsc`, `npm test` y `npm run build` en verde.
- 19 capturas de `solucion-a` sin errores de consola ni de CSP: 10 instantes a 1920×1080, 3 a 1366×768, 3 en tema claro, 2 con `movimiento=reducido`, 1 con `zonas=1`.
- Dos capturas del mismo `?t=4.0` salen idénticas byte a byte.
- `gancho-c` en `t=0.4` y `t=8`: idénticas byte a byte antes y después de extraer la pieza.
- Detector de Impeccable sobre los tres archivos: sin hallazgos.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Esto que ven es la pantalla de acceso de ARCO, con una cuenta de prueba de SEJUVE.» En pantalla dice «Simulación · datos de prueba».

## Pendiente
- No se vio corriendo en vivo ni con `?auto=1` (solo cuadros congelados con `?t=`); falta revisar el ritmo del tecleo y la vuelta atrás (←) con el clicker.
- Los puntos de la contraseña salen chicos (es el `<input type="password">` real).
- Abrir el PR cuando entre el 133.
