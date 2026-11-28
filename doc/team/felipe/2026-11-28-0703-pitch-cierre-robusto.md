# Pitch: el cierre de la demo (Mis datos) ya no falla al llegar desde un beat anterior

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 07:03
- **Issue / PR:** sin issue / rama `cs/pitch-cierre-robusto` (sin PR; base `cs/pitch-vista`)
- **Archivos:** `web/src/components/pitch/escenas/panel-real/mis-datos.tsx`, `web/src/components/pitch/escenas/consulta/consulta-g.tsx`, `escenas/consulta/cierre.ts` y `cierre.test.ts` (nuevos)

## Qué cambió
- Causa del fallo en vivo («no baja, el clic se va a la nada, el formulario sale de la nada»): los injertos del cierre (perfil, reloj de la fecha y el desplegable con «Denunciar esta consulta») buscaban su nodo destino en un efecto que leía `raiz.current` de un `useRef` puesto en el elemento PADRE. React corre los efectos del hijo antes de ponerle el ref al padre, así que en el primer intento `raiz.current` era `null` y no había segundo intento. Solo aparecían si las consultas llegaban DESPUÉS de montar la página (recargando en el beat 5 o en el laboratorio). Llegando desde antes (el camino real de la presentación) nunca se montaban: sin desplegable ni botón, el cursor hacía clic en la fila y el formulario aparecía igual.
- Arreglo: el injerto recibe el elemento raíz por ref de callback (estado) y observa el DOM (`MutationObserver`): encuentra su destino cuando exista y lo sigue si cambia. Al quedar puesto el botón, la escena vuelve a medir los puntos del cursor.
- La secuencia del cierre sale de una sola línea de tiempo (`cierre.ts`, funciones puras con prueba): el tiempo del beat 7 no cuenta hasta que el 6 terminó, así que el formulario no puede verse sin la tarjeta abierta y el clic en el botón.
- Beat nuevo al final (0.1 s + 1.4 de espera; el 7 ya no tiene espera): absorbe un clic adelantado. Antes, un clic durante la pausa previa al botón saltaba a la escena siguiente sin mostrar la denuncia; ahora se queda en la escena y completa clic y cruce en orden. Duración total sin cambios.
- El cursor ya no usa un punto inventado a media ruta: sin medida se queda donde está, y la posición del botón se calcula desde la fila si aún no se midió.

## Decisiones
- No se tocó el motor (`motor/reloj.ts`), `piezas/` ni `arnes.tsx`.
- El resto de la demo no tiene este mecanismo (no usa injertos). Sí tiene otro, distinto y no arreglado aquí: un clic adelantado durante el tecleo entra a «Verificar» mientras el motor termina de teclear a 3×. Ver el informe.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
bash <scratchpad>/pitch/cierre-robusto/bateria.sh <carpeta> <puerto>   # 24 corridas en vivo (CDP, teclas reales, muestra cada 0.1 s)
```
Batería: entradas por `/pitch/#consulta-g/5`, `/6`, `/4`, toda la demo corrida, de regreso desde `valor-h` y laboratorio; clic puntual, adelantado (en el corte, durante el beat 6, al final del 6, en la pausa) y doble; CPU ×1, ×4 y ×6. Antes del arreglo: 7 de 24 fallaban (todas las que llegan al cierre desde un beat anterior: `#consulta-g/4` y la demo corrida, con cualquier patrón de clic y cualquier CPU), y en 2 más un clic en la pausa saltaba de escena sin mostrar la denuncia. Después: 0 de 24, también sobre `origin/main` (f24f7a3) ya fusionado; el clic en la pausa ahora se queda en la escena. tsc sin errores; 470 pruebas pasan (5 nuevas de `cierre.test.ts`); build bien. Registros y cuadros en `<scratchpad>/pitch/cierre-robusto/{antes2,despues,final,main}/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No se vio en un navegador con ventana ni con el clicker real.
- Clic adelantado durante el tecleo de Verificar (otro mecanismo): decidir si se arregla.
