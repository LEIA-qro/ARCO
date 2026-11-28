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

RECORRIDO

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica (reglas para quien presenta en el README del pitch).

## Pendiente
- Sin verificar: clicker físico, proyector, dos pantallas reales, GPU real lenta, traducción real del navegador,
  Wake Lock real, gesto atrás del trackpad, que el enlace abra ventana (y no pestaña) en Brave con ventana.
- #19: la pre-carga de la demo sigue siendo una tarea de ~140–170 ms a ×4 (ocurre en una espera quieta, no en el clic).
- #34 queda para quien rehace los últimos beats de consulta-g.
