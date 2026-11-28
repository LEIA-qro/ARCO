# Pitch: las seis escenas del momento «consulta» (demo 1, consulta legítima)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:18
- **Issue / PR:** — / sin PR (rama `cs/pitch-consulta`)
- **Archivos:** `web/src/components/pitch/escenas/consulta/` (`comun.tsx`, `consulta-a…f.tsx`, `index.ts`)

## Qué cambió
- Seis opciones registradas: a (Verificar + mapa), b (la losa de SEJUVE), c (solo Verificar), d (mapa con globo), e (lo que sale), f (partitura).
- `comun.tsx`: `MapasParalelos` (dos `MapaPitch` a la vez, uno por custodio), `respuestas()`, `CeroDocumentos`, `SIN_RUIDO`, `Capa`.
- consulta-a revisada: al clic el mapa se parte en dos y las dos consultas salen juntas; notas sin "en nuestras laptops".

## Decisiones
- Paralelo honesto: el guion del mapa compartido enseña Registro Civil y luego CEA; con un solo mapa la pantalla contradecía al producto. En a, b y d se montan dos mapas con el mismo reloj (salen juntas); CEA corre al 85 % después de llegar, así su sí vuelve ~0.3 s después. No se tocó `components/mapa/`.
- Cada fila del resultado se confirma cuando el sello de su custodio vuelve a SEJUVE en su mapa (`respuestas(a)`).
- Resultado real sin ruido: se ocultan con CSS (solo en la escena) las horas en monoespaciada de 12 px y «Ver comprobante» (no se abre: en simulación dice "sin firma real").
- Etiqueta siempre «Documentos copiados 0», igual que la voz; nunca «datos».
- e: el bloque «Lo que va a salir» ya no existe en el producto; se arma con la misma política firmada que usa `enviado()` y termina en el `VerifyResult` real.
- f: la partitura real con `frozenAt` y eventos fijos (tres capas que se revelan por opacidad): determinista aunque el componente use `Date.now()`.
- Impeccable distill: se quitaron los encabezados «Sale / Vuelve» de e, los conteos de la partitura (f) y el botón/horas del resultado. `detect --json` → `[]`.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build     # tsc OK · 26 archivos, 254 pruebas · build OK
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3384
node <scratchpad>/pitch/foto-escena.mjs 3384 consulta-a 13.5 … 32104 [1366 768]
impeccable detect --json web/src/components/pitch/escenas/consulta   # []
```
- ~50 capturas (1920×1080 y 1366×768, más `tema=claro` y `movimiento=reducido`) en `<scratchpad>/pitch/equipos/consulta/`: sin errores de consola ni violaciones de CSP.

## Evidencia ISO / ley
No aplica (presentación).

## Para el pitch / Q&A
"Las dos preguntas salen al mismo tiempo: por eso ven dos mapas. Lo que se ve es la pantalla real de Verificar, actuada por guion con datos de prueba."

## Pendiente
- En el mapa de CEA se ve, al 20 % de opacidad, el sí de Registro Civil desde el arranque (el guion compartido ya lo resolvió antes de CEA). Arreglo de raíz: un modo paralelo en `components/mapa/guion.ts` (dueño: Felipe).
- El mapa sigue mostrando las 7 sedes (DIF, AMEQ, USEBEQ atenuadas); ocultarlas requiere una opción en el Diorama.
- d y b anclan el globo y la losa a la cabeza de SEJUVE medida en captura; en vivo el mapa deriva unos px.
- No visto en movimiento real ni con teclado; solo cuadros congelados en Brave sin ventana.
