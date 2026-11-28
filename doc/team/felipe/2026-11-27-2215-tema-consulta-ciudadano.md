# Mis datos: el tema de la pregunta se dice igual en permitidas y bloqueadas

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 22:15
- **Issue / PR:** #76
- **Archivos:** `web/src/lib/rastreador/simulado.ts`, `web/src/lib/rastreador/simulado.test.ts`, `doc/design/panel/DISENO.md`

## Qué cambió
En el portal ciudadano, la consulta bloqueada de Finanzas ya dice qué se intentó preguntar ("si tienes adeudos") en vez de "por datos que este programa no puede pedir". El nivel de detalle ya no depende del predicado `"otro"` del ejemplo.

## Decisiones
- Decisión de Felipe (opción A): la persona titular ve el tema de la pregunta con el mismo detalle si se respondió o si se bloqueó. Nunca el valor del sí/no.
- Las etiquetas salen de una lista cerrada (`PREGUNTAS`); un predicado desconocido usa "sobre un dato tuyo", nunca texto de la petición.
- Texto de Finanzas: "si tienes adeudos" (sin "predial"; y sin repetir "Finanzas", que ya va en la frase).
- `sin_adeudos` es un nombre de predicado del ejemplo: el backend no tiene uno para Finanzas.
- Se ajustó el ejemplo de `DISENO.md` §8.1 para que coincida.
- Lista, detalle y texto para lectores de pantalla usan la misma cadena (`c.pregunta`); no hubo que tocar componentes.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
241 pruebas en verde (2 nuevas: misma etiqueta en permitida y bloqueada; texto genérico para predicado desconocido; y la frase exacta de la bloqueada). Build servido con la CSP real, Brave sin ventana: `/mis-datos/` con el ejemplo "Con un intento bloqueado" muestra "SEJUVE intentó preguntar a Finanzas si tienes adeudos, para Juventudes 2026".

## Evidencia ISO / ley
Derecho de acceso y lealtad (LPDPPSO Qro, art. 13): la persona ve también los intentos bloqueados y sobre qué fueron. Minimización: nunca el valor de la respuesta.

## Para el pitch / Q&A
"La persona ve quién intentó preguntar por ella y sobre qué, aunque se haya bloqueado; nunca ve ni viaja la respuesta."

## Pendiente
- El issue pide también la política para funcionario, supervisor, DPO y auditor, y quién aprueba etiquetas nuevas: eso no se decidió aquí; le toca al equipo y al endpoint del #26. Por eso el PR no cierra el issue.
- No se capturó el detalle de la consulta (solo la lista); usa la misma cadena.
