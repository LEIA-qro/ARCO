# Escenario: la última escena queda quieta y con salida

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:32
- **Issue / PR:** #79
- **Archivos:** `web/src/components/panel/demo/demo-stage.tsx`, `web/src/components/panel/partitura/partitura.tsx`

## Qué cambió
Al terminar la demostración, la partitura se detiene (antes el eje de tiempo seguía corriendo y parecía que algo cargaba) y el pie cambia Pausa / Siguiente apagado / ícono de reinicio por dos botones: "Repetir demostración" y "Ver red en vivo".

## Decisiones
- `Partitura` recibe `frozenAt` opcional: con él, su reloj queda en ese instante. Sin él se comporta igual que antes (Red en vivo no cambia).
- No se agregó el resumen que propone el issue: los tres contadores de arriba ya dicen 2 sí/no, 1 bloqueada, 1 alteración, y quedan a la vista en el cierre.
- "Repetir demostración" vuelve a correr directo (no regresa al paso 0).
- Los 502 de `/panel/demo/` no son de la web estática: son del hosting/despliegue y no se tocan aquí.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
200 pruebas en verde. Build servido con la CSP real, Brave sin ventana en `/panel/demo/?rol=dpo&paso=5`: se ven los dos botones y el HTML de la partitura es idéntico 3.5 s después (no avanza).

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No se probó la corrida a ritmo normal de principio a fin ni el clic en "Repetir demostración" (solo el salto con `?paso=5`).
- 502 intermitente del despliegue: lo revisa quien despliega.
