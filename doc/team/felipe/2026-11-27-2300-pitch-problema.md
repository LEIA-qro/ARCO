# Pitch: las cinco escenas del momento «problema» (0:25–0:50)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:00
- **Issue / PR:** — / sin PR (rama `cs/pitch-problema`)
- **Archivos:** `web/src/components/pitch/escenas/problema/` (`problema-a.tsx` … `problema-e.tsx`, `comun.tsx`, `index.ts`)

## Qué cambió
- Cinco opciones del momento problema registradas en el laboratorio: `problema-a` (recomendada), `-b`, `-c`, `-d`, `-e`.
- `comun.tsx`: hoja, carpeta, sobre y la cifra con su fuente (12.6 y 9.5, INEGI ENCIG 2025), compartidas por las cinco.

## Decisiones
- 12.6 siempre con `Cifra` (un decimal fijo); en `-b` y `-c` la «hoja a medias» dibuja el 0.6 (12 hojas enteras + una al 60 %).
- Carpetas sin nombre de dependencia (`-a`, `-b`): no sabemos quién guarda qué.
- Notas de voz sin «equipos de TI de tres personas» ni «reflejo de nuestra actividad económica» (sin fuente). Dicen «12.6», no «~13».
- `-b`: la columna «ARCO» dice «0 documentos copiados», en `foreground` (no es una respuesta firmada, no va en verde).
- `-c`: el mapa no se toca; la torre y las pilas son una capa que LEE del SVG del mapa la cabeza de la capital y los rótulos de las sedes (solo lectura, cada cuadro, también congelada) y se coloca ahí. La pila de Finanzas va bajo su rótulo (encima está AMEQ).
- `-d`: la pieza real (`contraste.tsx`, rama `cs/landing-5`) no está en esta rama y se mueve sola (useInView + animate + setState); se hizo su versión conducida por el reloj del pitch, con 2 documentos por solicitud como en la landing (no 3). Rótulo «Simulación · datos de prueba».
- `-e`: no hay 32 valores verificados: 32 puntos iguales, solo Querétaro tiene barra, y el promedio nacional es una línea a 9.5. No se inventa ninguna barra.
- Distill (Impeccable): en `-a` el 12.6 ya no se queda arriba mientras pasa el sobre (dos ideas a la vez); en `-d` «documentos copiados en SEJUVE» → «documentos copiados»; contador de `-d` sin mono (el 0 con diagonal parecía Ø).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build     # tsc OK · 26 archivos, 254 pruebas · build OK
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3382
node <scratchpad>/pitch/foto-escena.mjs 3382 <id> <t> <png> 32102 [1366 768]   # vía equipos/problema/fotos.sh
impeccable detect --json web/src/components/pitch/escenas/problema
```
- Capturas en `<scratchpad>/pitch/equipos/problema/` (≥4 a 1920×1080 y 2 a 1366×768 por escena, más tema claro y movimiento reducido): sin errores de consola ni violaciones de CSP.

## Evidencia ISO / ley
No aplica (presentación).

## Para el pitch / Q&A
"12.6 trámites por persona al año, primer lugar nacional, según la ENCIG 2025 del INEGI."

## Pendiente
- Animación en movimiento no vista (solo cuadros congelados); `-c` depende de que el SVG del mapa siga con `circle[r=7]` en la capital y `text` con las siglas.
- Si Felipe elige `-d`, conviene que `contraste.tsx` acepte el número de solicitudes por props para montarlo real en PuertoUI.
