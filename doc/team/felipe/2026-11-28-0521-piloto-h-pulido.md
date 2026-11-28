# Pitch: `piloto-h` pulida (más zoom, riel y conector circular) y el mismo conector en `que-es-c`

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28
- **Issue / PR:** sin issue / sin PR (rama `cs/pitch-piloto-pulido`, sobre `cs/pitch-demo-limpia`)
- **Archivos:** `web/src/components/pitch/escenas/conector.tsx` (nuevo), `web/src/components/pitch/escenas/piloto/piloto-h.tsx`, `web/src/components/pitch/escenas/que-es/que-es-c.tsx`

## Qué cambió
- **Conector único** (`escenas/conector.tsx`): círculo azul `--signal` con el glifo de ARCO (glifo = 68 % del diámetro) y un anillo de 6 px del color del fondo. Lo usan `piloto-h` (radio 120 del plano) y `que-es-c` (240 px), en vez del cuadro redondeado.
- **`piloto-h`, parte 2:** la cámara ya no se aleja a toda la cuadra. Recorre la fila a escala 0.62 (antes 0.38), una toma por dependencia que se suma, y termina a 0.46 en las cuatro conectadas con DIF asomando. Los nombres siguen a la cámara, a 42 px.
- **`piloto-h`, conexión:** cada conector baja 90 unidades del plano y entra con un codo de radio 60 a un riel azul común (4 px, el mismo trazo que la lectura). El riel se dibuja hasta cada dependencia cuando se suma.
- **`que-es-c`:** fuera «solo lectura» y «Conector ARCO». «Documentos copiados 0» es una sola línea con la misma línea base: texto a 60 px y el 0 a 176 px, alineado a la derecha con los dos «Sí»; entra con opacidad y escala.

## Decisiones
- El zoom se hace con paneo (tres tomas y un plano final) porque las cuatro juntas no caben más grandes que 0.46 dentro de la zona segura.
- Las bajadas se descubren con un `clipPath` por conector; el riel y la lectura cambian su `d` por cuadro. Sin `setState`, mismo `?t=` mismo cuadro.
- El nombre de un edificio se apaga si su centro queda a menos de 60 px del margen (así DIF no sale cortado en el plano final).
- El codo de la primera dependencia dobla hacia las que vienen; los demás, hacia el riel que ya existe.
- Duración de `piloto-h`: el beat 2 pasa de 4.4 a 5.0 s (+0.6 s). `que-es-c` no cambia de duración ni de notas.
- `Rotulo` ya está apagado en esta base; no se repuso.
- Impeccable `polish` / `critique` en el mismo hilo; `impeccable detect`: 0 hallazgos.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3396
node <scratchpad>/pitch/foto-escena.mjs 3396 piloto-h 16 <salida.png> 29157
```
`tsc` limpio; 441 pruebas en 52 archivos pasan; build con 104 hashes de CSP. Capturas antes y después en `<scratchpad>/pitch/piloto-pulido/` (1920×1080, 1366×768, tema claro, movimiento reducido, `?zonas=1`), todas con código 0.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No se vio en movimiento: solo instantes congelados. Falta ver el paneo corrido y con ←.
- Las otras escenas `que-es-*` (archivadas) no se tocaron; siguen con su conector anterior.
