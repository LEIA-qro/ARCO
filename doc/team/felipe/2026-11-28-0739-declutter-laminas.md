# Declutter (Impeccable distill) de la ficha técnica (arriba) y de la lámina X-Road

## Qué cambió
- `ficha-a.tsx`, solo el diagrama de arriba: fuera «pregunta» (bajo SEJUVE), «solo lectura», los subtítulos de las flechas («con su finalidad, en una política firmada», «por la dependencia que tiene el dato») y los íconos de las bitácoras. Quedan «Pregunta de sí o no», «Sí o no, firmado», «tiene el dato», «Bitácora» ×2. Stack y criptografía sin tocar.
- `xroad-escena.tsx`: subtítulo «ARCO va encima: X-Road es el camino; …» → «X-Road es el camino; ARCO decide qué viaja.»; «ARCO · qué viaja» → «ARCO»; «X-Road · el camino» → «X-Road»; «Una pregunta de sí o no» + subtítulo → «Pregunta de sí o no»; «mensaje cifrado y firmado entre instituciones» → «cifrado y firmado»; fuera la fila «Paquete de evidencia / El ciudadano ve quién consultó» y todos los íconos (glifos de nombres, servidor, candado, bitácora). Remate igual.

## Decisiones
- Una idea por pantalla; sin «compatible/integrado/funciona con»; sin rojo. Tamaños ≥ 28 px.

## Cómo se probó
- `npx tsc --noEmit` ok · `npm test` 56 archivos / 477 pruebas ok · `npm run build` ok.
- Capturas antes/después con CSP real (puerto 3381).

## Evidencia ISO / ley
- n/a

## Para el pitch / Q&A
- La evidencia y el rastreador ya no salen en X-Road; si preguntan, se cuentan de voz.

## Pendiente
- Revisar en tema claro en la sala.
