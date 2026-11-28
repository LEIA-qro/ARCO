# Landing: la historia va del problema a qué es ARCO y lo que deja, con Magic UI

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 00:20
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-hero`, mismo PR que el hero y la rueda de mouse)
- **Archivos:** `web/src/components/inicio/momentos.tsx`, `web/src/components/inicio/inicio.tsx`

## Qué cambió
Felipe: la portada era "una explicación" de una consulta paso a paso y no se entendía qué es ARCO. Ahora la página cuenta, con una idea por pantalla:
1. Hero: lockup y siglas (nota `2026-11-27-2347-landing-hero-siglas.md`).
2. Hoy: "Cada trámite pide tus documentos otra vez", dos cintas de documentos que se repiten y la cifra 12.6 trámites por persona al año.
3. Qué es ARCO: "ARCO conecta a las dependencias. Una pregunta y la otra contesta sí o no, firmado. Ningún documento viaja", con la analogía de la terminal de un comercio. El mapa corre la consulta a Registro Civil mientras se llega.
4. Bloqueo: "Sin finalidad autorizada, no hay respuesta" y la tarjeta de la consulta rechazada por Finanzas.
5. Lo que deja: 0 copias, bitácora encadenada, y "tú puedes ver quién consultó tus datos" (enlace a `/mis-datos/`).
6. Cierre: "Una copia que no existe no se puede robar", dos cifras y Entrar.
Arriba hay una barra fina de avance de lectura.

## Decisiones
- Salen de la portada la narración paso a paso y la jerga (`edad_en_rango_18_29: true`, `firma EdDSA`, `decision: deny`, identificador de finalidad). La consulta la muestra el mapa, no el texto.
- Magic UI usado: `Marquee` (documentos), `NumberTicker` (12.6, 4→0, 2.76, 60), `TextAnimate` (la frase de qué es ARCO), `BorderBeam` (tarjeta rechazada), `ScrollProgress` (barra de avance). No se usaron `AnimatedBeam` ni `HyperText` (el mapa ya dibuja las rutas), `FlickeringGrid` (otro canvas animado sobre el mapa) ni `Terminal`: su secuencia no arrancó en la prueba y `TypingAnimation` hace un `setState` por letra; los renglones de bitácora entran con `RevealGroup`.
- Cifras solo de `doc/pitch-analytics.md`, con fuente en pantalla: 12.6 (INEGI, ENCIG 2025, población urbana de 18 años y más), USD 2.76 M (IBM, Cost of a Data Breach 2024, Latinoamérica), 60 % (Verizon DBIR 2025).
- Los renglones de bitácora de la tarjeta son ilustrativos (la página lleva el rótulo "Simulación").
- El mapa no se tocó: solo cambian las anclas que usa la portada (`MOMENTOS.estado` ×2, `firmado`, `bloqueo`, `resumen` ×2), con la API pública.
- El rótulo "Simulación" pasa debajo del contenido (en celular quedaba encima de las tarjetas).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build     # tsc limpio · 293 pruebas · build + hashes CSP
python3 -I servir-csp.py web/out 3355                        # misma CSP que hub_csp() (hashes del build)
./secciones.sh v2 1920 1080 oscuro; ./secciones.sh v2 390 844 oscuro; ./secciones.sh v2 1366 768 claro
node medir.mjs "http://127.0.0.1:3355/?tema=oscuro" 35880 <1|4> <rueda|continuo> …   # scripts de la nota de la rueda
```
- Capturas de las cinco secciones nuevas en los tres tamaños: todo cabe y se lee.
- Recorrido completo ya con la rueda suavizada (ver `2026-11-27-2351-rueda-mouse-landing.md`): rueda abajo/arriba, CPU ×1 y ×4: 0 cuadros > 33 ms, 1.6 commits de React/s; continuo: 0 cuadros > 33 ms, 2.35 commits/s. En la primera corrida ×1 salieron cuadros de 133–283 ms con la máquina cargada (load 10); dos repeticiones dieron 0.
- `/acceso/?t=0.8`, `6.8`, `17.4`: capturas idénticas byte a byte contra el build de `main`.
- Consola sin errores ni violaciones de CSP en `/` y `/acceso/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
"Hoy cada trámite deja otra copia de tus documentos. Con ARCO, una dependencia pregunta y la otra contesta sí o no, firmado."

## Pendiente
- Nadie ha visto el scroll ni las animaciones en un navegador con ventana.
- El conductor de scroll cambió (rueda de mouse): `MapaPitch` arma su propio conductor y no usa `usarScroll`, pero conviene mirar las escenas del pitch que usan el mapa.
- Falta desplegar (sesión principal).
