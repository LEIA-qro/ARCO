# Inicio "Territorio" sobre el mismo mapa del acceso (motor compartido)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:30
- **Issue / PR:** — / (lo abre el coordinador; rama `cs/ui-landing-territorio`)
- **Archivos:** `web/src/components/mapa/` (movido desde `acceso/mapa/`, más `conductor.ts`, `scroll.ts`, `nombres.ts`, `municipios.ts`, `index.ts`, `frontera.test.ts`, `conductor.test.ts`), `web/src/components/acceso/mapa/mapa.tsx`, `web/src/components/inicio/`, `web/src/app/{page.tsx,layout.tsx,pitch/page.tsx}`, `web/STACK.md`, `web/public/mapa-worker.js`

## Qué cambió
- Felipe eligió la landing 4 con una condición: "no hagas dos" mapas. El diorama del acceso ahora vive en `components/mapa/` y es el único dibujante del estado. El acceso es una capa delgada (logo, "Simulación", crédito INEGI, bruma y zona segura).
- `/` ya no redirige al acceso: es la página de inicio sobre el mismo mapa (misma placa en worker, mismas marcas, cámara y guion). Secciones: Inicio → La pregunta → Sí, firmado → Bloqueada → Cierre → Pie. `/pitch/` es solo un marcador.
- Opciones nuevas del motor, apagadas en el acceso: `conductor` (el scroll gobierna el reloj del guion; cada sección ancla un momento y al soltar el scroll el momento se resuelve), `vida` (tiempo real para pulsos y deriva cuando el guion está quieto), capa `nombres` de municipios (18 en el estado; de cerca QUERÉTARO / CORREGIDORA). En el acceso queda `NOMBRES_MUNICIPIOS = false`.
- Se borró el mapa propio de la landing 4 (escenario, su cámara y su placa) y las "oficinas regionales de la CEA" en Amealco y Cadereyta (fuente no oficial). Solo las sedes de la capital del acceso.

## Decisiones
- API pública en `components/mapa/index.ts`: `Diorama` (props `zonaSegura`, `quieto`, `conductor`, `nombres`, `fondo`, `children`), `crearConductor`, `usarScroll`, `MOMENTOS`, `ATRIBUCION`. `frontera.test.ts` falla si algo fuera del módulo importa sus partes internas, copia un trazo del estado o de un municipio, o mete otro trazo geográfico largo.
- Anclas (guion.ts `MOMENTOS`): estado 0.7 s · pregunta (consulta en Registro Civil, verificando) · firmado (el sí acaba de volver) · bloqueo (cerca arriba, consulta caída) · resumen. La pregunta se ancla justo antes del cambio de tramo para que los rótulos se coloquen con la cámara real (en 390 px "SEJUVE" se salía de pantalla).
- Mientras se desplaza, el reloj sigue al scroll (suavizado 7/s); suelto 160 ms, camina al ancla más cercana entre ×1 y ×5. Con movimiento reducido: un encuadre fijo por sección, sin rAF.
- Tema: oscuro por defecto en `/` (script de layout + efecto en la página); al salir a otra ruta se devuelve el del sistema. `?tema=` manda.
- Textos: sin etiquetas sobre los títulos; "Ningún documento viaja"; Finanzas: "por adeudos con el estado… La consulta llega y Finanzas la rechaza"; bitácora: "la respuesta no se guarda".

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # tsc OK · 211 pruebas · build estático OK
python3 -I servir-csp.py web/out 3324                         # CSP exacta del hub (queda corriendo)
node fotos.mjs login-antes.json / login-despues.json          # Brave sin ventana, CDP 26431
node medir.mjs "http://127.0.0.1:3324/?tema=oscuro" <1|4> scroll 1920 1080   # CDP 26432
```
- Acceso antes/después (build de `main` en 3329 vs esta rama en 3324): 16 de 16 capturas idénticas byte a byte (`?t=0.8, 2.6, 6.8, 17.4, 21.6`, `?movimiento=reducido`, `?muestra=nodos`, `?t=6.8&placa=local`; 1920 claro y 1366 oscuro).
- Recorrido de scroll completo (bajar sección por sección con pausas de 2 s y volver arriba, 20.5 s), GPU: ×1 y ×4 → p95 16.7–16.8 ms, 0 cuadros > 33 ms en 10 de 12 corridas; en 2 corridas apareció UN cuadro de 100 ms suelto, no reproducible. React: 2.4 commits/s (todos son cambios de fase del diorama). Placa rasterizada 19–29 veces por recorrido. Acceso, un ciclo: p95 16.7, máx. 16.8 con ×4.
- CSP: 0 violaciones y 0 errores de consola en `/`, `/acceso/`, `/acceso/?placa=local` y `/pitch/`.

## Evidencia ISO / ley
No aplica (página de presentación). Cita `SEJUVE-JUVENTUDES-2026 · LPDPPSO Qro, art. 64 fr. II` como en el BLUEPRINT.

## Para el pitch / Q&A
"La página de inicio y el acceso son el mismo mapa: lo que ven al bajar es la misma consulta que corre detrás del login."

## Pendiente
- No probado en la Mac de Felipe ni por Parsec; cifras de Brave sin ventana.
- En 390 px, en "Sí, firmado", el rótulo REGISTRO CIVIL queda sobre la ruta gris (no hay lugar libre a esa escala).
- El cuadro de 100 ms intermitente no se pudo ubicar.
