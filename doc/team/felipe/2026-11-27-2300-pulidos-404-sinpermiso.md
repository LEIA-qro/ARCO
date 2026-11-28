# 404 en español y aviso de "vista de otro rol" sin frase que no viene al caso

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:00
- **Issue / PR:** #95
- **Archivos:** `web/src/app/not-found.tsx`, `web/src/components/panel/shell/sin-permiso.tsx`

## Qué cambió
- Una ruta que no existe muestra "Esta página no existe" con un botón "Ir al inicio" (antes, el 404 de Next en inglés y sin salida).
- Al entrar a una vista de otro rol, el aviso dice de quién es la vista y quién eres, y ya no agrega la frase de "lo que tu rol nunca ve" (para el DPO en Equipo decía "No ejecutas verificaciones de trámite", que no tenía relación).

## Decisiones
- Se quitó la frase en vez de escribir una por vista: el título ya dice de quién es la vista.
- `accept=".zip"` en Auditoría ya estaba en `main` (`auditoria-view.tsx`); el issue lo vio en un despliegue anterior. Sin cambio.
- No se tocó: enlace a `/` desde `/acceso/` (la sesión principal está trabajando en el acceso por el CAPTCHA) ni los `__` del fundamento en Políticas (vienen de la configuración firmada; falta el nombre real de las reglas y convenios, no es un dato de la web).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
241 pruebas en verde. Build servido con la CSP real, Brave sin ventana: `/404.html` muestra la página nueva; `/panel/equipo/?rol=dpo` carga sin errores.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Que el servidor real sirva `404.html` en rutas inexistentes depende del hosting (no se probó en el despliegue).
- `__` en los fundamentos de Políticas: falta el texto real; le toca a quien lleva la configuración.
- Enlace de `/acceso/` a la página de inicio: pendiente hasta que termine el trabajo del CAPTCHA.
