# El mapa de /acceso/ cuenta el flujo real de ARCO en bucle

- **Persona:** Felipe Pacheco Zamorano (con Claude)
- **Fecha:** 2026-11-28 02:04
- **Issue / PR:** sigue a #124 (mapa de Alondra) / rama `cs/mapa-neon-login` (sobre `cs/mapa-neon`), sin PR
- **Archivos:** `web/src/components/mapa/neon/escenario.tsx`, `neon/vuelo/guion-acceso.ts` (+ prueba), `neon/vuelo/escena-acceso.ts`; motor: `neon/vuelo/escena.ts` (dos commits "motor: …")

## Qué cambió
El fondo del login ya no es el recorrido aleatorio por las 17 sedes. Ahora cuenta lo que hace ARCO, en bucle: SEJUVE pregunta a Registro Civil y a CEA y de vuelta solo viaja una respuesta firmada (sí: verde `--ok`, ✓; en vueltas alternas Registro Civil firma un "no": trazo punteado gris, ○ y la palabra NO, sin rojo). A la Secretaría de Finanzas la consulta llega y se rechaza por política (rojo `--blocked`): no hay vuelta y las dos sedes lo anotan en su bitácora (pulso breve en los dos pines y "EN BITÁCORA"). Las otras 13 sedes están, discretas, sin tráfico.

| Momento | `?t=` (s) | Qué se ve |
|---|---|---|
| Estado | 0–1.4 | Plano general cenital, ciudad plana |
| Descenso | 1.4–4.4 | Baja a la zona de las sedes, la ciudad se levanta |
| Pregunta a Registro Civil | 5.8 → llega 6.9 | Arco cian de SEJUVE a Registro Civil |
| Sí firmado | sale 7.6 → llega 8.7 | Arco verde de vuelta; "SÍ · FIRMADO" y ✓ |
| CEA | 12.0 → sí firmado 13.8–14.9 | Igual que Registro Civil |
| Llega a Finanzas | 18.2 → 19.3 | Arco cian a Finanzas |
| Rechazo | 19.3–22.3 | Final rojo, sin vuelta; anillos en SEJUVE y Finanzas; "RECHAZÓ · EN BITÁCORA" / "RECHAZADA · EN BITÁCORA" (la de SEJUVE dura 2.6 s) |
| Resumen | 24.7–27.5 | Zona con los tres resultados; en el último segundo se borran |
| Empalme | 27.5 | Empieza la vuelta B en el mismo encuadre |
| "No" firmado (vuelta B) | sale 31.0 → llega 32.1 | Punteado gris, "NO · FIRMADO", ○ |

Vuelta de 23.1 s; bucle A + B de 46.2 s, sin fin. Cuadro fijo (quieto / movimiento reducido): `T_QUIETO_ACCESO` = 25.3, el resumen.

## Decisiones
- Guion propio (`guion-acceso.ts`), funciones puras del reloj; reutiliza las tomas del guion del inicio (`tomasGuion`, `fundir`, `lente`, `conexion`). No se tocó `mapa/guion.ts`.
- Ritmo: las fases de la simulación ×2.0 (más lento que el inicio, ×1.8). La cámara se acerca al par solo un 55 % desde la zona (25 % en paneles angostos) y una deriva lenta la mantiene en movimiento; sus periodos dividen el bucle, así que se repite exacto.
- La vuelta empieza y termina en la zona: no se vuelve al estado en cada vuelta (menos movimiento detrás del formulario).
- La palabra SÍ/NO va en el custodio que firma y en la marca de SEJUVE; nunca "bitácora: sí" (la bitácora no guarda el valor).
- Colores de los tokens: el escenario lleva la clase `dark` (el mapa siempre es oscuro) y lee `--ok`, `--blocked` y `--muted-foreground` (el "no"). Si no se pueden leer, usa los del motor neon.
- Motor, aditivo: `arco(..., tinta?)` (color, color de bloqueo, punteado) y `Marca.marca` / `Marca.realce` (forma ✓ ○ − y opacidad para entrar y salir sin salto). Sin esos parámetros pinta igual que antes.
- Motor, arreglo: la segunda línea del rótulo no se sale por el borde (el tope usa el mayor ancho). Solo mueve rótulos con segunda línea pegados al borde; las cajas de choque no cambian.
- `partitura.ts` (`crearRecorrido`) y `crearVuelo` quedan sin uso en Acceso; no se borraron.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I servir-csp.py web/out 3386
node foto-cdp.mjs "http://127.0.0.1:3386/acceso/?t=19.85" 1440-rechazo.png 1440 900 3500
```
TypeScript sin errores; 49 archivos y 404 pruebas (17 nuevas en `guion-acceso.test.ts`: bucle, empalme limpio, cámara sin saltos en todo el bucle y en el empalme, ninguna de las 13 sedes participa, el "no" no usa rojo, el rechazo no tiene vuelta, marcas en las dos bitácoras, encuadres en panel ancho y angosto). Build estático correcto. Capturas a 1440×900 de cada momento, 1920×1080, 820 y 390; tiras cada 0.25 s en el descenso, en los cambios de par y en el empalme; `?movimiento=reducido` (fase `resumen`), sin WebGL (2D) y con WebGL (SwiftShader). Sin errores de consola ni de CSP.

## Evidencia ISO / ley
No aplica. Simulación visual local con datos sintéticos.

## Para el pitch / Q&A
"Lo que se mueve detrás del login es lo que hace ARCO: preguntas, respuestas firmadas de sí o no, y una consulta que Finanzas rechaza y queda en las dos bitácoras."

## Pendiente
- Ver la animación en movimiento real en las laptops de la demo (solo se revisaron cuadros fijos y tiras) y medir rendimiento con WebGL de verdad.
- `mapa/index.ts` aún describe `EscenarioNeon` como "recorrido aleatorio por las 17 instituciones": actualizar ese comentario (fuera del alcance de esta rama).
- A 820 px el panel del mapa es angosto (372 px): se lee, pero el mapa queda chico; la etiqueta "Simulación" se corta (ya pasaba).
- Decidir si se borra el recorrido aleatorio (`partitura.ts` / `crearVuelo`).
