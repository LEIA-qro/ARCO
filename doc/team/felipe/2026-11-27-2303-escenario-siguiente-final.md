# Escenario: "Siguiente" se apaga en la última escena

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:03
- **Issue / PR:** #96
- **Archivos:** `web/src/components/panel/demo/demo-stage.tsx`

## Qué cambió
Al llegar a "5 de 5", Pausa y Siguiente quedaban activos alrededor de un segundo antes de cambiar por "Repetir demostración" y "Ver red en vivo". Ahora se apagan en cuanto empieza la última escena.

## Decisiones
- Ese segundo es la espera que deja asentar la partitura antes de detenerla (PR #82); se conserva, solo se apagan los botones.
- El "salto" de paso con clics rápidos no se cambió: cada clic en Siguiente termina el paso en curso, así que dos clics seguidos avanzan dos pasos. Es el comportamiento del clicker del presentador, no un fallo. No se agregó debounce.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
241 pruebas en verde. Build servido con la CSP real, Brave sin ventana en `/panel/demo/?rol=dpo&paso=5`, registrando el pie cada 100 ms: "4 de 5" con Pausa y Siguiente activos → "5 de 5" con ambos apagados → "Repetir demostración".

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Si el equipo prefiere que clics muy seguidos no avancen dos pasos, es una decisión de Felipe (riesgo: el clicker se sentiría lento).
