# Pitch: `piloto-h` con un glifo por dependencia, un solo encuadre de la fila y riel limpio

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28
- **Issue / PR:** sin issue / sin PR (rama `cs/pitch-piloto-glifos`, sobre `cs/pitch-vista`)
- **Archivos:** `web/src/components/pitch/escenas/piloto/piloto-h.tsx`, `web/src/components/pitch/escenas/piloto/dependencias.tsx` (nuevo)

## Qué cambió
- **Glifo por dependencia** (lucide-react 1.82, ya en el proyecto): Registro Civil `ScrollText`, SEJUVE `GraduationCap`, CEA `Droplet`, Secretaría de Finanzas `Landmark`, DIF `HeartHandshake`, AMEQ `BusFront` (fuera de cuadro en el plano final), USEBEQ `BookOpen` (definido, sin usar). 300 unidades del plano, trazo 1.6; gris mientras no se conecta, claro cuando su conector se asienta.
- **Fondo propio detrás del glifo:** renglones generados con semilla por id (FNV + mulberry32, sin `Math.random`), en tres formas (ficha, tabla, escrito) con número de renglones, largos, columnas y sangrías distintos. Se desvanece hacia el centro con una máscara radial para no competir con el glifo. Lo llevan la fila y las dos filas vecinas.
- **Un solo encuadre:** después del acercamiento a Registro Civil la cámara hace un único movimiento (1.0 s) al plano de la fila, escala 0.44, y se queda quieta. SEJUVE, CEA y Finanzas se suman una cada 0.5 s.
- **Riel:** una sola línea horizontal y una bajada por conector. Las de los extremos entran con codo (radio 60); las de en medio bajan a escuadra. Ya no hay trazo doble.
- **Fuera «solo lectura».** El tramo azul entre el conector y el recinto se queda.
- **Duración:** 15.0 s en automático (antes 20.0): beat 0 1.8 + 3.0 de espera; beat 1 3.8 (encadena); beat 2 2.8 + 3.6 de espera.
- Notas: «Y es viable: ya opera en Estonia…», «…corre sobre los sistemas actuales…», «…y es modular.»

## Decisiones
- Escala 0.44 y no más: es lo máximo con las cuatro dentro de la zona segura; DIF asoma en gris y su nombre queda sobre la línea del margen derecho.
- Solo queda una ida y vuelta (SEJUVE ↔ Registro Civil) mientras se suman las últimas; con la cadencia nueva dos se encimaban.
- La parte 1 se queda como estaba, sin la caja interior: de lejos los recintos van vacíos.
- `escenas/conector.tsx` y `que-es-c` no se tocaron.
- Impeccable `polish` / `critique` en el mismo hilo; `impeccable detect`: 0 hallazgos.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3396
node <scratchpad>/pitch/foto-escena.mjs 3396 piloto-h 14 <salida.png> 29157
```
`tsc` limpio; 442 pruebas en 52 archivos pasan; build con 104 hashes de CSP. 13 capturas en `<scratchpad>/pitch/piloto-glifos/despues/` (1920×1080, 1366×768, tema claro, movimiento reducido, `?zonas=1`), todas con código 0 y todas revisadas. Ojo: con más de tres capturas en paralelo `foto-escena.mjs` puede fotografiar antes de que se aplique `?t=` (pasó una vez); se tomaron en tandas de tres.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No se vio en movimiento: solo instantes congelados.
- Si Felipe prefiere otro glifo para SEJUVE (`GraduationCap` puede leerse como educación), se cambia en `dependencias.tsx`.
