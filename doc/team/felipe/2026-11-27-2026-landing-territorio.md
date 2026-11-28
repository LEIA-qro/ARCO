# Landing "territorio": la página de inicio ocurre sobre el mapa de Querétaro

- **Persona:** Felipe Pacheco Zamorano (con agentes: líder + constructor de secciones + crítico)
- **Fecha:** 2026-11-27 20:26
- **Issue / PR:** sin issue / sin PR (rama local `cs/landing-4`, propuesta 4 de 5)
- **Reemplazada por:** `2026-11-27-2130-landing-territorio-motor-compartido.md`. Felipe eligió esta propuesta con una condición: un solo mapa, el del login. El escenario propio, su cámara y su placa (y las oficinas de la CEA en Amealco y Cadereyta) se quitaron; esta nota queda como historia de la propuesta.
- **Archivos:** `web/src/app/page.tsx`, `web/src/app/pitch/page.tsx`, `web/src/components/inicio/` (`inicio.tsx`, `momentos.tsx`, `cabecera.tsx`, `pie.tsx`, `territorio/{escenario.tsx,camara.ts,camara.test.ts,placa.tsx,nombres.ts,municipios.ts}`)

## Qué cambió
`/` ya no redirige al acceso: es una landing con un solo mapa de Querétaro fijo detrás de la página. Arriba, el estado entero respira y las consultas cruzan el estado en arco (capital → oficinas regionales de la CEA en Amealco y Cadereyta). Al bajar, la cámara entra a la capital y cada sección ancla un momento: la pregunta (SEJUVE → Registro Civil), el sí firmado (vuelve verde; luego CEA), el bloqueo (Finanzas levanta su cerca) y el cierre con los tres arcos. `/pitch/` es solo un marcador.

## Decisiones
- Se reutilizan la técnica y las marcas del login (`acceso/mapa/escena.ts`, `marcas.tsx`, `rotulos.ts`, `etiquetas.tsx`, `sedes.ts`, `queretaro.ts`) importándolas, sin modificarlas.
- La cámara la mueve el scroll (punto continuo 0–4 entre los centros de las secciones, suavizado); los momentos se disparan al cruzar un umbral y corren en tiempo real (no se "raspan" con el scroll).
- ARCO como imagen: cada arco que termina queda como puente fino con plomadas al suelo; el exitoso en verde `--ok`, el bloqueado rojo punteado hasta la cerca. Sin acueducto literal ni escudos.
- De cerca se reconoce Querétaro: los 18 municipios (INEGI) con nombre, colocados por muestreo de lo visible (punto en polígono), límite punteado, Querétaro y Corregidora teñidos, mancha urbana INEGI tenue con máscara radial. Sin vialidades: no hay dato local confiable.
- Celular: el mapa vive en la mitad de arriba, el texto en la de abajo; sedes de presencia (DIF, AMEQ, USEBEQ) fuera en celular y desde el bloqueo.
- Sin dependencias nuevas.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -m http.server 3324 --bind 127.0.0.1   # en web/out
zsh <scratchpad>/landing/l4/fotos.sh 1920 1080 oscuro   # capturas CDP por sección
```
tsc sin errores; 78 pruebas (incluye `camara.test.ts`); build estático OK. Capturas a 1920/1366/390 en claro y oscuro, revisadas en dos rondas con el crítico; tras la segunda se corrigieron los rótulos en celular (pegados a su poste), el arco bloqueado más alto que el de Registro Civil y la respuesta que vuelve por el mismo arco. `?p=<0..4>` fija la cámara con los momentos resueltos; `?t=<s>` congela el reloj.

## Evidencia ISO / ley
No aplica (página de presentación). El texto cita `SEJUVE-JUVENTUDES-2026 · LPDPPSO Qro, art. 64 fr. II` tal como está en el BLUEPRINT.

## Para el pitch / Q&A
"Todo pasa en Querétaro: la consulta viaja en arco entre dependencias y regresa un sí firmado; lo que no tiene finalidad se queda en la cerca de Finanzas."

## Pendiente
- Ver el scroll y las animaciones en un navegador real (el headless corre lento el reloj).
- Registro Civil y Finanzas están casi alineados desde SEJUVE: el arco bloqueado va 45 % más alto para separarlos.
- `/mis-datos/` lo construye otro equipo; aquí solo se enlaza.
