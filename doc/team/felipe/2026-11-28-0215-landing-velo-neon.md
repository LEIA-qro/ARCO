# Landing sobre la maqueta neón: velo más cerrado en las secciones de contenido

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 02:15
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-neon`)
- **Archivos:** `web/src/components/inicio/inicio.tsx`

## Qué cambió
Con el mapa neón (PR 132) los rótulos de sedes son siglas grandes y se transparentaban detrás del texto en "Hoy", "Lo que deja" y "Cierre". El velo de esas secciones pasa de 93 % a 96 % en oscuro (en claro ya era 97 %).

## Decisiones
- Solo se toca el fondo de la sección; el mapa y sus rótulos no cambian.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # tsc limpio · 408 pruebas · build ok
node foto-cdp.mjs / secciones.sh                              # portada completa a 1920×1080, 1366×768 y 390×844, claro y oscuro (36 capturas)
node medir.mjs "http://127.0.0.1:3355/?tema=oscuro" <puerto> <1|4> <rueda|continuo>
```
- Capturas: la portada se lee completa en oscuro en los tres tamaños.
- Scroll con el pintor neón (Brave sin ventana, máquina con load 11–16): sin freno, 0 cuadros > 33 ms con rueda y 1 de 67 ms en continuo; con CPU ×4, 27 de 1575 cuadros > 33 ms con rueda (máx. 100 ms) y 19 de 1244 en continuo (máx. 67 ms). Con el mapa anterior ×4 daba 0. Commits de React: 1.0–1.5 por segundo.
- Consola sin errores ni violaciones de CSP.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Tema claro (`?tema=claro`, no es el predeterminado): la maqueta es oscura y en celular los edificios se meten detrás del título en "Qué es ARCO" y "Bloqueo".
- Con CPU ×4 el pintor neón pierde cuadros durante el scroll; falta medirlo con la máquina libre y en un equipo lento real.
- Falta desplegar (sesión principal).
