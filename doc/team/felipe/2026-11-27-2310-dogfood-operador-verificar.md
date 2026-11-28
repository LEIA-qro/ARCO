# Dogfood del operador: reintento sin CURP, límite por hora y detalles de Verificar y Mis trámites

- **Persona:** Felipe Pacheco Zamorano (fixer del dogfood, rol operador)
- **Fecha:** 2026-11-27 23:10
- **Issue / PR:** sin issue / rama `dogfood-fix/operador` (se junta con las demás ramas del dogfood)
- **Archivos:** `web/src/components/panel/verificar/{campos.ts,campos.test.ts,limite.test.ts,use-verify.ts,verify-view.tsx}`, `web/src/components/panel/lib/{api.ts,panel-state.ts}`, `web/src/components/panel/roles/operator-views.tsx`

## Qué cambió
- "Agrégala y verifica de nuevo" y "Reintentar" ya no dan "Esa CURP no tiene un formato válido": el campo vacío pide escribir la CURP otra vez y recibe el foco.
- Campos vacíos piden el dato; el foco va al primer campo con error y el error queda en `aria-describedby`; el folio en mayúsculas se acepta.
- El encabezado del resultado muestra el folio consultado, no el que se edita después.
- El límite por hora se libera en 0:00 (la cuota de la simulación vuelve a 0) y la espera sigue tras recargar.
- Anillo de foco en los botones de texto, comprobante legible a 390 px, resultado con ancho máximo, Mis trámites vacío con texto cierto y `?folio=` largo sin desborde.

## Decisiones
- La CURP sigue borrándose del estado al mostrar el resultado (no se decidió guardarla en memoria para el reintento: queda para Felipe).
- La validación salió a `campos.ts` (sin React) para probarla con vitest.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
249 pruebas en verde (nuevas: `campos.test.ts`, `limite.test.ts`). Guiones CDP antes/después contra `out/` servido en 3362: reintento, folio editado, envío vacío, folio en mayúsculas, límite con recarga y reloj adelantado 13 min.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
Ver `f-operador.md` del dogfood: decisiones de producto (guardar la CURP para el reintento, marcar bloqueados, móvil de Mis trámites) y hallazgos de zona común.
