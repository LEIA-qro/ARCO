# Landing: fuera la analogía bancaria

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 03:20
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-sin-banco`)
- **Archivos:** `web/src/components/inicio/momentos.tsx`

## Qué cambió
Felipe pidió quitar la analogía bancaria de toda la portada (el guion ya la quitó, commit 34aa0b6). Había una sola frase, en la sección "Qué es ARCO":
- Antes: "Como la terminal de un comercio: solo recibe «aprobado»." (con ícono de tarjeta).
- Ahora: "SEJUVE confirma la edad con Registro Civil, sin pedir papeles." (con ícono de verificado en verde).

## Decisiones
- El reemplazo es el ejemplo del guion nuevo, recortado a lo que el mapa muestra en esa sección (la consulta de SEJUVE a Registro Civil).
- El titular y la frase de apoyo de la sección no cambian.

## Cómo se probó
```
grep -rniE "banc|terminal|comercio|aprobado" web/src/components/inicio web/src/app    # 0 resultados
cd web && npx tsc --noEmit && npm test && npm run build
node foto-cdp.mjs … (sección "arco" a 1920×1080 y 390×844)
```
tsc limpio, pruebas en verde, build ok; la tarjeta nueva se lee completa, en dos líneas, en ambos tamaños.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
"SEJUVE confirma la edad con Registro Civil, sin pedir papeles."

## Pendiente
- Falta desplegar (sesión principal).
