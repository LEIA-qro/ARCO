# Verificar sin clutter: encabezado, tarjetas y fila de bloqueo; la demo del pitch sin notas encima

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 05:09
- **Issue / PR:** sin issue / rama `cs/pitch-demo-limpia` (sin PR; base `cs/pitch-sin-rotulos`)
- **Archivos:** `web/src/components/panel/verificar/verify-view.tsx`, `web/src/components/panel/verificar/use-verify.ts`, `web/src/components/pitch/escenas/panel-real/verificar.tsx`, `web/src/components/pitch/escenas/consulta/consulta-g.tsx`, `web/src/components/pitch/README.md`

## Qué cambió
- Producto (`/panel/verificar/`): el encabezado del resultado ya no lleva el renglón «Trámite … · XX····» y el titular es más grande (30 px; 24 px en móvil). «Una consulta se bloqueó» va sin subtítulo. En «Confirmado por …» el botón «Ver comprobante» es más grande y las horas van al pie, a la derecha. La fila bloqueada dice «Bloqueada por <dependencia>» y, con el peso, la razón: «No hay fundamento legal para esa pregunta.»; ya no dice «Quedó en ambas bitácoras.».
- Solo en el pitch: `VerifyWorkbench sinAyudas` (apagada por omisión) oculta «Generar folio», «Datos de ejemplo» y «Consultas esta hora». El producto las conserva.
- Escena `consulta-g`: sin las dos notas del pitch; la barra lateral se queda abierta; un solo encuadre para teclear y ver los dos sí; el bloqueo y `/mis-datos/` en plano completo (se ve el encabezado real «Mis datos»). Misma duración (54.8 s).

## Decisiones
- Conservan subtítulo: «N confirmados, M para revisión documental» («No rechaza la solicitud…», sin él parece rechazo) y «El folio no corresponde a esta persona» («Revisa el folio…», es la instrucción).
- Límite por hora y sin conexión no usan ese encabezado: no cambiaron.
- La fila bloqueada usa `nodeLabel`: «Bloqueada por CEA», «Bloqueada por Secretaría de Finanzas» (sin artículo, igual que «Confirmado por …»).
- Se pierde en el producto: el folio y la CURP enmascarada con que se consultó (si se edita el folio después, ya no se ve cuál fue) y la frase de las bitácoras en el bloqueo por política.
- Sin tocar pruebas: ninguna afirmaba esos textos.
- impeccable (`distill`, `layout`) en un solo contexto: el detector solo marcó dos `border-l-4` que ya estaban (programa y banda de falla).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3393
```
tsc sin errores; 441 pruebas pasan; build bien. Página real antes y después en sí, bloqueado, no, sin respuesta, límite y sin conexión a 1440×900; sí y bloqueado a 390; bloqueado a 1366; tema claro. Escena en 6 instantes a 1920×1080 y 1366×768, sin errores de consola ni de CSP. En `<scratchpad>/pitch/demo-limpia/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
La fila roja ya dice sola quién bloqueó y por qué; el registro en las dos bitácoras lo dice la voz y lo enseña «Mis datos».

## Pendiente
- Felipe: decidir si «Generar folio», «Datos de ejemplo» y la cuota también salen del producto, y si acepta que el bloqueo por política ya no mencione las bitácoras en pantalla.
- No se vio la escena en movimiento en un navegador con ventana.
- El Escenario (`/panel/demo`, vista compacta) usa los mismos componentes y no se capturó.
