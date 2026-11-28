# Pitch: demo única con la página real de Verificar y arnés para montar páginas del panel

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 03:00
- **Issue / PR:** sin issue / rama `cs/pitch-demo-unica` (sin PR; base `cs/pitch-solucion-login`, PR 137)
- **Archivos:** `web/src/components/pitch/escenas/panel-real/` (nuevo), `web/src/components/pitch/escenas/consulta/consulta-g.tsx`, `consulta/index.ts`, `pitch/README.md`, `pitch/registro.test.ts`, `doc/design/pitch/ideas/escenas.json`, `pitch/catalogo.json`; producto: `lib/sesion/sesion.ts`, `panel/shell/panel-shell.tsx`, `ui/sheet.tsx`, `panel/verificar/verify-view.tsx`, `panel/verificar/use-verify.ts`, `mis-datos/marco.tsx` (nuevo), `app/mis-datos/layout.tsx`

## Qué cambió
- Arnés `PaginaReal` (`escenas/panel-real/`): monta una página completa del producto en el lienzo del pitch, con el shell real del panel, una sesión de guion (operadora de SEJUVE), ruta sin router real, barra lateral fijada por el guion y diálogos dentro de la página escalada. `usePuntos` mide los controles reales para el cursor.
- Escena `consulta-g` «Demo única · Verificar completo»: `/panel/verificar/` a pantalla completa (ventana de 1280×720 a escala 1.5), de corrido: captura, dos sí firmados, comprobante, intento a Finanzas bloqueado y corte a `/mis-datos/` con las tres consultas. Sin mapa. Las escenas viejas de `consulta/` y `bloqueo/` siguen ahí.
- Producto, con el comportamiento de hoy por omisión: `SesionInyectada` (contexto), `PanelShell barra`, `SheetContent container`, `ReceiptSheet` exportado con `contenedor`, `summarize` exportado, y el marco de `/mis-datos` movido a `MarcoMisDatos` (el layout lo usa igual).

## Decisiones
- No se monta `VerifyPage`: `useVerify` corre la simulación con esperas reales, ids al azar y la hora del momento; no se congela con `?t=`. Se monta `VerifyWorkbench` (toda la vista) dentro del `PanelShell` real, con un controlador del guion. El titular lo calcula el `summarize` del producto.
- La página real no pregunta a Finanzas ni tiene control para hacerlo. El intento se muestra como una tercera fila del resultado real (`ResultRow` con desenlace `deny`, el mismo de `?estado=politica`), puesta por el guion, y una nota del pitch dice qué se preguntó. Hay que decidir si eso se queda así.
- El comprobante se abre de verdad (`ReceiptSheet`), dentro del lienzo. Dice «Firma: simulada: sin firma real», como el producto en simulación; no se cambió.
- Cierre con `/mis-datos/` y no con la bitácora: el marco real y `TusConsultas` reciben todo por props; los datos son los del rastreador simulado del producto (`crearSimulado`, persona `conBloqueo`). `Portal` no se monta (historial del navegador, CAPTCHA, esperas).
- La barra lateral se colapsa con su botón al empezar: con ella abierta el resultado con tres filas no cabe en el margen seguro.
- Sesión por contexto y no escribiendo la de la pestaña: `guardarSesion` persiste en sessionStorage y dejaría una sesión abierta al salir del pitch.
- `registro.test.ts` ahora ignora `panel-real` en la lista de carpetas de momentos.
- Crítica con impeccable (`critique`, `distill`) en un solo contexto, sin subagentes y sin guardar su snapshot: se quitaron un encuadre, los cortes a media palabra y la barra lateral de color de la nota.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3396
node <scratchpad>/pitch/foto-escena.mjs 3396 consulta-g <t> <salida.png> 29156 [1366 768] [ms] [tema=claro|movimiento=reducido|zonas=1]
```
tsc sin errores; 433 pruebas en 51 archivos pasan; build y `csp-hashes` bien. 12 instantes a 1920×1080, 3 a 1366×768, 3 en claro, 3 con movimiento reducido y 1 con zonas: todas con código 0 (sin errores de consola ni de CSP). `/panel/verificar/` y `/mis-datos/` reales capturadas antes y después de tocar el producto: iguales. Capturas en `<scratchpad>/pitch/demo-unica/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Lo que ven es la pantalla del producto, no una maqueta: el mismo shell, el mismo formulario y el mismo comprobante, actuados con datos de prueba.» Si preguntan por el intento a Finanzas: el panel de la operadora no ofrece esa consulta; quien lo intente con un cliente alterado recibe el rechazo de Finanzas y queda en las dos bitácoras.

## Pendiente
- Felipe: decidir la fila de Finanzas dentro de Verificar (arriba) y si el comprobante se abre diciendo «simulada».
- No se vio la escena corriendo en un navegador con ventana (solo cuadros congelados): falta revisar a ojo el ritmo, el cursor en movimiento, ir atrás (←) y `?auto=1`.
- Con la ventana real de menos de 1280 px de ancho la página cambia de layout (cortes responsivos del producto). Con fuente hub el shell abre el SSE y cambia el texto de la cuota.
- `pytest -q` no se corrió: no se tocó Python.
