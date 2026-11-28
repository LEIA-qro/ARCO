# Auditoría en teléfono: "Salir" ya no se recorta

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:02
- **Issue / PR:** #94
- **Archivos:** `web/src/components/auditoria/auditoria-view.tsx`

## Qué cambió
A 375 px la barra de `/auditoria/` medía 378 px: el botón "Salir" se salía 3 px y la página tenía scroll horizontal. Ahora cabe.

## Decisiones
- Solo se cerraron los espacios entre elementos de la barra en pantallas angostas (`sm:` conserva los de antes). No se quitó ni se achicó ningún control.
- El otro punto del issue (en la página de inicio, "Mis datos" y "Presentación" se ocultan en teléfono sin menú) no se tocó: es decisión de diseño de la landing. En teléfono "Ver la presentación" sí queda en el hero; "Mis datos" no tiene entrada.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
241 pruebas en verde. Build servido con la CSP real, Brave sin ventana en `/auditoria/?rol=auditor`: antes, ancho del documento 378 a 375 px; después, 375 a 375 px (Salir termina en 359) y 360 a 360 px.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Entrada a "Mis datos" desde la página de inicio en teléfono: decisión de Felipe.
- Solo se midió con sesión demo de Auditor; una identidad más larga no se probó.
