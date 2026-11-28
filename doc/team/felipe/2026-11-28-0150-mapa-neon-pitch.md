# Lab de pitch con el mapa neon: MapaPitch y las 15 escenas que lo usan

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 01:50
- **Issue / PR:** sin issue / sin PR (rama `cs/mapa-neon-pitch`, sale de `cs/mapa-neon` con `main` fusionado)
- **Archivos:** `web/src/components/pitch/piezas/mapa-pitch.tsx`, `web/src/components/pitch/escenas/bloqueo/mapa-grande.tsx`, escenas `gancho-b`, `gancho-c`, `problema-c`, `valor-c`, `cierre-c`, `consulta-b`, `consulta-d`, `piloto-f`, `tamper-e`, `web/src/components/pitch/README.md`

## Qué cambió
El lab del pitch ya usa el `Diorama` con la maqueta neon de Acceso, con los mismos segundos del guion. `MapaPitch` tiene `escala` (1.6 por omisión): el mapa se pinta en una caja más chica y se agranda, así los rótulos de las sedes pasan de 12 px a unos 19 px del lienzo y se leen desde el fondo de la sala. Las escenas que ponían cosas encima de una sede ahora usan puntos medidos en captura de la maqueta nueva (antes leían el SVG del mapa viejo o tenían posiciones del mapa viejo).

## Decisiones
- `escala` en `MapaPitch` y no en el motor: el motor no se tocó. Agrandar con `transform` suaviza un poco la imagen a 1920 con dpr 1; a 1366 casi no se nota.
- `MapaGrande` (bloqueo-a) ya no hace su propio escalado: usa la `escala` de `MapaPitch`.
- gancho-c usa `escala` 1.75, la del formulario de al lado, para que se vea como la página real agrandada.
- problema-c ya no lee el DOM del mapa: la torre y las pilas van a puntos fijos medidos (estado y zona).
- valor-c: con la maqueta nueva, Registro Civil y CEA quedan en la misma dirección desde SEJUVE. El sello de CEA va encima de su sede para que los dos sellos no se encimen.
- consulta-b: la zona del mapa se agrandó, porque la franja baja dejaba la ciudad diminuta. La losa se apoya en SEJUVE por su orilla derecha y el resto de las sedes queda a la vista.
- piloto-f: el tinte pasa a `mix-blend-color`. El mapa ya trae fondo propio y `color-dodge` también aclaraba ese fondo.
- tamper-e: la maqueta baja al 60 % al ponerse de canto para que se lean los estratos.
- Se fusionó `origin/main` (#128, #129) en la rama para trabajar sobre el pitch actual. El crédito del mapa ahora va con `Fuente`, en la esquina del lienzo.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3383
<scratchpad>/neon/pitch/fotos.sh -r3 <id>:<t>[:1366] …   # foto-escena.mjs, CDP 29143
```
- tsc sin errores. Pruebas: 48 archivos y 387 pruebas en verde. El build termina bien.
- Capturas: 3 a 5 instantes por escena a 1920×1080 y 1 a 1366×768. Todas sin errores de consola ni de CSP (código 0).
- Comparación con el mapa viejo en `<scratchpad>/neon/pitch/<id>/*-par.png`.
- Determinismo: gancho-b `?t=15` da el mismo PNG byte a byte en dos corridas. En consulta-a `?t=9` el área del mapa también sale idéntica; solo cambia el spinner real de «Consultando…».
- `?movimiento=reducido`: gancho-b, consulta-a, bloqueo-b, problema-c y tamper-e se leen.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- **Consultas en paralelo:** en `MapasParalelos` (consulta-a, consulta-b y consulta-d), el mapa de CEA ya muestra Registro Civil «FIRMADO» antes de que vuelva el sí de Registro Civil. El guion es secuencial. Propuesta para el motor: una prop opcional `solo?: "registro_civil" | "cea" | "finanzas"` en `PropsDiorama`. Con ella, `lucesGuion` y `arcosGuion` ignorarían las otras consultas: sin arco, sin signo y tenue como "otras".
- **Tema claro:** el mapa conserva su fondo oscuro. Los degradados `from-background` quedan en gris turbio y el crédito no se lee. Se ve en bloqueo-b y solucion-d con `?tema=claro`. Hay que decidir si las escenas con mapa se quedan siempre en oscuro.
- **Posiciones medidas:** si cambian la cámara del motor, la escala o los rótulos, por ejemplo con la prueba `cs/mapa-neon-rotulos` de rótulos grandes, hay que medir otra vez. Con rótulos legacy (17–26 px), `ESCALA_MAPA` debería bajar a ~1.1.
- No se probó con ventana ni en vivo, solo en instantes fijos. Tampoco se probó con dpr 2 ni el paso de una escena a otra (liberar y recuperar contextos WebGL).
