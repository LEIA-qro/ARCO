# `/pitch/` ya es la presentación encadenada, con vista de presentador

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 04:36
- **Issue / PR:** sin issue / rama `cs/pitch-presentacion` (sin PR todavía)
- **Archivos:** `web/src/components/pitch/presentacion/` (nuevo), `web/src/app/pitch/page.tsx`, `web/src/app/pitch/presentador/page.tsx`, `web/src/components/pitch/motor/{contexto.tsx,presentacion.ts,reloj.ts}`, `web/src/components/pitch/tipos.ts`, `escenas/gancho/comun.tsx`, `escenas/cierre/comun.tsx`, `laboratorio/`, `web/src/components/pitch/README.md`, `web/STACK.md`

## Qué cambió
`/pitch/` dejó de redirigir al laboratorio: ahora encadena las siete escenas elegidas (gancho-a · problema-b · que-es-c · consulta-g · valor-h · piloto-h · cierre-a) sobre un solo lienzo, manejada con clicker o teclado, con la posición en el hash (`#consulta-g/3`). `/pitch/presentador/` es la vista de quien habla (notas del beat actual y del siguiente, reloj contra 3:00, plan por escena), sincronizada por `BroadcastChannel`. El contador del cierre muestra lo transcurrido de verdad desde el clic del gancho. El laboratorio sigue en `/pitch/laboratorio/`.

## Decisiones
- La secuencia se deriva de `ELEGIDAS` (`archivo.ts`) en el orden de los momentos; `CAMBIOS` en `secuencia.ts` cambia una escena en una línea sin tocar `archivo.ts`.
- El mando (`control.ts`) vive fuera de React: avanzar un beat no re-renderiza nada; React solo repinta al cambiar el juego de capas. Cursor, indicador y pantalla negra se escriben por ref.
- Pre-carga: la escena siguiente se monta invisible y en pausa cuando la actual ya está quieta en su última espera (ahí un cuadro largo no se ve). Fundido de 0.48 s con la entrante encima de la saliente opaca (no pasa por el fondo); la saliente se desmonta al terminar. Nunca más de dos escenas montadas.
- Reloj compartido: contexto `RelojPresentacion`; `EscenaViva` lo usa como `cuadro.pitch` y marca `cuadro.presentacion`. Arranca con el primer avance dentro del gancho (el clic del contador), se guarda en `sessionStorage` (sobrevive a recargar) y vuelve a cero en el primer cuadro del gancho. Cambio mínimo en escenas: `desdeClic` (gancho) y `segundosPitch` (cierre) leen ese reloj solo dentro de `/pitch/`.
- Con `?t=` es determinista: el contador marca `?pitch=<s>` o, sin él, el segundo del plan en que cae ese instante.
- Vista de presentador en ruta propia (`/pitch/presentador/`, como preveía STACK.md), no `?presentador=1`. La dueña del estado es `/pitch/`; la vista solo manda órdenes.
- Al motor solo se le agregó: `EscenaViva pausada`, el contexto y `cuadro.presentacion`. Teclas y tema compartidos con el laboratorio (`presentacion/teclas.ts`, `tema.ts`).
- Se trajo `origin/cs/pitch-viabilidad` (piloto-h elegida); el conflicto de `archivo.ts` se resolvió con la versión de esa rama.
- No se hicieron: notas bajo el lienzo (`N`), vista general (`O`), control desde el celular, compuertas en vivo contra el hub.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3397
node <scratchpad>/pitch/presentacion/manual.mjs 3397 29157 <scratchpad>/pitch/presentacion/manual
node <scratchpad>/pitch/presentacion/auto.mjs   3397 29157 <scratchpad>/pitch/presentacion/auto
node <scratchpad>/pitch/presentacion/extras.mjs 3397 29157 <scratchpad>/pitch/presentacion/extras
```
- `tsc` limpio; `npm test` 441 pruebas en 52 archivos (10 nuevas en `secuencia.test.ts`); `npm run build` exporta `/pitch`, `/pitch/presentador` y `/pitch/laboratorio`.
- `manual.mjs` (Brave sin ventana por CDP, CSP real): 26 afirmaciones, 0 fallas, 0 avisos de consola/CSP. Cubre: pantalla inicial sin hash y gancho pre-cargado; clic, →, AvPág, espacio y Enter; hash en cada paso; los 7 cruces capturados cada 0.1 s (queda una sola escena al terminar); recarga en `#consulta-g/3` (vuelve ahí y conserva el reloj); la vista de presentador sigue a la del público y su AvPág la avanza; RePág cruza hacia atrás al final de la demo; el contador del cierre = 10,274 × segundos reales desde el clic del gancho; B, Inicio, Fin, R; cursor oculto a los 2 s.
- `auto.mjs` (`?auto=1`, 10,520 cuadros): fin del plan a los **170.2 s** (2:50) de 180. Entradas: problema 19.7 · qué es 35.8 · demo 60.3 · valor 115.2 · viabilidad 139.8 · cierre 159.2. Un solo cuadro largo (117 ms, a los 54.5 s): el montaje en pre-carga de la demo, con «qué es» quieta en su espera. Ninguno durante los cruces.
- `extras.mjs`: lienzo 16:9 a 1366×768; `#consulta-g/4` arranca ahí; `?escena=cierre-a&t=4` da 1,675,689 las dos veces; `?pitch=175` → 1,797,950; `?tema=claro`; estados de la vista de presentador (sin público, aviso a 2:30, cumplido a 3:00).

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«En los tres minutos de este pitch…»: el número del cierre es el contador real desde el primer clic, no una cifra fija; se puede decir tal cual lo que marque la pantalla.

## Pendiente
- Probar con el clicker físico, el proyector y dos pantallas reales (solo se probó con Brave sin ventana y teclas por CDP). La vista de presentador solo sincroniza dentro del mismo navegador.
- El límite de errores de escena no se probó forzando un fallo real; un error dentro del cuadro a cuadro (`useCuadro`) no lo atrapa React: la escena se queda quieta y siguiente pasa a la que viene.
- Ajustar los `hold` a la voz en ensayo (quedan 9.8 s de holgura) y grabar el respaldo con `?auto=1`.
- La pantalla completa (`F`) y `P` (ventana emergente) piden gesto del usuario: no se pudieron comprobar sin ventana.
