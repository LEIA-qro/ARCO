# Verificar: folio en minúsculas y aviso de CEA que dice reescribir la CURP

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:04
- **Issue / PR:** #93
- **Archivos:** `web/src/components/panel/verificar/folio.ts`, `folio.test.ts`, `use-verify.ts`, `verify-view.tsx`

## Qué cambió
- El campo Folio acepta `sej-2026-…` o el sufijo en mayúsculas y lo deja en la forma del contrato (`SEJ-2026-3f9a1c7e5b2d`), como ya hacía la CURP.
- Cuando no se consultó a CEA por falta de cuenta, el aviso ahora dice que hay que escribir la CURP otra vez (se borra tras cada consulta): "Agrégala, escribe la CURP otra vez y verifica, o revisa el comprobante."

## Decisiones
- `normalizarFolio` solo cambia mayúsculas/minúsculas y quita espacios; no vuelve válido un folio que no lo es.
- No se conserva la CURP para re-consultar: borrarla tras el resultado es deliberado.
- No se tocó: filas repetidas por folio en Mis trámites (cada verificación es un registro; agrupar es decisión de producto) ni la búsqueda de folio parcial en ⌘K (hoy solo salta a un folio completo).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
244 pruebas en verde (3 nuevas de `normalizarFolio`). Build servido con la CSP real, Brave sin ventana en `/panel/verificar/?rol=operador`: `sej-2026-3F9A1c7e5b2d` queda `SEJ-2026-3f9a1c7e5b2d`, la verificación corre y la tarjeta de CEA muestra el texto nuevo.

## Evidencia ISO / ley
Minimización: la CURP no se retiene en pantalla tras la consulta; el texto lo deja claro.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Mis trámites: ¿una fila por verificación o por folio? Decisión de Felipe.
- ⌘K con folio parcial: mejora menor, sin hacer.
