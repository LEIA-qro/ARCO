# Pitch: el cierre de la demo en «Mis datos» muestra una sola incidencia, grande

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 05:30
- **Issue / PR:** sin issue / rama `cs/pitch-misdatos-una` (sin PR; base `cs/pitch-piloto-pulido`)
- **Archivos:** `web/src/components/pitch/escenas/panel-real/mis-datos.tsx`, `panel-real/index.ts`, `web/src/components/pitch/escenas/consulta/consulta-g.tsx`

## Qué cambió
Actualización 05:50 (guion nuevo, 5f11f7c: «…y denunciar cualquier abuso al instante»): el cierre son ahora dos beats con la misma duración total (1.4 + 2.0 y 0.8 + 2.7 = 6.9 s; la escena sigue en 54.8 s). Primero la lista con la incidencia única; con el clic se abre su detalle real (`DetalleConsulta`) con «No reconozco esta consulta» abierto y el botón real «Denunciar esta consulta» a la vista. No se llena ni se envía nada. Las `notas` de `consulta-g` llevan la voz nueva, repartida por beat.

El último beat de `consulta-g` monta `/mis-datos/` con una sola fila: el intento bloqueado a la Secretaría de Finanzas. La página va a escala 2.4 (como una ventana de 800×450): la frase de la fila queda en 41 px del lienzo, «Se bloqueó…» en 36 px y la fecha en 34 px. Quedan el encabezado «Mis datos», la CURP enmascarada y «Consultas sobre tus datos» (más chico y en gris).

## Decisiones
- El detalle va a escala 2.15 y reducido con clases desde el arnés (`SOLO_DENUNCIA`): fuera la barra «Atrás / Salir», la ficha (cuándo, trámite, pregunta, fundamento), lo de acudir en persona y las otras dos acciones. Queda el título real («SEJUVE intentó preguntar a Secretaría de Finanzas», 69 px), «Se bloqueó…» (37 px), «¿Qué puedo hacer?» y el botón (37 px).
- La lista va a 2.4 y el detalle a 2.15 para que el botón quede dentro del margen seguro: en el cruce el encabezado «Mis datos» se encoge un poco.
- Una fila por datos del guion: `CuerpoMisDatos soloBloqueada` filtra lo que devuelve el rastreador simulado del producto. La fila es el componente real (`TusConsultas`) con su contenido real. No se tocó el producto.
- Fuera de cuadro, con clases desde el arnés (`SOLO_INCIDENCIA`): «1 consulta, de la más reciente…», «Abre una consulta para ver el detalle o denunciarla», «Salir» y «Volver al inicio». El título baja a 18 px (43 px del lienzo) y a gris para no competir con la fila.
- Escala de la página en vez de cámara: el texto se dibuja nítido a su tamaño y el cuadro queda quieto. Ya no es 1:1 con el producto (autorizado por Felipe para este beat).
- Duración sin cambios (54.8 s); mismo cruce desde Verificar.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
node <scratchpad>/pitch/foto-escena.mjs 3393 consulta-g 52 <salida.png> 29156 [1366 768] [ms] [tema=claro|movimiento=reducido]
```
tsc sin errores; 441 pruebas pasan; build bien. Beat final antes y después a 1920×1080 y 1366×768, tema claro, movimiento reducido y el cruce cada 0.2 s (47.9–48.9): sin errores de consola ni de CSP. En `<scratchpad>/pitch/misdatos-una/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Y así lo ve la persona: quién intentó preguntar, qué, y que no se entregó nada.»

## Pendiente
- No se vio el cruce en movimiento en un navegador con ventana.
- Los selectores de `SOLO_INCIDENCIA` dependen de la estructura de `TusConsultas` y `MarcoMisDatos`: si cambian, hay que revisarlos.
