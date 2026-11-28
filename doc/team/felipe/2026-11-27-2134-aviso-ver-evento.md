# "Ver evento" en los avisos de consulta bloqueada

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:34
- **Issue / PR:** #78
- **Archivos:** `web/src/components/panel/lib/alerts.ts`, `web/src/lib/permisos/derivar.ts`, `web/src/lib/permisos/derivar.test.ts`

## Qué cambió
El aviso de consulta bloqueada o incidente trae un botón "Ver evento" que lleva a ese suceso en una vista que el rol sí puede ver.

## Decisiones
- El destino sale de los permisos del rol (`rutaDeSuceso`), igual que el salto por tx de ⌘K: bitácora filtrada por la transacción (DPO, Ciberseguridad), eventos (Admin) o, si no tiene ninguna o el incidente no trae transacción, su bandeja (Alertas / Incidentes).
- No se usó `/panel/red?tx=` que sugiere el issue: Red en vivo es solo de demo y no está en sesiones reales.
- En el Escenario el botón saca al presentador de la demostración; es lo que pide el issue.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
204 pruebas en verde (4 nuevas de `rutaDeSuceso`). Build servido con la CSP real, Brave sin ventana en `/panel/demo/?rol=dpo&paso=2`: el aviso muestra "Ver evento" y el clic abre `/panel/bitacora` filtrada con las 2 entradas de esa consulta.

## Evidencia ISO / ley
A.8.16 (seguimiento de actividades): del aviso a la entrada de bitácora en un clic.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Solo se probó en pantalla con DPO en simulación; Supervisor, Ciberseguridad y Admin quedan cubiertos por la prueba unitaria, no por captura.
- La bandeja no resalta el suceso al llegar (Alertas / Incidentes no aceptan parámetro).
