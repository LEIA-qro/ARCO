# Mapa del acceso: sin trabones en los zooms y a sangre en todo el panel

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:05
- **Issue / PR:** — / (lo abre el coordinador; rama `cs/ui-mapa-rendimiento`)
- **Archivos:** `web/src/components/acceso/mapa/{lienzo,placa-raster,pintor,motor,camara,mapa,escena,guion,sedes}.ts(x)`, `motor.test.ts`, `pantalla.tsx`

## Qué cambió
- La placa del estado ya no se re-pinta como SVG en cada cuadro: se rasteriza en un `<canvas>` (en un worker, con doble búfer) y se mueve con una matriz CSS 2D en su propia capa. Solo se vuelve a rasterizar si la escala sale de [0.72, 1.38] o el canvas deja de cubrir el panel (~45 veces por ciclo de 25.6 s, en vez de ~45 por segundo).
- React ya no renderiza por cuadro: el reloj, la cámara y la inclinación viven en `motor.ts`; las marcas se escriben directo en el DOM (`pintor.ts`). React solo se entera de los cambios de fase del guion (~1 por segundo).
- Rótulos: se colocan una vez por fase y tramo, con la cámara más abierta del tramo; en cada cuadro solo siguen a su cabeza.
- Se pausa con la pestaña oculta o con el display sin tamaño.
- Display a sangre: el plano y la retícula llegan a los cuatro bordes; logo, "Simulación" y crédito flotan encima con degradados suaves. Los encuadres usan una zona segura que deja libres el logo y el crédito.
- Se quitó el contador "0 documentos recibidos por SEJUVE" (Felipe: no se entendía).

## Decisiones
- Canvas en worker con `OffscreenCanvas` armado desde un Blob (Turbopack copió el `.worker.ts` como archivo estático sin compilar). Sin OffscreenCanvas se pinta igual en el hilo principal.
- Canvas cuadrado de 1.2 × la diagonal del panel: el giro de la cámara no lo descubre. DPR del canvas topado a 1.25 (la placa son líneas finas y rellenos lisos).
- Canto del estado con copias solo de trazo (los rellenos por copia cubrían todo el canvas en cada pasada).
- Retícula: 10 km en el suelo hasta mucho más allá del encuadre más abierto + 1 km sobre la cara que entra con el zoom; la bruma de arriba la desvanece hacia el horizonte.

## Cómo se probó
```
node medir.mjs "http://127.0.0.1:3312/acceso/?tema=claro" <1|4|6> 26     # Brave sin ventana por CDP (puerto 24713), 1920×1080, DPR 2
DPR=2 SINGPU=1 node medir.mjs ...                                        # rasterizado por software (peor caso)
npx tsc --noEmit && npm test && npm run build
```
Rasterizado por software, DPR 2 (antes → después): rasterizado ~1000–1500 ms/s → ~30 ms/s; renders de React 30/s → 1.2/s; cuadros caídos 25–367 → 8–30 por ciclo; con CPU ×4 el cuadro más largo bajó de 100 ms a 33.4 ms. Con GPU: 0 cuadros > 20 ms a ×1 y ×4. 92 pruebas en verde (incluida `motor.test.ts`, que falla si React vuelve a recibir el reloj por cuadro).

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No se probó en la Mac de Felipe ni a través de Parsec: las cifras son de Brave sin ventana.
- Con rasterizado por software quedan cuadros sueltos de 33 ms al cambiar de búfer (un vsync perdido). Con GPU no aparecen.
