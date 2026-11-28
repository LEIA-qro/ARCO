# Landing: el hero es el lockup y lo que significan las siglas, con animación

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:47
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-hero`)
- **Archivos:** `web/src/components/inicio/momentos.tsx`, `web/src/components/inicio/cabecera.tsx`, `web/src/components/inicio/hero.module.css`

## Qué cambió
- El hero de `/` ya no es el titular "Verificar sin copiar.": es el lockup de ARCO en grande y, debajo, las siglas en acróstico (**A**rquitectura de / **R**esguardo y / **C**onsulta / **O**ficial). Al cargar, el lockup sube, aparecen las cuatro iniciales y cada una despliega su palabra. "Verificar sin copiar." queda como lema bajo las siglas, con los dos botones de siempre.
- Se quitó del hero el párrafo "Una dependencia le pregunta a otra…" (lo cuentan las secciones siguientes; sigue en la descripción de la página).
- El logo chico de la cabecera se oculta mientras el lockup grande está en pantalla y aparece al empezar a bajar (para no ver dos logos juntos).

## Decisiones
- Significado de las siglas: "Arquitectura de Resguardo y Consulta Oficial", de `doc/brand/BRIEF.md`. No se usaron los derechos ARCO (Acceso, Rectificación…): el BLUEPRINT pide no mezclar el proyecto con los derechos.
- Animación solo con CSS (`hero.module.css`): corre sin JavaScript, sin estado de React y sin estilos en línea (los retrasos van por clase). Con movimiento reducido todo sale en su estado final (regla global de `globals.css`).
- Logo de la cabecera ligado al scroll con `animation-timeline: scroll()`, dentro de `@supports`; donde no existe (Firefox), el logo se queda visible siempre.
- El `<h1>` es el lockup (`aria-label="ARCO"`); el acróstico se lee como una sola frase (`aria-label`).
- No se tocó el mapa (`components/mapa/`).

## Cómo se probó
```
cd web && npm test                      # 30 archivos, 269 pruebas
npx tsc --noEmit                        # solo los 3 errores ajenos del pitch que ya trae main (PR #109)
npm run build                           # con el chequeo de tipos saltado temporalmente por lo mismo; config restaurada
python3 -I servir-csp.py web/out 3355   # CSP del servidor real
node foto-cdp.mjs "http://127.0.0.1:3355/?tema=oscuro" …   # Brave sin ventana, CDP 35871
```
Capturas a 1920×1080 (oscuro y claro), 1366×768 y 390×844: el hero cabe completo en los tres; un cuadro a media animación (1.15 s) muestra las iniciales puestas y las palabras desplegándose; tras bajar 700 px el logo de la cabecera está visible. Consola sin errores ni violaciones de CSP.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
"ARCO es Arquitectura de Resguardo y Consulta Oficial: verificar sin copiar."

## Pendiente
- La animación en movimiento solo se vio por cuadros congelados; falta verla en un navegador con ventana.
- Falta desplegar (lo hace la sesión principal).
