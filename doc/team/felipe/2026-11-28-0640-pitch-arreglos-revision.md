# Pitch: arreglos de los 41 hallazgos de la revisión de la presentación en vivo

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 06:40
- **Issue / PR:** sin issue / sin PR (rama `cs/pitch-arreglos`, sobre `cs/pitch-vista`; Felipe decide)
- **Archivos:** `web/src/components/pitch/presentacion/{control,canal,presentacion,presentador}.ts(x)`, `control.test.ts`,
  `pitch/motor/{reloj,contexto}.ts(x)`, `pitch/piezas/{camara,mapa-pitch,cursor,fuentes}.ts(x)`, `pitch/lienzo.tsx`,
  `pitch/escenas/{acceso-real,panel-real/arnes,consulta/consulta-g,problema/problema-b}.tsx`, `app/globals.css`,
  `panel/lib/{source,hooks}.ts`, `panel/shell/panel-shell.tsx`, `mapa/neon/vuelo/{contextos,escena}.ts`, README del pitch.
  Fusionada `origin/cs/mapa-rendimiento` (sin conflictos).

## Qué cambió
- Fundidos reversibles: ← durante un fundido vuelve a la que salía; Inicio/R/Fin no dejan cuadros oscuros.
- Teclas a prueba de escenario: sin auto-repetición, antirrebote de 90 ms, doble clic = un clic, el foco en un enlace o
  botón ya no se come el clicker, negro coherente (el primer mando solo lo quita), B/A desde la vista de presentador.
- Reloj de 3:00: solo Inicio y R en el gancho lo ponen en cero. Recargar conserva posición y reloj aunque haya `?escena=`.
- Ventanas: el presentador sigue a UNA ventana del público (la visible), solo a ella le manda órdenes y avisa si hay más;
  abre ventanas aparte (popup) y reabre al público donde iba; el público oculto sigue corriendo (un clic por cruce).
- Robustez: un error en una animación se registra una vez y la escena sigue; WebGL que lanza o se pierde → 2D;
  sin `BroadcastChannel`/`sessionStorage` la presentación funciona sola; sin selección, menú contextual, traducción,
  gesto atrás; Wake Lock.
- Demo: siempre simulación en `/pitch/`, horas en hora de Querétaro, shell incrustado sin ⌘K ni pre-carga de rutas,
  layout de escritorio a cualquier ancho (cortes `sm…2xl` forzados dentro del lienzo).
- Rendimiento: pre-carga quieta (mapa fijo), en ocioso y en dos tareas; cámara nítida al detenerse.
- Retoque: «Secretaría de Finanzas» en problema-b (dos renglones). piloto-h NO se tocó (lo rehace otro agente).

## Decisiones
- Breakpoints: `@custom-variant sm…2xl` con la media de siempre MÁS `:where([data-escritorio] *)`. Comprobado regla
  por regla que el CSS fuera del lienzo es idéntico y en el mismo orden (2309 reglas, 0 diferencias, 144 añadidas).
  Descartado: container queries (cambiaría el producto) y copiar clases a mano (frágil).
- Pre-carga: desde la penúltima espera de la escena, en `requestIdleCallback`, como transición de React; consulta-g
  monta su login en una segunda tarea. Descartado `content-visibility` (pasaría el costo al cuadro del clic).
- Guarda de historial (`pushState`) descartada: se confunde con escribir un hash a mano. En su lugar, overscroll,
  Cmd/Alt+← y botones laterales del ratón.
