# Glifos de GitHub y LEIA en la cabecera

**Persona:** Felipe · **Fecha:** 2026-11-28 08:15

## Qué cambió
- `web/src/components/inicio/enlaces-externos.tsx`: glifo de GitHub (enlace al repo `LEIA-qro/hackaton-cripto-2026`) y glifo de LEIA (estrella del favicon de su sitio, en `currentColor`) que lleva a https://overfitters.space/. SVG en línea, sin red.
- `cabecera.tsx`: los dos glifos van a la derecha del logo de ARCO (landing y `/qa/`).
- `.gitignore`: se agrega `infra/` (scripts de despliegue a AWS). Hasta hoy solo lo excluía el `.git/info/exclude` local de Felipe; recomendación de la auditoría antes de hacer público el repo.

## Cómo lo probé
```
cd web && npx tsc --noEmit && npm run build   # verde
```
Capturas de `/` y `/qa/` a 1440 y 390 px (CSP real).

## Pendiente
- Nada.

## Ajuste 08:20: sin hueco cuando no hay logo
En la landing el logo de la cabecera está oculto hasta bajar (animación ligada al scroll, 18–42 vh), y los glifos dejaban su hueco. Ahora los glifos se corren a la izquierda el ancho del logo más el gap (`--hueco-logo`: 84 px; 104 px en md) y vuelven a su lugar con la misma línea de tiempo del scroll (`hero.module.css`, `.glifosCabecera`). En `/qa/` (logo fijo) no cambia nada. Capturas a 1440 y 390 px.
