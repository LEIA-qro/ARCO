# Referencias del pitch: notas al pie chicas, de bajo contraste y en una esquina

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 01:05
- **Issue / PR:** sin issue / sin PR (rama `cs/pitch-referencias`)
- **Archivos:** `web/src/components/pitch/piezas/fuente.tsx`, `piezas/mapa-pitch.tsx`, `piezas/index.ts`, `lienzo.tsx`, `README.md`, y 14 escenas (`cierre/comun.tsx`, `cierre/cierre-a…f`, `gancho/gancho-c`, `piloto/piloto-b`, `piloto/piloto-c`, `valor/valor-a`, `valor/valor-c`, `bloqueo/mapa-grande`, `tamper/tamper-e`)

## Qué cambió
- `Fuente` es la única pieza de referencia: 18 px, peso normal, una línea, `text-foreground/40` en oscuro, `/55` en claro, `text-white/45` sobre el marino del sello. Va a 96 px de los lados y 56 px de abajo (la línea del rótulo). Props: `esquina` (`abajo-izquierda` | `abajo-derecha`), `sobre` (`fondo` | `marino`), `lineas` (dos referencias en la misma esquina, cada renglón con su opacidad si hace falta). Ya no acepta `className`, `style` ni `abajo`.
- El crédito INEGI del pitch usa `Fuente` en la esquina del lienzo (`MapaPitch atribucion="abajo-derecha"` por omisión, o `false` y `CREDITO_MAPA` en la `Fuente` de la escena). `components/mapa/` no se tocó: `/` y `/acceso/` siguen igual.
- Antes había 30 escenas con referencia y 13 variantes locales. Ahora son 31 escenas (tamper-e mostraba el mapa sin crédito), todas con el mismo estilo.

## Decisiones
- Abajo a 56 px y no a 96 px: probé primero a 96 px y la nota quedaba pegada a la rejilla de gancho-f y dentro de la caja del mapa en consulta-a. El contenido llega hasta la zona segura de 96 px, así que la nota va en la franja del margen, alineada con el rótulo. 56 px es el 5.2 % del alto, dentro del área segura de título de un proyector.
- Si la escena tiene rótulo (abajo a la izquierda), la referencia va abajo a la derecha: valor-a, valor-c, gancho-c, piloto-b, cierre-c y cierre-e. Antes valor-a, valor-c, cierre-e y gancho-c tenían la fuente encimada o casi encimada con el rótulo.
- Cuando hay cifra y mapa en la misma esquina, van en una sola `Fuente` con `lineas`: gancho-c, piloto-b, valor-c y cierre-c.
- Las fuentes que iban debajo de los contadores (cierre-c, cierre-e, piloto-b y piloto-c) pasaron a la esquina, para que todas se vean igual.
- En cierre-c el crédito del mapa se apaga al entrar el sello. El marino está al 92 % y antes se transparentaba.
- No acorté ninguna fuente: las de gancho-d y gancho-e ya eran cortas, y en las demás la tasa por segundo no aparece en grande.
- Saqué `FuenteMarino` (`cierre/comun.tsx`) y puse `<Fuente sobre="marino">` en su lugar.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # verde; 366 tests
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3362
node <scratchpad>/pitch/referencias/escanear.mjs …           # mide posición, tamaño y opacidad de cada referencia en 52 escenas × 24 instantes
bash <scratchpad>/pitch/referencias/lotes.sh 3362 … 1920 1080 …   # 36 capturas, más 8 a 1366×768 y 4 en tema claro
```
El escaneo de después da 18 px en todas, la misma esquina y los mismos márgenes. Revisé las capturas y ninguna referencia se encima con el contenido, el rótulo o el contador.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
Cada cifra en pantalla sigue con su fuente visible, pero como nota al pie: no compite con el mensaje.

## Pendiente
- Felipe: revisar en la pantalla grande de verdad que el 40 % se lea de cerca. Si el proyector lava los negros, usar `?tema=claro`, que queda al 55 %.
- No revisé que las piezas de otras ramas de escenas que todavía no están en `main` usen `Fuente` sin `className`/`style` (ya no compilan si lo hacen).
