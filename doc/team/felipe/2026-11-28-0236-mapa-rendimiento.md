# Mapa neon: menos costo por cuadro (rama de fondo, sin PR)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 02:36
- **Issue / PR:** sin issue / sin PR (rama `cs/mapa-rendimiento`; Felipe decide si entra)
- **Archivos:** `web/src/components/mapa/neon/vuelo/halo.ts`, `maqueta.ts`, `camara.ts`, `volumenes.ts`

## Qué cambió
- La caché de sombras de los rótulos (`halo.ts`) nunca se usaba: cada rótulo creaba un lienzo y repetía cinco `fillText` con `shadowBlur` en cada cuadro. Ahora se pinta una vez por texto y solo se copia.
- La ciudad en 2D (respaldo sin WebGL) se proyecta a un búfer y ordena índices, sin crear objetos por cuadro; las lomas fuera de la ventana no se mandan al lienzo.
- Con el estado plano (arriba del inicio) el canto y el lienzo WebGL ya no se limpian en cada cuadro: están vacíos y el navegador dejaba de volver a componerlos.
- No cambia lo que se ve: mismas operaciones de dibujo, en el mismo orden.

## Decisiones
- Causa de la caché rota: `document.fonts.check(c.font)` da `false` para siempre porque la lista de familias incluye la `"poppins Fallback"` / `"GeistSans Fallback"` de next/font (`src: local(...)`), que nunca pasa a `loaded`. Se pregunta solo por la primera familia, una vez por fuente, y la caché se vacía en `loadingdone`.
- Descartado: no repetir `c.font`/`letterSpacing` en `rotulos-legacy.ts`. El perfil se lo cobraba a `fuente()`, pero es el recálculo de estilos del cuadro (lo dispara el `matrix3d` del atlas); con menos asignaciones costó lo mismo. Microprueba: 0.4 µs por asignación.
- Descartado: bajar el dpr durante el movimiento. Con dpr 2 contra 1 no hubo diferencia medible en esta máquina (GPU M4); sin un equipo lento no se puede comprobar que ayude.
- Descartado: juntar rellenos del 2D por color o dibujar todas las sombras de una vez. Cambia el orden de pintado y por tanto el resultado donde se enciman.
- No se tocó `rotulos-legacy.ts`, `escena-acceso.ts`, `escena-guion.ts` ni los guiones (otros agentes los están editando), ni `scroll.ts`, `conductor.ts`, `inicio/`, `pitch/`.

## Cómo se probó
Brave sin ventana por CDP (ANGLE Metal, Apple M4; WebGL2 real), 1920×1080, dpr 1, build estático servido en el 3394. 2D = `getContext("webgl2")` forzado a `null`. Tres corridas por caso, medianas. Carga de la máquina alta toda la sesión (promedio 5–29).

```
node bench.mjs <rueda|continuo|acceso> <1|4> <gl|2d> [--perfil f.json] [--traza]   # scratchpad de la sesión
cd web && npx tsc --noEmit && npm test && npm run build
```

JS por cuadro (mediana, ms) y cuadros > 33 ms por corrida (antes → después):

| Caso | CPU | WebGL: JS | WebGL: > 33 ms | 2D: JS | 2D: > 33 ms |
|---|---|---|---|---|---|
| Inicio, rueda | ×1 | 1.9 → 0.9 | 0 → 0 | 2.7 → 1.8 | 0 → 0 |
| Inicio, rueda | ×4 | 6.7 → 3.1 | 3 → 0 | 11.2 → 6.2 | 16 → 0 |
| Inicio, continuo | ×1 | 1.7 → 0.9 | 0 → 0 | 2.5 → 1.8 | 0 → 0 |
| Inicio, continuo | ×4 | 5.6 → 2.2 | 7 → 0 | 10.0 → 5.7 | 16 → 0 |
| Acceso, 30 s | ×1 | 1.3 → 0.7 | 0 → 0 | 2.3 → 1.5 | 0 → 0 |
| Acceso, 30 s | ×4 | 4.4 → 1.6 | 0 → 0 | 8.4 → 5.0 | 1 → 0 |

El intervalo entre cuadros es 16.7 ms de mediana en todos los casos (el navegador sin ventana va a 60 Hz), por eso se reporta el JS por cuadro. Peor cuadro con ×4 en el inicio: 83–100 ms → 17–33 ms.

- Capturas en cuadros fijos antes/después (`/acceso/?t=3, 8.3, 14, 19.9, 27`; `/?t=0.7, 5, 9, 13, 17, 21`; inicio en la sección de bloqueo; `/pitch/laboratorio/?escena=bloqueo-b&t=9`; WebGL y 2D): idénticas píxel a píxel o dentro del ruido que ya hay entre dos capturas de la misma versión (≤ 4 niveles).
- `npx tsc --noEmit` limpio, `npm test` 429 de 429, `npm run build` con sus hashes de CSP.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Sin medir: GPU integrada lenta, proyector, Windows, rasterizado por software. El freno ×4 solo frena el hilo principal, no la GPU.
- El 2D sigue mandando ~3,800 rellenos por cuadro; su costo de rasterizado en un equipo sin GPU no se pudo medir.
- En el inicio, fuera del mapa: `UpdateLayoutTree` (~1.4 ms por cuadro con ×4) y el `ScrollProgress` de motion pesan tanto como el pintor ya optimizado.
- Otros agentes editan `rotulos-legacy.ts` y las escenas: esta rama no las toca, debería rebasar sin conflictos.
