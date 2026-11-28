# Pitch: las seis escenas del momento «solución» (terminal bancaria → sí firmado)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 22:57
- **Issue / PR:** — / sin PR (rama `cs/pitch-solucion`)
- **Archivos:** `web/src/components/pitch/escenas/solucion/` (`comun.tsx`, `solucion-a.tsx` … `solucion-f.tsx`, `index.ts`)

## Qué cambió
- Seis escenas del momento 0:50–1:10, registradas en `escenas/solucion/index.ts`:
  - `solucion-a` Terminal que da el Sí (híbrida, 4 beats): lockup → tarjeta entra a la terminal, «aprobado» en marino → la pantalla crece y se vuelve el comprobante «Sí» firmado → el Sí se encoge y queda «0 documentos copiados».
  - `solucion-b` Terminal que se traduce (híbrida, 4): tarjeta/terminal/banco → CURP/SEJUVE/Registro Civil; «aprobado» → «sí · firmado» con «fundamento legal»; «El documento nunca sale de su dueño.»
  - `solucion-c` Viaja la pregunta (ui, 4): figura de landing-1 a escala de lienzo; las dos preguntas cruzan a la vez, vuelven dos «Sí · firmado», la cámara se acerca al expediente de Registro Civil.
  - `solucion-d` Primer arco en el mapa (mundo, 4): `MapaPitch` hasta `MOMENTOS.firmado`, lockup arriba, una idea por beat en la columna izquierda.
  - `solucion-e` Banco contra ARCO (híbrida, 3): pantalla partida, dos flujos simultáneos, «aprobado» neutro y «sí · firmado» verde.
  - `solucion-f` Saltarse la analogía (datos, 2): lockup y «0 documentos copiados».
- `comun.tsx`: tarjeta, terminal y banco sin marca; el comprobante de landing-3 reimplementado (destilado) y el expediente de landing-1, todo dentro de la carpeta.

## Decisiones
- Comprobante y figura se REIMPLEMENTAN (no se importa de `l3`/`l1`): esas ramas no están en `cs/pitch-solucion` y la figura corre con su propio reloj.
- «aprobado» del banco en marino/neutro; el verde `ok` solo cuando ya es la respuesta firmada de ARCO.
- En pantalla «0 documentos copiados», nunca «cero datos».
- Fundamento: solo «fundamento legal» (nunca el `legal_basis` crudo con «__»).
- solucion-c: preguntas en paralelo (como el sistema real), no en serie; Finanzas no aparece (es el momento bloqueo).
- solucion-d: la idea pedía que el PDF de Registro Civil intente seguir al sí; no se puede sin dibujar encima del mapa en la posición de la sede. Queda en la voz.
- Impeccable distill: fuera «Comprobante de consulta» (el glifo y el sello bastan), un solo «con fundamento legal» en c, fuera «El acta se queda donde está» en d.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3383
node <scratchpad>/pitch/foto-escena.mjs 3383 <id> <t> <png> 32103 [1366 768]   # secuencial
```
Capturas en `<scratchpad>/pitch/equipos/solucion/`: 25 a 1920×1080 y 12 a 1366×768, sin errores de consola ni de CSP.

## Evidencia ISO / ley
No aplica (presentación). El fundamento citado en código es LPDPPSO-Qro art. 64 fr. II (el de la configuración firmada).

## Para el pitch / Q&A
"Como una terminal bancaria: SEJUVE no se queda con tu acta; Registro Civil le responde solo un sí firmado."

## Pendiente
- No visto en movimiento real ni en proyector; solo cuadros congelados con `?t=`.
- solucion-d depende de los tiempos de `components/mapa/guion.ts`; si cambian, ajustar `M`.
