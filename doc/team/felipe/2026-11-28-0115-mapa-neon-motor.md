# El inicio y el pitch pintan el mapa con la maqueta neon de Acceso

- **Persona:** Felipe Pacheco Zamorano (con Claude)
- **Fecha:** 2026-11-28 01:15
- **Issue / PR:** sigue a #124 (mapa de Alondra) / rama `cs/mapa-neon`, sin PR todavía
- **Archivos:** `web/src/components/mapa/diorama.tsx`, `web/src/components/mapa/neon/vuelo/{guion-neon,camara-guion,escena-guion,contextos}.ts`, cambios menores en `neon/vuelo/{escena,camara,maqueta,partitura,volumenes}.ts`, `neon/escenario.module.css`, `mapa/csp.test.ts`, `mapa/index.ts`

## Qué cambió
`Diorama` (inicio y pitch) ya no usa el pintor SVG/canvas viejo: dibuja con la maqueta neon de Alondra (atlas, edificios WebGL, arcos, pines, rótulos) gobernada por el mismo eje de tiempo del guion (`guion.ts`). Un instante `tc` muestra el mismo momento que antes: estado, baja a la zona, SEJUVE pregunta a Registro Civil y CEA (respuesta firmada en verde) y a Finanzas (la consulta llega y se rechaza: rojo solo ahí), resumen. `EscenarioNeon` en `/acceso/` queda igual píxel por píxel.

## Decisiones
- Una sola maqueta: `prepararMaqueta` (escena.ts) la comparten Acceso y el guion; la ciudad y el atlas se calculan una vez por página.
- El guion vive en funciones puras (`guion-neon.ts`, `camara-guion.ts`) con pruebas, como `partitura.test.ts`.
- Las 4 sedes del guion van destacadas; las otras 13 presentes con opacidad 0.42 (0.26 durante una consulta).
- Bajo el rótulo del custodio con resultado se lee "FIRMADO" (verde) o "RECHAZÓ" (rojo): la palabra, no solo el color.
- Tope de 6 contextos WebGL por página (`contextos.ts`); los demás mapas dibujan la ciudad en 2D. Se suelta el contexto al desmontar.
- `nombres` ahora pone los nombres de municipio en el plano general y se desvanecen al acercarse.
- `?muestra=nodos` ya no aplica al diorama (la lámina era de las marcas viejas). El pintor viejo (`pintor.ts`, `lienzo.ts`, etc.) se dejó sin uso, sin borrar.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
node foto.mjs "http://127.0.0.1:3381/acceso/?t=6" despues.png 1366 768 3500   # y t=0.5, t=20, antes/después
node foto-escena.mjs 3381 bloqueo-b 6 b.png 29141 1366 768                       # y consulta-a 2, 7, 9.5, 12
```
TypeScript sin errores, 48 archivos y 387 pruebas, build estático correcto. Acceso: 0 píxeles distintos en el mapa antes/después en los tres instantes. Landing arriba, en "pregunta" y en "bloqueo"; pitch con dos mapas a la vez (consulta-a) sin errores de consola ni CSP.

## Evidencia ISO / ley
No aplica. Es una simulación visual local con datos sintéticos.

## Para el pitch / Q&A
El mismo mapa de Querétaro en la entrada, la página de inicio y la presentación: la consulta a Finanzas llega y se rechaza por política.

## Pendiente
- Ajuste fino de landing y pitch (degradados `from-background` en tema claro sobre el fondo oscuro, tamaños de rótulo en el lienzo de 1920).
- En `MapasParalelos` del pitch, el mapa de CEA ya muestra a Registro Civil "FIRMADO" (el guion es secuencial).
- Decidir si se borra el pintor viejo.
