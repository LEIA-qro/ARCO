# Pitch: el contador de ataques se vuelve los documentos copiados (problema-b)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 05:31
- **Issue / PR:** sin issue / rama `cs/pitch-problema-docs` (sin PR todavía)
- **Archivos:** `web/src/components/pitch/escenas/problema/problema-b.tsx`, `escenas/problema/comun.tsx`, `escenas/gancho/gancho-a.tsx`, `presentacion/secuencia.ts`, `presentacion/control.ts`, `presentacion/secuencia.test.ts`, `archivo.ts` (comentario), `README.md` del pitch, `catalogo.json`, `doc/design/pitch/ideas/escenas.json`

## Qué cambió
- Sale del pitch el dato de 12.6 / 9.5 trámites por persona (barras, cifra y fuente INEGI). Ya no está en pantalla ni en las notas.
- `problema-b` se llama «De los ataques a las copias» y arranca en el mismo cuadro en que termina `gancho-a`: el contador sigue 0.7 s, se detiene, cada dígito se voltea en una hoja, y de cada hoja sale una copia a cuatro carpetas rotuladas (SEJUVE, Registro Civil, CEA, Finanzas). Cierra con «ARCO · 0 documentos copiados» y «~~Copiar~~ para verificar».
- En `/pitch/` el paso gancho → problema es un corte, no un fundido (`CORTES` en `secuencia.ts`).
- `gancho-a`: la última espera baja de 14 a 5 s y su nota se queda en la frase de los 50 mil intentos; lo del PDF y «¿cuántas copias?» se dice ya sobre los documentos.

## Decisiones
- El gesto es un volteo (el dígito se cierra sobre su eje y lo que se abre es una hoja): se lee desde el fondo y dice «detrás de la cifra están nuestros documentos».
- Para que no se lea «un ataque = un documento»: la leyenda y la marca se retiran y la cifra se detiene ANTES del volteo; las hojas son una por dígito, sin número; nunca hay una cifra de documentos en pantalla.
- De cada documento sale una copia a CADA carpeta (la última tanda son los originales): es «los mismos documentos en cuatro lugares», no un reparto.
- Carpetas con nombre: las cuatro dependencias de la demo, «Finanzas» en corto. 32 px sobre el frente.
- Composición vertical (ARCO arriba, Hoy abajo) en vez de dos columnas: los documentos caen de donde estaba la cifra, y el 0 de ARCO entra arriba con la tipografía del contador.
- Mientras corre, la cifra es el mismo `Contador` del gancho; las fichas por dígito entran al empezar el volteo (con fichas desde el inicio había 94 px de diferencia de suavizado).
- El instante en que la cifra se detiene se anota una vez en un ref (restar dos relojes por cuadro la hacía temblar). Congelada (`?t=`) se calcula directo.
- `presentacion/`: `CORTES` + `corteTras(i)` en `secuencia.ts`; `control.ts` lo usa en `siguiente()` y en el automático, y `promover` da un `paso(0)` a la escena pre-cargada para que escriba el cuadro de ahora antes de verse. Hacia atrás sigue el fundido.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3395
node <scratchpad>/pitch/problema-docs/tira.mjs tira - 1920 1080 gancho-a:12.1 0 0.2 … 23
node <scratchpad>/pitch/problema-docs/empalme.mjs empalme 11
python3 -I <scratchpad>/pitch/problema-docs/dif.py <a.png> <b.png>
```
- tsc limpio; 52 archivos, 442 pruebas; build y CSP sin avisos.
- Laboratorio: `gancho-a` t=12.1 contra `problema-b` t=0: 0 px distintos. En `/pitch/` congelada (`?escena=…&t=`): 0 px distintos.
- En vivo en `/pitch/`: la caja de la cifra es la misma antes y después del clic (480.47, 300, 959.05 × 260), el valor sigue al reloj compartido (desfase de 21 a 61 intentos, menos de un cuadro) y se detiene a los 0.7 s.
- Capturas vistas: tira cada 0.2 s de los tres beats, 1366×768, tema claro, movimiento reducido y `?zonas=1`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Detrás de esa cifra están nuestros documentos: hoy los mismos papeles viven copiados en cuatro dependencias. Con ARCO, cero documentos copiados.»

## Pendiente
- Perea recorta `doc/pitch.md` (la frase de los 12.6 trámites); aquí no se tocó.
- La corrida sola queda en 2:48.1 (calculado con `plan.ts`; no se midió de nuevo por CDP de punta a punta).
- No se probó en proyector ni con clicker; tampoco el regreso (←) de problema a gancho en capturas.
- Con menos de 9.7 s de contador la cifra tiene 5 dígitos y salen 5 hojas: funciona, no se capturó.
