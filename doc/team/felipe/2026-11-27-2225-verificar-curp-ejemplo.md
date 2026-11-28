# Verificar: CURP de ejemplo en la simulación y error de formato que no engaña

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 22:25
- **Issue / PR:** #88
- **Archivos:** `web/src/components/panel/verificar/verify-view.tsx`, `web/src/components/panel/verificar/use-verify.ts`

## Qué cambió
En `/panel/verificar`, junto al campo CURP hay un enlace "CURP de ejemplo" (como "Generar folio") que escribe la CURP sintética elegible. El error de formato ya no describe una regla que la validación no cumple.

## Decisiones
- El enlace solo aparece en la simulación (`source === "mock"`): ahí esa CURP siempre responde. Contra el hub real no se muestra.
- Solo llena la CURP; la cuenta CEA se deja como está (el campo ya sugiere 100200300).
- Mensaje nuevo: "Esa CURP no tiene un formato válido. Revisa sus 18 caracteres." El anterior decía "y 7 más", pero `CURP_RE` (el de `common/schemas.py`) exige entidad, tres consonantes, homoclave y dígito. No se explica la regla completa para no llenar la pantalla.
- No se tocó `CURP_RE`.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
241 pruebas en verde. Build servido con la CSP real, Brave sin ventana en `/panel/verificar/?rol=operador`: `ABCD010101HQTAAA01` muestra el mensaje nuevo; "CURP de ejemplo" deja `XXAA050312HQTXXXA1` en el campo.

## Evidencia ISO / ley
A.8.33 (datos de prueba): la CURP de ejemplo es sintética (`XX`).

## Para el pitch / Q&A
No aplica.

## Pendiente
- No se corrió la verificación completa tras usar el enlace (solo que llena el campo).
- Sin prueba automática del enlace (vitest no tiene DOM en este repo).
