# CAPTCHA de imágenes: cuadrícula de 3 × 3 en lugar de los 5 caracteres

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 01:48
- **Issue / PR:** #91 / rama `cs/captcha-imagenes` (sin PR todavía)
- **Archivos:** `node/captcha.py`, `node/captcha_png.py`, `node/captcha_figuras.py`, `tests/test_captcha.py`, `tests/e2e/captcha/`, `web/src/components/captcha/`, `web/src/lib/arco/captcha*.ts`, `web/src/lib/arco/captcha-figuras.json`, `doc/qa/captcha-modelo-amenaza.md`, `BLUEPRINT.md` (C32 y fila 19), `WORKPLAN.md`

## Qué cambió
El reto `imagen` ya no son 5 caracteres distorsionados. Es una cuadrícula de 3 × 3 imágenes con la instrucción "Selecciona todas las imágenes con …" (llave, candado, casa, árbol, sobre, puente, reloj o barco). Entre 2 y 4 casillas son correctas y solo pasa el conjunto exacto. El nodo dibuja cada casilla para ese desafío, como PNG, con la biblioteca estándar. La alternativa de texto, los códigos `CAPTCHA_*`, la exención de automatización, los límites y los endpoints quedan igual.

## Decisiones
- **Una ronda, tolerancia cero.** Todo subconjunto de 2, 3 o 4 casillas es igual de probable (36 + 84 + 126 = 246): adivinar a ciegas acierta 0.41 %. Dos rondas duplicaban la molestia sin necesidad.
- **Sin dependencias nuevas.** No hay Pillow en el venv ni en `requirements.txt`. Las figuras se rellenan por tramos en una máscara a 3× y se mezclan con aritmética de enteros grandes sobre planos completos; un desafío cuesta unos 50 ms (antes 7 ms) y pesa unos 150 KB.
- **Nada delata la respuesta fuera de los pixeles.** Las 9 casillas se rellenan al mismo tamaño en bytes (chunk `paDd`), van como `data:` (sin URL ni caché), el orden y las correctas salen de `secrets`, y ninguna casilla se repite entre desafíos.
- **Contrato aditivo.** `POST /api/captcha/challenge` agrega `images` (9 `data:image/png`) y `target` ("una llave"); `image` queda siempre en `null`. `captcha_answer` / `answer` ahora son las casillas elegidas, base 0, separadas por comas ("0,4,7"), en cualquier orden. `common/schemas.py` no se tocó.
- **El modo simulado dibuja lo mismo en SVG** a partir de `captcha-figuras.json`, que es un volcado de `node/captcha_figuras.py`; una prueba falla si se desfasan.
- **Accesibilidad.** Cada casilla es una casilla de verificación ("Imagen 1 de 9") con foco visible; se usa completa con Tab y Espacio. Quien no ve las imágenes usa la pregunta de texto. No se describe el contenido de las casillas: sería dar la respuesta.

## Cómo se probó
```
.venv/bin/python -m pytest -q
.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .
cd web && npx tsc --noEmit && npm test && npm run build
node tests/e2e/captcha/run.mjs --desplazar 20000
```
Resultados en el informe de la tarea. Capturas revisadas en claro, oscuro, 390 px, error, cargando y pregunta de texto, con el servidor real y con el simulado.

## Evidencia ISO / ley
A.8.5 (autenticación segura): capa extra contra automatización en el login y en la identificación ciudadana. Evidencia: `doc/qa/captcha-modelo-amenaza.md` y `tests/test_captcha.py`.

## Para el pitch / Q&A
"El CAPTCHA es nuestro y corre sin internet: el nodo dibuja nueve imágenes nuevas en cada intento y solo él sabe cuáles son las correctas. Frena guiones baratos; un modelo de visión lo resuelve, por eso el control fuerte sigue siendo contraseña + TOTP + bloqueo."

## Pendiente
- Avisar a Alondra del cambio aditivo en la respuesta de `/api/captcha/challenge` (área `node/`).
- Abrir el PR (`Closes #91` no aplica: el issue ya está cerrado; referenciarlo).
- No se midió qué tan rápido lo resuelve un modelo de visión; el documento lo da por resuelto.
- El costo de CPU subió siete veces; si llega a importar, pre-dibujar casillas en segundo plano.
