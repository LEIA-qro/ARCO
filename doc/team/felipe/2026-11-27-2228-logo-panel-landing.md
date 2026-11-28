# El logo ARCO del panel lleva a la página de inicio

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 22:28
- **Issue / PR:** #87
- **Archivos:** `web/src/components/panel/shell/panel-shell.tsx`

## Qué cambió
El logo ARCO de la barra lateral llevaba al inicio del rol, que para Operador es Verificar: duplicaba el primer botón del menú. Ahora lleva a la página de inicio (`/`).

## Decisiones
- Decisión de Felipe: a la landing. Se descartó el selector de roles (ya existe "Cambiar de rol") y dejarlo igual.
- Aplica a todos los roles, no solo a Operador: en todos duplicaba su primera vista.
- La sesión no se cierra al ir a la landing.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
241 pruebas en verde. Build servido con la CSP real, Brave sin ventana en `/panel/verificar/?rol=operador`: el enlace tiene `href="/"` y el clic deja la ruta en `/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Se probó con la landing actual de `main`; la nueva (PR 85) no cambia este enlace.
- No se probó volver al panel desde la landing.
