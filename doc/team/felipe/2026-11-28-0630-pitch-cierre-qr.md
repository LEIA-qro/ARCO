# Pitch: el cierre termina con el QR de arco-mexico.site

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 06:30
- **Issue / PR:** sin issue / sin PR (rama `cs/pitch-cierre-qr`, sale de `cs/pitch-vista`)
- **Archivos:** `web/scripts/pitch-qr.mjs`, `web/src/components/pitch/escenas/cierre/{qr.tsx,qr-matriz.ts,qr-matriz.test.ts,comun.tsx,cierre-a.tsx}`, `web/src/components/pitch/README.md`

## Qué cambió
El cuadro final de `cierre-a` (sello marino, lockup, «Verificar sin copiar.», contador) se queda igual 4 s. Entonces, sin clic,
el lockup, el lema y el contador se corren 300 px a la izquierda y a la derecha entra el QR de `https://arco-mexico.site`
(blanco sobre el marino, módulos redondeados, ojos como el sello del logo) con `arco-mexico.site` debajo. Ese es el cuadro
que queda durante las preguntas.

## Decisiones
- Matriz precalculada en `qr-matriz.ts` (QR versión 3, 29×29, corrección H). La genera `node scripts/pitch-qr.mjs` con el codificador de `qrcode.react`, que ya era dependencia: se pide nivel Q y él lo sube a H porque cabe en la misma versión. Sin dependencias nuevas y sin red. `qr-matriz.test.ts` falla si el archivo se desfasa del generador.
- Dibujo propio en SVG (`qr.tsx`): 12 px de lienzo por módulo (348 px de lado), cubos al 94 % del módulo con radio de 0.24 módulos, ojos con marco redondeado de 1 módulo y centro redondeado, patrón de alineación con el mismo lenguaje. Zona de silencio de 4 módulos dentro de la caja.
- Sin glifo al centro: el lockup ya está al lado y así toda la corrección de errores queda para el proyector.
- Beat nuevo en vez de alargar el último: `{ dur: 1.6 }` (el sello, ahora encadena solo) + `{ dur: 1.4, delay: 4, hold: 4 }`. Ir atrás desde el final sigue tardando lo mismo y no hace falta otro clic. Nota nueva para la vista de presentador.
- `SelloFinal` recibe `qr` (el beat) como prop opcional; las otras cinco opciones de cierre no cambian.
- La onda: máscara radial que crece desde el ojo de arriba a la izquierda, escrita por ref; al terminar la máscara se quita.
- El puerto 3392 estaba ocupado por el servidor de otro worktree (`sol-login`); se sirvió en 3387 y no se tocó el otro.

## Cómo se probó
```
cd web && node scripts/pitch-qr.mjs        # qr-matriz.ts listo: https://arco-mexico.site · versión 3 · nivel H · 29×29
npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py out 3387
node <scratchpad>/pitch/foto-escena.mjs 3387 cierre-a 16.4 final-1920.png 29158
node <scratchpad>/pitch/cierre-qr/deco/leer.mjs final-1920.png …   # jsQR 1.4 + pngjs, instalados fuera del repo
```
Todas las capturas de la ESCENA decodifican exactamente `https://arco-mexico.site` con jsQR: 1920×1080, 1366×768, tema claro
(las dos medidas), movimiento reducido, reducida al 35 % (672×378 y 478×268), al 20 % (384×216), desenfoque gaussiano
σ=2.5 y σ=5, 35 % + desenfoque σ=1.2, y la corrida en vivo (`?auto=1`) a los 16 s. Sin errores de consola ni de CSP.
Duración en automático: cierre 11.0 s → 16.4 s; pitch 2:43.7 → 2:49.1 (tope 3:00).

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«La web está en arco-mexico.site; el QR queda en pantalla mientras preguntan.»

## Pendiente
- Probar con teléfonos reales frente al proyector de la sede (distancia, brillo, keystone). No se hizo.
- El QR es claro sobre oscuro (negativo). Las cámaras de iPhone y Android lo leen; un lector que solo acepte oscuro sobre claro no
  (con jsQR en modo «sin invertir» no decodifica). Si en la prueba real falla algún teléfono, la salida es una placa blanca con
  módulos marinos: un cambio de color en `qr.tsx`, misma matriz.
- Confirmar que `https://arco-mexico.site` responde el día del pitch (aquí no se abrió: sin red).
