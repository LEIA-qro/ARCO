# Prueba: rótulos de dependencias al estilo del mapa anterior sobre la maqueta neon

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 01:56
- **Issue / PR:** sin issue / sin PR (rama `cs/mapa-neon-rotulos`, sale de `cs/mapa-neon`; es una prueba para comparar)
- **Archivos:** `web/src/components/mapa/neon/vuelo/rotulos-legacy.ts` (nuevo), `web/src/components/mapa/neon/vuelo/escena.ts`, `web/src/components/mapa/neon/vuelo/escena-guion.ts`

## Qué cambió
Los rótulos de las dependencias en el mapa neon (Acceso, portada y pitch) se pintan como en el mapa anterior. Los pines, arcos, edificios y colores de sede no cambian. `?rotulos=neon` en la URL vuelve a los rótulos de la maqueta sin recompilar.

Cómo era el rótulo anterior (de `pintor.ts`, `etiquetas.tsx`, `rotulos.ts`, `sedes.ts`) y cómo quedó aquí:
- Sigla en Poppins SemiBold 600, mayúsculas, interletra 0.01em. Sin placa y sin línea guía: halo de 6 px del color de fondo (`--muted` oscuro, `#17181A`) bajo el texto.
- Cuerpo `fs = redondeo(entre 17 y 26, ancho del mapa / 50)`. SEJUVE `fs × 1.1`; Registro Civil, CEA y Finanzas `fs`; las demás `máx(14, fs × 0.72)` y en gris (`#AAB3BE`); las fuertes en `#F3F4F5`.
- Textos: SEJUVE, REGISTRO CIVIL, CEA, FINANZAS, DIF, AMEQ, USEBEQ. Para las que el mapa anterior no tenía: su sigla (SEGOB, SEDEQ…) y "STI" en lugar de "STI · GOBIERNO DIGITAL".
- Posición: al lado de la cabeza del pin, con los lados preferidos de cada sede de `sedes.ts`, luego diagonales, luego más lejos. Usa el mismo `colocar` de `rotulos.ts`. Si no cabe sin encimarse, no se dibuja.
- Segunda línea bajo la sigla en Geist 600 a `máx(14, fs × 0.72)`. El mapa anterior solo tenía "Bloqueada"; se conservan "FIRMADO" y "RECHAZÓ" de la maqueta con su color.

## Decisiones
- Estilo anterior por omisión y `?rotulos=neon` para el de la maqueta: es lo que Felipe quiere ver primero. El camino neon no se tocó (la captura del pitch con `rotulos=neon` es idéntica byte a byte a la de antes).
- El texto vive en un solo lugar: `SIGLAS` en `rotulos-legacy.ts`. Hoy dice "FINANZAS" como el mapa anterior; el resto de la web usa "Secretaría de Finanzas" (PR 128).
- Los papeles (quién va grande y quién gris) son los del mapa anterior también en Acceso, aunque ahí vuelan consultas entre las 17 sedes.
- Las fuertes se colocan primero; las de presencia después y no pisan ninguna cabeza ni rótulo. Los rótulos esquivan la curva si hay otro lugar.
- Se recuerda el lado del cuadro anterior para que el rótulo no salte de lado con la cámara en movimiento.
- No se igualó: el pin sigue siendo el de la maqueta (chico, de color), no la cabeza grande con poste del mapa anterior; por eso el rótulo queda más cerca del pin. El halo oscuro se nota más sobre la maqueta gris que sobre el fondo casi negro de antes.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3387
<scratchpad>/neon/rotulos/fotos.sh antes|despues   # /acceso ?t=0.5, 6, 20; portada inicio/pregunta/firmado/bloqueo; pitch consulta-a t=7 y 12, bloqueo-b t=6; a 1920, 1366 y 390
```
tsc sin errores, pruebas en verde, build completo. 30 capturas antes y 30 después revisadas a ojo.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Felipe decide cuál estilo se queda. Si se queda el anterior, definir si el pin dice "FINANZAS" o "SECRETARÍA DE FINANZAS".
- En la portada a 1366 el rótulo de Registro Civil y el de Finanzas a veces caen debajo del pin, sobre su edificio encendido (no caben a la derecha y a la izquierda está la curva).
- No se revisó el movimiento en vivo (solo instantes fijos): falta ver que los rótulos no brinquen durante el vuelo.

## Actualización 02:20: sin contorno, cuatro variantes por URL
A Felipe no le gustó el borde oscuro alrededor del texto (ni el halo de 6 px del anterior ni el trazo de la maqueta). Se quitó y quedó conmutables por URL en `neon/vuelo/halo.ts`, para los dos estilos y los dos modos, también en "FIRMADO" / "RECHAZÓ":
- `?halo=sombra` (por omisión): sin trazo; sombra difusa en dos pasadas (13 px ×3 y 4 px ×2, color `#04080b`).
- `?halo=placa`: placa redondeada `#070b0f` al 64 %, relleno 7×4 px, radio 7, sin borde.
- `?halo=velo`: degradado radial oscuro detrás del rótulo, sin forma de placa.
- `?halo=ninguno`: texto a secas. `?halo=trazo`: el contorno original de cada estilo, como referencia (con `rotulos=neon&halo=trazo` la captura del pitch es idéntica byte a byte a la original).

Decisiones:
- La sombra se pinta una vez por texto (clave: fuente, interletra, línea base, dpr, texto) a un lienzo chico y cada cuadro se copia con `drawImage`; el texto va encima con `fillText`, nítido. No se guarda mientras la fuente no carga.
- Primero se pintan todos los fondos y después todos los textos, para que una placa no tape la sigla vecina.

Medición (Brave sin ventana, 1366×768, `/acceso/?movimiento=completo`, 360 cuadros): 16.67 ms de media, p95 16.70, 0 cuadros de más de 20 ms con `ninguno`, `trazo`, `sombra` y `placa` (la corrida de `velo` no dio lectura). En una prueba sintética con rasterizado por software, 17 rótulos cuestan ~0.75 ms por cuadro tanto con `shadowBlur` directo como con la caché: ahí la caché no se nota; no se pudo medir con GPU real.

```
<scratchpad>/neon/rotulos/fotos-halo.sh    # sombra, placa, velo, ninguno: portada bloqueo y firmado, login t=20, pitch bloqueo-b t=6 a 1366; portada bloqueo a 1920
cd web && npx tsc --noEmit && npm test && npm run build
```
