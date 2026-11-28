# Pitch: tres opciones nuevas de «valor» sobre el riesgo (valor-g, valor-h, valor-i)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 04:11
- **Issue / PR:** sin issue / rama `cs/pitch-valor-riesgo` (sin PR: lo decide Felipe)
- **Archivos:** `web/src/components/pitch/escenas/valor/{riesgo.tsx,valor-g.tsx,valor-h.tsx,valor-i.tsx,index.ts}`, `doc/design/pitch/ideas/escenas.json`, `web/src/components/pitch/catalogo.json`

## Qué cambió
El laboratorio del pitch tiene tres opciones más del momento «valor». Las tres dicen lo mismo: una brecha de datos en Latinoamérica cuesta en promedio USD 2.76 M, y hoy el mismo expediente está guardado en varias dependencias; con ARCO lo guarda solo su dueña (de 4 lugares a 1).
- `valor-g` «La superficie se encoge»: una franja de tinta cubre las cuatro dependencias y se retira hasta la dueña; la cifra entra al final.
- `valor-h` «La cifra y lo que cuelga»: la cifra fija y enorme; cuelgan cuatro copias, se sueltan tres y el contador baja de 4 a 1.
- `valor-i` «Hoy y con ARCO»: las mismas cuatro dependencias al centro; a la izquierda 4 guardan el expediente, a la derecha 1 y tres insignias verdes de respuesta firmada.
Las opciones `valor-a…f` no se tocaron. `archivo.ts` tampoco.

## Decisiones
- La cifra sale una sola vez por pantalla, nunca encima de cada dependencia: cuatro precios juntos se leen como suma (4 × 2.76 M), que está prohibido.
- Queda 1, nunca 0: la dueña sigue guardando el expediente.
- «Expuesto» sin rojo ni ámbar: tinta plena (encendido) frente a contorno punteado (ya no está). El verde solo en `valor-i`, como la insignia de respuesta firmada del producto. El azul solo en el contador de `valor-h`.
- Las cuatro dependencias son las de la demo y el rótulo dice «Ejemplo · datos de prueba»: no se afirma cuántas guardan copias en el estado. `valor-h` no lleva nombres.
- Registro Civil va como dueña del expediente (es la custodia del acta en la demo).
- `valor-g` sigue el orden de la voz (gasto duplicado, luego riesgo y cifra). `valor-h` y `valor-i` abren con la cifra: piden decir primero la frase de los «casi 3 millones».
- La franja de `valor-g` se recorta con dos `transform` opuestos (caja y contenido), sin animar ancho ni `clip-path`.
- Crítica y destilado con `impeccable` en un solo contexto (sin subagentes, por instrucción): se descartaron el precio por dependencia, los rótulos «Hoy / Con ARCO» en g y h, y los nombres en h; la cifra sola se centra en el primer beat de h e i.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3395
node <scratchpad>/pitch/foto-escena.mjs 3395 valor-g 23 <salida.png> 29156
impeccable detect --json web/src/components/pitch/escenas/valor/valor-{g,h,i}.tsx
```
`tsc` limpio, 430 pruebas en verde, build con CSP (99 hashes). 41 capturas sin errores de consola ni de CSP: por opción, 6 o 7 instantes a 1920×1080, 1 a 1366×768, tema claro, movimiento reducido y `?zonas=1`. Detector: sin hallazgos.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Una brecha en Latinoamérica cuesta en promedio casi 3 millones de dólares. Hoy ese riesgo está en cada dependencia que guarda una copia; con ARCO queda en una sola.» Nunca «ahorramos 2.76 M» ni multiplicar por dependencias.

## Pendiente
- Felipe elige una (o ninguna) y actualiza `archivo.ts`.
- La voz de `doc/pitch.md` no dice todavía «menos dependencias con copia, menos lugares donde puede ocurrir»: las notas de `valor-h` y `valor-i` lo proponen; lo fija quien lleve el guion.
- No se vio en proyector real ni corriendo en vivo con clics (solo cuadros congelados con `?t=`).
