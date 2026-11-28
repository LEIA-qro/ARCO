# Inicio: navegar con rueda de mouse sin brincos (conductor continuo y muescas suavizadas)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:51
- **Issue / PR:** — / (lo abre el coordinador)
- **Archivos:** `web/src/components/mapa/conductor.ts`, `web/src/components/mapa/scroll.ts`, `web/src/components/mapa/conductor.test.ts`, `web/src/components/mapa/scroll.test.ts` (nuevo), `web/src/components/mapa/index.ts` (comentario)

## Qué cambió
- Felipe: "ahorita está snappy en mouse". Diagnóstico medido en Brave sin ventana (rueda por CDP, 100 px por muesca): el scroll saltaba 100 px en un cuadro y el reloj del guion hacía diente de sierra entre muescas. Con 8 muescas cada 350 ms: avanza ~0.35 s, a los ~180 ms sin eventos cambia a "resolver" y regresa a 1 s/s hacia el ancla, y la siguiente muesca lo vuelve a empujar: 12 inversiones de la cámara; en un recorrido completo, 65. La velocidad del reloj cambiaba hasta 16.6 s/s de un cuadro a otro.
- Conductor: el reloj tiene posición y velocidad, y la velocidad no salta. Siguiendo es un resorte críticamente amortiguado (12/s, tope de aceleración al arrancar o dar la vuelta); resolviendo, la velocidad se acomoda a la caminata (×1–×5) con un retardo de 0.2 s y frena al llegar. Si para resolver hay que ir contra el sentido del scroll espera 900 ms (antes 160); y mientras se desplaza nunca tira del reloj hacia atrás de ese sentido.
- Scroll: `usarScroll` suaviza SOLO las muescas de rueda (`suavizarRueda`): cancela la muesca y desliza los mismos px con `scrollTo` en rAF (~90 % en ¼ s). Trackpad, táctil, teclado, barra y anclas son los del navegador y cortan el deslizamiento. Con `prefers-reduced-motion` o `?movimiento=reducido` no se toca nada. Sin snap.
- `inicio.tsx` no cambió (0 líneas): el suavizado se engancha dentro de `usarScroll`. El acceso no usa conductor ni `usarScroll`.

## Decisiones
- Rueda o trackpad (`esMuesca`): en Chromium/WebKit el trackpad da `wheelDeltaY = −3·deltaY` exacto y la rueda múltiplos de 120 sin esa relación; Firefox con rueda viene en líneas. Si no se puede saber, se deja al navegador: equivocarse hacia "trackpad" solo deja lo de antes. 400 ms después de un evento de trackpad todo se deja al navegador.
- Listener de `wheel` NO pasivo, porque hay que cancelar la muesca para deslizarla. Su trabajo: una resta y un rAF; con trackpad sale antes de tocar nada. Medido abajo: 0 cuadros > 33 ms.
- No se cancela con ctrl/meta/shift/alt (zoom, horizontal), en un elemento con scroll propio, con la página bloqueada (`overflow: hidden`) ni en los bordes.
- Se descartó snap por sección y librerías (Lenis): sin dependencias nuevas.

## Cómo se probó
```
cd web && npm ci && npm test                 # 31 archivos · 282 pruebas OK (13 nuevas: conductor y scroll)
npx tsc --noEmit                             # solo los 3 TS2741 ajenos del pitch que ya trae main
# build con typescript.ignoreBuildErrors temporal en next.config.mjs (por esos 3), luego git checkout
python3 -I servir-csp.py <out> 3356          # CSP exacta del hub; build de main ("antes") y de esta rama ("después")
node medir.mjs <url> <cdp> <1|4> rueda|continuo <json>   # Brave --headless=new, 1920×1080, rAF por cuadro
node funcional.mjs · node teclas.mjs · fotos-acceso.sh    # comportamiento, teclado y capturas del acceso
```
Rueda por CDP (`mouseWheel` 100/120 px; Brave en Mac no la anima: el "antes" salta 100 px por cuadro). Por tramo: máx. salto de scroll en un cuadro, máx. cambio de velocidad del reloj entre cuadros, inversiones de sentido del reloj (la cámara).

| Tramo (×1; ×4 da lo mismo) | scroll px/cuadro antes → después | Δvel. reloj s/s antes → después | inversiones antes → después |
|---|---|---|---|
| 1 muesca | 100 → 14 | 2.2 → 0.3 | 1 → 1 (la vuelta al ancla, a propósito) |
| 3 muescas / 60 ms | 100 → 22 | 6.7 → 0.8 | 1 → 1 |
| 3 muescas / 250 ms | 100 → 15 | 16.6 → 0.8 | 2 → 1 |
| 8 muescas / 80 ms | 100 → 22 | 12.9 → 0.4 | 2 → 1 |
| 8 muescas / 350 ms | 100 → 15 | 4.3 → 0.7 | 12 → 0 |
| recorrido completo abajo y arriba (1 muesca / 150 ms) | 100 → 17 | 13.4 → 0.8 | 65 → 2 |
| scrollTo continuo (trackpad) | 20 → 20 | 0.78 → 0.53 | 1 → 1 |

- Cuadros > 33 ms: 0 en las 8 corridas (rueda y continuo, CPU ×1 y ×4; el freno ×4 se comprobó: un bucle pasa de 13 a 49 ms). Commits de React: 1.3–2.2/s (antes 1.75–2.6/s), todos de cambio de fase; renders del diorama 59 vs 75 en el mismo recorrido.
- Teclado idéntico antes y después (PgDn, Espacio, ↓, ↑, Fin, Inicio). Una muesca a la mitad del deslizamiento la corta una tecla; enlaces `#bloqueo` y `#firmado` llegan a su sección aunque haya un deslizamiento en curso; ctrl+rueda no se cancela; con `?movimiento=reducido` y con `prefers-reduced-motion` la muesca salta como siempre. Consola: 0 errores, 0 avisos, 0 violaciones de CSP.
- Acceso `/acceso/?t=0.8|6.8|17.4`, claro y oscuro, 1920×1080: 6 de 6 capturas idénticas byte a byte antes y después.

## Evidencia ISO / ley
No aplica (página de presentación).

## Para el pitch / Q&A
No aplica.

## Pendiente
- La sensación real con un mouse solo la puede juzgar Felipe en un navegador con ventana (Mac directo y por Parsec): las cifras son de Brave sin ventana con eventos sintéticos.
- No se comprobó qué `wheelDeltaY` manda una rueda real en la Mac ni por Parsec. Si no es múltiplo de 120, la página no se suaviza (el texto vuelve a saltar por muesca) pero el arreglo del conductor sigue: el mapa ya no va y viene. Safari y Firefox no se probaron.
- Constantes para afinar a ojo: `RUEDA_K` (scroll.ts, 9/s: más bajo = más peso), `SEGUIR.w` y `SUELTO_ATRAS_MS` (conductor.ts).
