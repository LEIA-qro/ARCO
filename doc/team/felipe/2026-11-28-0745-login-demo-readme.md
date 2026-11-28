# Login: botón Demo azul y lockup en el README

**Persona:** Felipe · **Fecha:** 2026-11-28 07:45

## Qué cambió
- `web/src/components/acceso/pantalla.tsx`: la pestaña «Demo» del login ahora se ve como botón: texto azul (`signal`, `signal-ink` en claro), recuadro azul, sin subrayado; activa con fondo azul tenue. Se quitó el punto azul (el recuadro ya cumple esa función).
- `README.md`: el título en texto «# ARCO» se cambió por el lockup renderizado (`<picture>`: blanco en tema oscuro, marino en claro).

## Cómo lo probé
```
cd web && npx tsc --noEmit && npm run build   # verde
```
Capturas de `/acceso/` con la pestaña inactiva y activa (CSP real).

## Pendiente
- Nada.
