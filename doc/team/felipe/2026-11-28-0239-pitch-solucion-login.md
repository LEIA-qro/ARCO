# Pitch: solucion-a es el login real de ARCO de principio a fin (sin CAPTCHA, sin analogía en pantalla)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 02:39 (segunda vuelta 03:20)
- **Issue / PR:** sin issue / rama `cs/pitch-solucion-login` (con `origin/main` fusionado); PR sin abrir
- **Archivos:** `web/src/components/pitch/escenas/acceso-real.tsx` (nuevo), `escenas/solucion/solucion-a.tsx`, `escenas/gancho/gancho-c.tsx`, `doc/design/pitch/ideas/escenas.json`, `web/src/components/pitch/catalogo.json`

## Qué cambió
- `solucion-a` es la pantalla de acceso real y nada más: se fueron el lockup que entraba, la tarjeta, la terminal, «aprobado», el comprobante «Sí» y «0 documentos copiados». La analogía de la terminal solo se dice.
- Proporción del producto: la página a 1440×810 px agrandada ×1.333. Mapa 2/3 (1280 px), panel 1/3 (640 px), pestañas «Acceso / Demo», lockup, «Simulación» y crédito donde los pone la página. Sin CAPTCHA.
- Tres beats: (0) login vacío y el mapa baja del estado a la capital; (1) la cámara se acerca ×1.5 al formulario, el cursor escribe `sejuve_op01` y la contraseña y se queda sobre «Continuar»; (2) el clic del presentador es el de «Continuar»: paso del código, seis dígitos, «Verificando…», la cámara vuelve al plano completo y el mapa corre Registro Civil y CEA hasta que los dos quedan en verde.
- `gancho-c` usa la misma pieza (`LoginReal`) en su composición de antes (`fiel={false}`): no cambió.
- Del momento «problema» se queda `problema-b` (Barras y columna ARCO 0). No se tocó.

## Decisiones
- No se monta `PantallaAcceso`: su layout depende de la ventana (`dvh`, `vw`/`vh`, cortes `md:`/`xl:`), lee la URL de la página, usa el servicio simulado (con CAPTCHA) y su mapa corre con reloj propio. Se replican sus clases de layout con los `clamp` resueltos para 1440×810.
- CAPTCHA: el formulario solo lo pinta si el servicio trae `captcha`; el del pitch no lo trae. `components/acceso/` no se tocó.
- Tecleo: se fija el valor del `<input>` real y se despacha su evento `input`. Cambio de paso: se remonta el formulario en sus estados de revisión (`codigo`, `validando`), tapado con un apagón de 0.4 s; así ← lo regresa y `?t=` es determinista.
- Tras el clic no se inventa nada: es lo que hace el producto (paso 2 y «Verificando…»). El servicio nunca contesta, así que se queda ahí.
- Cámara: el texto del panel a proporción real mide ~19 px; durante el tecleo sube a 28 px. El cursor va dentro de la cámara con puntos de layout (`offsetLeft/Top`), no de pantalla.
- Mapa: `MapaPitch` con el guion de siempre; corre con `desde()` para seguir vivo durante el hold y se detiene en 14.6 s, antes de la consulta a Finanzas (el rechazo es de «bloqueo»). No empieza hasta que la cámara vuelve.
- El rótulo «Simulación · datos de prueba» se queda (regla del pitch) aunque la página ya trae su «Simulación» chico.
- `escenas.json`: `solucion-a` pasa a `tipo: ui`, con nombre, `se_ve`, `pasa`, `pieza_real` y `riesgo` nuevos; catálogo regenerado.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
node scripts/pitch-catalogo.mjs
node <scratchpad>/foto-cdp.mjs "http://127.0.0.1:3392/acceso/?t=8" real-acceso-1440.png 1440 810 5000
node <scratchpad>/pitch/foto-escena.mjs 3392 solucion-a <t> <salida.png> <cdp> [1366 768] [ms] [tema=claro]
```
- `tsc`, `npm test` (433 pruebas) y `npm run build` en verde.
- Referencia real a 1440×810 y 1920×1080 contra la escena en `t=3.0`: divisor en 960/1440 = 1280/1920; lockup, «Simulación», crédito, pestañas, título, campos y botón coinciden. Difieren la cámara del mapa (la página usa su recorrido propio) y la altura del formulario (sin CAPTCHA queda centrado).
- 19 capturas de la escena sin errores de consola ni de CSP: 11 a 1920×1080, 4 a 1366×768, 2 en tema claro, 2 con `movimiento=reducido`.
- `gancho-c` en `t=0.4` y `t=8`: idéntica byte a byte antes y después.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Esta es la pantalla de acceso de ARCO: usuario, contraseña y un segundo factor. Lo que ven en el mapa es SEJUVE preguntando y recibiendo solo un sí firmado.»

## Pendiente
- Verla corriendo con el clicker: ritmo, la vuelta atrás (←) y que el mapa siga durante el hold.
- «Verificando…» gira todo el hold final (10 s o más): si se lee como que se colgó, la alternativa es terminar en el paso del código.
- Si cambia `acceso/pantalla.tsx` o `acceso/mapa/mapa.tsx`, volver a comparar con la captura real.