- #34 (montar /mis-datos/ antes) y piloto-h NO se tocaron: otro agente rehace los últimos beats de consulta-g y piloto-h.
- Mínimo de ventana: 768 px CSS de ancho (debajo, `useIsMobile` del producto vuelve la barra cajón).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3394
node <scratchpad>/pitch/arreglos/rev/control/{rafagas,entrada,dos,hash}.mjs        # scripts de la revisión, puerto 3394
node <scratchpad>/pitch/arreglos/rev/escenario/{errores,transitorio,foco}.mjs 29458 err [caso]
node <scratchpad>/pitch/arreglos/rev/demo/{t1,t3,t4,t5}.mjs r/...
node <scratchpad>/pitch/arreglos/{premontaje,presentador-vis,recorrido}.mjs
```
tsc limpio, 458/458 pruebas (nuevas: `control.test.ts` 12, `reloj.test.ts` 2, `source.test.ts` 2), build con CSP.

Antes → después (Brave sin ventana, M4, 1920×1080):

| Medida | Antes | Después |
|---|---|---|
| Tarea larga del pre-montaje de la demo (CPU ×4, 3 corridas) | 180–315 ms, una sola | 137–174 ms, partida en dos (87–110 + 133–174) |
| Mapa de la demo pre-cargada (4 s en espera) | 240 pintados, ~510 ms CPU | 0 pintados, ~75 ms CPU |
| JS por cuadro del login (×4, WebGL / 2D) | 5.7 / 9.5 ms | 2.9 / 5.7 ms |
| Nitidez del formulario en vivo (laplaciano / bordes) | 2.85 / 17,330 (congelado 4.13 / 23,398) | 4.13 / 23,398 (igual que congelado) |

Recorrido final (`recorrido.mjs`, build con la base al día): ida y vuelta en las 6 fronteras ok, recarga a media demo
conserva posición y reloj, → desde el presentador ok, 0 cuadros > 50 ms en el recorrido manual; `?auto=1` llega al
último beat del cierre en 156 s con 1 cuadro > 50 ms (67 ms, la pre-carga de la demo en que-es-c/4); cero errores de
consola y de CSP. 5 vueltas a la demo sin recargar (`vueltas.mjs`): nodos y oyentes constantes, contextos WebGL creados
y soltados 1 a 1, heap +0.4 MB por vuelta (igual que la base). Puerto CDP 29458 (el 29158 chocó con otro agente).

## Hallazgos

| # | Hallazgo | Sev. | Estado |
|---|---|---|---|
| 1 | ←/R/Inicio/Fin durante un fundido | alta | arreglado y comprobado (`rafagas`: 24/24 casos sin cuadro oscuro) |
| 2 | clicker muerto tras el enlace de presentador | alta | arreglado y comprobado (`entrada`, `foco`) |
| 3 | tecla sostenida recorre todo | alta | arreglado y comprobado (público y presentador) |
| 4 | «Hub sin conexión» heredado | alta | arreglado y comprobado (0 peticiones tras cargar; prueba en `source.test.ts`) |
| 5 | layout apilado < 1024 px | alta | arreglado y comprobado (`t4`: misma geometría de 2560 a 931 px CSS y zoom 90–110 %) |
| 6 | texto borroso con la cámara | alta | arreglado y comprobado (nitidez en vivo = congelado) |
| 7 | sombras de rótulos sin caché | alta | arreglado (rama fusionada) y comprobado (JS por cuadro a la mitad) |
| 8 | ← en el gancho pone el reloj en cero | alta | arreglado y comprobado (prueba unitaria) |
| 9 | presentador sigue al público equivocado | alta | arreglado y comprobado (`dos`) |
| 10 | enlace abre pestaña; oculto pide dos clics | alta | arreglado y comprobado (oculto: un clic por cruce); ventana vs pestaña sin comprobar sin pantalla |
| 11 | error en `useCuadro` congela la escena | alta | arreglado y comprobado (`transitorio`, `errores formato`, prueba unitaria) |
| 12 | foco en «Vista de presentador» | alta | arreglado y comprobado (= 2) |
| 13 | ← al cuadro 0 reinicia el reloj | media | arreglado y comprobado (= 8) |
| 14 | dos `/pitch/` | media | arreglado y comprobado (= 9) |
| 15 | negro y avanzar a ciegas | media | arreglado y comprobado (`entrada` 5a–5h, 6e) |
| 16 | pre-cargada pinta el mapa a 60 cps | media | arreglado y comprobado (240 → 0 pintados) |
| 17 | ⌘K abre la paleta | media | arreglado y comprobado (`t3`) |
| 18 | cuota heredada | media | ya no aplica (Verificar va `sinAyudas`, sin cuota) |
| 19 | pre-montaje en una tarea larga | media | mejorado y comprobado (dos tareas, máx. 137–174 ms vs 180–315; en espera quieta, fuera del clic) |
| 20 | Enter en «Anterior» retrocede | media | arreglado y comprobado (`entrada` 6b–6d) |
| 21 | reabrir el público sin posición ni reloj | media | arreglado; comprobado por prueba unitaria (`?origen=` + hash), el botón no se probó por CDP |
| 22 | desborde del presentador | media | arreglado y comprobado (`presentador-vis`, 1366×768 y 1280×720) |
| 23 | `getContext` que lanza | media | arreglado y comprobado (`errores glthrow`, `perdida`) |
| 24 | `BroadcastChannel` que lanza | media | arreglado y comprobado (`errores sincanal`, `sinalmacen`) |
| 25 | selección por arrastre | media | arreglado y comprobado (`foco`) |
| 26 | traducción del navegador | media | arreglado (atributos comprobados); traducción real sin comprobar |
| 27 | doble clic / clic + tecla | baja | arreglado y comprobado |
| 28 | recarga con `?escena=`; hash inválido | baja | arreglado y comprobado (`hash`) |
| 29 | gesto atrás / Cmd+← | baja | arreglado sin poder comprobar (no hay gesto sin pantalla) |
| 30 | pre-cargada al retroceder | baja | arreglado y comprobado (prueba unitaria; dentro de la zona de pre-carga se conserva a propósito) |
| 31 | horas según zona horaria | baja | arreglado y comprobado (`t5`: 4 zonas, mismas horas) |
| 32 | `Link` pre-carga rutas | baja | arreglado y comprobado (0 peticiones) |
| 33 | oyentes por vuelta | baja | comprobado sin fuga en 5 vueltas (no hubo que cambiar nada aparte) |
| 34 | /mis-datos/ al arrancar la cámara | baja | no arreglado: otro agente rehace los últimos beats de consulta-g |
| 35 | `?auto=1` sin pre-carga del gancho | baja | arreglado y comprobado (auto entero, 1 cuadro > 50 ms) |
| 36 | B/A desde el presentador | baja | arreglado; probado el negro por la orden siguiente, B/A por teclado de la vista sin script propio |
| 37 | doble clic | baja | arreglado y comprobado (= 27) |
| 38 | menú contextual | baja | arreglado y comprobado (`foco`) |
| 39 | Wake Lock | baja | arreglado sin poder comprobar (sin pantalla) |
| 40 | red lenta: negro sin indicio | baja | en parte: la marca tenue sale antes de hidratar; los clics previos se siguen perdiendo |
| 41 | errores de consola sin red por `Link` | baja | arreglado (= 32) |

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica (reglas para quien presenta en el README del pitch).

## Pendiente
- Sin verificar: clicker físico, proyector, dos pantallas reales, GPU real lenta, traducción real del navegador,
  Wake Lock real, gesto atrás del trackpad, que el enlace abra ventana (y no pestaña) en Brave con ventana.
- #19: la pre-carga de la demo sigue siendo una tarea de ~140–170 ms a ×4 (ocurre en una espera quieta, no en el clic).
- #34 queda para quien rehace los últimos beats de consulta-g.
