# El mapa ya no escribe estados: todo se entiende por color, forma y movimiento

- **Persona:** Felipe Pacheco Zamorano (con Claude)
- **Fecha:** 2026-11-28 (hora en el nombre del archivo)
- **Issue / PR:** sigue a #133 / rama `cs/mapa-sin-subtitulos`, sin PR
- **Archivos:** `web/src/components/mapa/neon/vuelo/{escena,rotulos-legacy,guion-acceso,escena-acceso,guion-neon,escena-guion}.ts`, `mapa/sedes.ts`, pruebas `guion-acceso.test.ts` y `subtitulos.test.ts` (nueva)

## Qué cambió
Felipe: "no diga falló y no firmado y cosas así, debe ser entendible a través de los colores, quítame esos subtítulos". Se quitaron todos los subtítulos de estado bajo los rótulos ("SÍ · FIRMADO", "NO · FIRMADO", "FIRMADO", "RECHAZÓ") en el login, la portada y el pitch, y en los dos pintores de rótulos (legacy y neon). El rótulo de Finanzas dice "SECRETARÍA DE FINANZAS" en todos lados; en el estilo por omisión (legacy) va en dos renglones: "SECRETARÍA DE" / "FINANZAS".

## Cómo se distingue cada estado sin texto
- Sí firmado: arco de vuelta verde (`--ok`); en el pin, ✓ verde más grande y un aro verde alrededor.
- "No" firmado (login): arco de vuelta punteado gris; ○ gris con aro gris. Nunca rojo.
- Rechazo de la Secretaría de Finanzas: cola roja que retrocede (sin cambios), − rojo con aro rojo, pin y edificio teñidos de rojo. En la portada y el pitch también se tiñen ahora el pin y el edificio de Finanzas.
- La marca del pin creció (proporcional al radio, trazo de 2 px) y lleva aro del color del estado; aplica a los dos estilos de rótulos.

## Decisiones
- `Marca.sub` se eliminó del motor; también `LEYENDA` (guion-neon), `LEYENDA_ACCESO` (ahora `MARCAS_ACCESO`, solo forma y tono) y las medidas y cajas de la segunda línea en `rotular()`.
- La Secretaría de Finanzas siempre en dos renglones en el estilo legacy (mismo cuerpo, letra y color): con el tamaño de protagonista una línea es demasiado ancha en 390 y en el login. El segundo renglón usa el hueco `sub` de `colocar()` (rotulos.ts), así cuenta en las cajas de choque. En `?rotulos=neon` sigue en una línea.
- `sedes.ts` (catálogo del mapa viejo) ahora dice "SECRETARÍA DE FINANZAS".
- No se tocó la dinámica del rechazo ni la vibración, ni `components/inicio/`, `mapa/guion.ts` o `components/pitch/` (sus textos propios, como "Finanzas la rechaza.", son de la escena).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I servir-csp.py web/out 3393
node foto-cdp.mjs "http://127.0.0.1:3393/acceso/?t=25.3" login-resumen.png 1440 900 3500
node foto-escena.mjs 3393 bloqueo-b 9 pitch-bloqueo-b-9.png 29411
```
TypeScript sin errores; 51 archivos y 433 pruebas. `subtitulos.test.ts` falla si algún archivo del motor neon o de los rótulos vuelve a tener un texto de estado, si `Marca` vuelve a aceptar `sub`, si las luces traen texto, o si Finanzas no se nombra completa. Capturas: login t=8.3, 19.9, 32.5 y resumen; portada en firmado (8.31) y bloqueo (17.81) a 1366, 390 y 1920; pitch `bloqueo-b` t=9 y `consulta-a` t=12. Sin errores de consola ni de CSP.

## Evidencia ISO / ley
No aplica. Simulación visual local con datos sintéticos.

## Para el pitch / Q&A
"Verde es una respuesta firmada; rojo, la Secretaría de Finanzas rechazó la consulta. El mapa no necesita palabras."

## Pendiente
- `components/pitch/README.md` todavía describe «FIRMADO» y «RECHAZÓ» bajo el rótulo; la escena `bloqueo-f` dibuja su propio poste con el nombre "FINANZAS" (texto de la escena, no del mapa). Decidir si se alinean.
- El pintor viejo sin uso (`pintor.ts`, `etiquetas.tsx`, `lamina.tsx`) aún tiene "Bloqueada"; no se muestra en ninguna página.
- Capturas sin WebGL (respaldo 2D); el edificio rojo con WebGL no se revisó en esta ronda.
