# Landing: arriba solo se ve el mapa; pines y rótulos salen al bajar

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 02:50
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-sin-rotulos`)
- **Archivos:** `web/src/components/mapa/diorama.tsx`, `web/src/components/mapa/neon/vuelo/{guion-neon.ts,escena-guion.ts,guion-neon.test.ts}`, `web/src/components/inicio/inicio.tsx`

## Qué cambió
Felipe: en el estado base de la portada (hasta arriba) no quiere rótulos de nada, solo el mapa; que salgan después. Ahora, con el estado completo en pantalla (hero y "Hoy"), el mapa no lleva pines, siglas de sedes ni nombres de municipio. Al bajar hacia "Qué es ARCO", cuando la cámara entra a la capital y la ciudad se levanta, pines y rótulos aparecen de forma gradual y ya están completos al llegar.

## Decisiones
- Opción nueva del motor compartido, apagada por omisión: `planoLimpio` en `Diorama` (y en las opciones del pintor del guion). Solo la enciende la portada. El pitch (`MapaPitch`) y el acceso no la usan: se ven igual.
- La opacidad sale de una función pura del guion, `marcasGuion(tc, planoLimpio)`: 0 en el plano general, sube entre el 35 % y el 85 % del acercamiento de la cámara, 1 de cerca. Sin estado de React ni trabajo extra por cuadro (multiplica el `tenue` que ya tenía cada pin).
- Se quitan también los pines, no solo las siglas: un pin sin rótulo no dice nada y Felipe pidió "solo el mapa".
- Con `planoLimpio` no se pintan los nombres de municipio: solo existían en el plano general.

## Cómo se probó
```
cd web && npm ci && npx tsc --noEmit && npm test && npm run build     # tsc limpio · 430 pruebas (1 nueva) · build ok
python3 -I servir-csp.py web/out 3355                                  # CSP del hub con hashes
node foto-cdp.mjs "http://127.0.0.1:3355/?tema=oscuro" …               # 1920×1080, 1366×768, 390×844
node medir.mjs "http://127.0.0.1:3355/?tema=oscuro" <puerto> 1 <rueda|continuo>
```
- Capturas: arriba, el estado sin ningún rótulo en los tres tamaños; a medio camino entre "Hoy" y "Qué es ARCO" los rótulos van apareciendo; en "Qué es ARCO", "Bloqueo" y el resto, como antes.
- `/acceso/?t=6.8` se ve igual (sus pines y rótulos completos).
- Scroll, sin freno de CPU (load 6): rueda 0 cuadros > 33 ms de 1614; continuo 1 de 1341 (200 ms, suelto). 1.0–1.5 commits de React por segundo.
- Consola sin errores ni violaciones de CSP (un aviso de precarga de CSS que no es de este cambio).

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No hice la comparación byte a byte del acceso y del pitch contra `main`; se apoya en que la opción está apagada por omisión y en la prueba unitaria.
- Ver la aparición de los rótulos en movimiento en un navegador con ventana.
- Falta desplegar (sesión principal).
