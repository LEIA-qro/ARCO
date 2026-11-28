# Landing: las escenas del pitch en la portada (problema-b, que-es-c, valor-h)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 06:20
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-escenas`)
- **Archivos:** `web/src/components/inicio/{escena-pitch.tsx,momentos.tsx,inicio.tsx}`

## Qué cambió
Felipe pidió usar en la portada las animaciones ya pulidas del pitch. En escritorio (≥ 1024 px), tres secciones llevan a la derecha la escena del pitch que cuenta lo mismo:
- "Hoy" → **problema-b** (barras 12.6 contra 9.5, hojas que caen en cuatro carpetas, ARCO 0, «Copiar» tachado). Sustituye las cintas de documentos y el contador 12.6.
- "Qué es ARCO" → **que-es-c** (el conector sobre la frontera de Registro Civil y luego de CEA, los dos «Sí», documentos copiados 0). Esta sección pasa a "contenido al frente" en escritorio: el mapa queda atenuado detrás.
- Cierre → **valor-h** (USD 2.76 M y los cuatro expedientes que se sueltan hasta quedar uno). Sustituye las dos cifras sueltas.
En celular todo sigue como antes (las escenas son 16:9 a pantalla completa y ahí no se leerían).

## Decisiones
- Las escenas NO se copian: `escena-pitch.tsx` monta la misma escena del registro del pitch con su `Lienzo` y `EscenaViva`. Cualquier pulido en el pitch se ve también aquí.
- El `Lienzo` del pitch es `position: fixed`; la caja lleva `contain: layout paint`, que la vuelve el bloque contenedor de lo fijo. Así no hubo que tocar código del pitch.
- Corre sola (modo automático del pitch) al entrar en pantalla (60 % visible) y se desmonta al salir del todo: cada visita la cuenta desde el principio y fuera de pantalla no hay reloj.
- Las pausas entre beats (pensadas para que hable el presentador, 3–7 s) se recortan a 1.4 s; lo animado dura igual.
- `?t=<s>` congela también las escenas (capturas); con movimiento reducido el reloj del pitch las muestra resueltas.
- Cada caja lleva `role="img"` con una descripción en texto de lo que cuenta la escena.
- Se importan solo las tres escenas (no el registro completo del pitch).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # tsc limpio · 435 pruebas · build ok
node foto-cdp.mjs … (Hoy, Qué es ARCO y Cierre a 4.5 s y 16 s)  # 1920×1080 y 1366×768 oscuro, 1440×900 claro, 390×844
node medir.mjs "http://127.0.0.1:3355/?tema=oscuro" 35880 <1|4> rueda
```
- Las tres escenas corren completas en su caja a 1920, 1366 y 1440 (claro y oscuro); a 390 la portada es la de antes.
- Recorrido completo con rueda: sin freno, 0 cuadros > 33 ms; CPU ×4, 7 cuadros de 33 ms (máquina con load 17). React 1.3 commits/s.
- Consola sin errores ni violaciones de CSP.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
"La portada y el pitch cuentan lo mismo con las mismas escenas."

## Pendiente
- Si alguien cambia una de esas tres escenas en el pitch, cambia también aquí (es a propósito); el pitch lo mantiene la sesión principal.
- Tema claro (no es el predeterminado): arriba y abajo de "Hoy" se ven bandas oscuras de la maqueta del mapa (ya pasaba antes de este cambio).
- Ver las escenas en movimiento en un navegador con ventana.
- Falta desplegar (sesión principal).
