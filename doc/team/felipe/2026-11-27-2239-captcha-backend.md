# CAPTCHA autoalojado en el backend: desafíos, login y exención de automatización

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 22:39
- **Issue / PR:** #91 / sin PR (rama `cs/captcha-1`; la sesión principal integra con web e integración)
- **Archivos:** `node/captcha.py` (nuevo), `node/auth.py`, `node/app.py`, `hub/app.py`, `attacks/client.py`, `tests/test_captcha.py` (nuevo), `tests/conftest.py`, `tests/test_auth.py`, `tests/test_login_incidents.py`, `tests/test_registry.py`, `tests/test_revision_13_16.py`

## Qué cambió
El nodo genera y valida CAPTCHAs propios, sin dependencias nuevas ni servicios externos:
- `POST /api/captcha/challenge` `{purpose: login|tracker, kind: imagen|texto}` → `{challenge_id, kind, image, prompt, expires_in: 120}`; 429 `RATE_LIMIT` con `Retry-After` si se piden demasiados.
- `POST /api/captcha/verify` `{challenge_id, answer, purpose: tracker}` → `{pass, expires_in: 120}`. `consume_pass(token, purpose)` queda lista para el rastreador (#26); hoy ningún endpoint la usa.
- `POST /api/auth/login` acepta además `captcha_id` y `captcha_answer` y por omisión los EXIGE. Códigos: `CAPTCHA_REQUIRED`, `CAPTCHA_INVALID`, `CAPTCHA_EXPIRED`, `CAPTCHA_USED` (400, mismo estilo que el resto).
- El hub ya reenviaba `/api/officer/captcha/*` sin sesión; ahora además manda `x-arco-client` con la IP del navegador (sobrescrita siempre) para que el límite de emisión cuente por cliente.

## Decisiones
- Imagen: 5 caracteres de `ACEFHKMNPRTUWXY3479` (sin 0/O/Q/D, 1/I/L/J, 2/Z, 5/S, 6/G, 8/B, V), glifos propios como trazos en una rejilla 10×14, con rotación, escala, sesgo, temblor en cada segmento y trazos de ruido con los mismos atributos. Los `<path>` se barajan y cada trazo puede ir al revés. Sin `<text>`, ids, clases ni comentarios. No distingue mayúsculas ni espacios.
- Texto: "¿Cuánto es siete más cuatro?" (sumas y restas de 1 a 9, sin negativos). Acepta "11" u "once". Un bot lo lee igual que un lector de pantalla: es un compromiso de accesibilidad y por eso su límite es mucho más bajo.
- Aleatoriedad con `secrets` (`secrets.SystemRandom` para la geometría). `challenge_id` de 192 bits; el `pass`, 256. Se guardan por su SHA-256, nunca en claro.
- Un solo uso: el desafío se saca de memoria en cuanto se presenta, acierte o no. Propósito cruzado o desconocido = `CAPTCHA_USED`. Vencido (120 s) = `CAPTCHA_EXPIRED` (se recuerda 5 min más para poder decirlo; después cuenta como desconocido). Comparación con `hmac.compare_digest`.
- Límites: `imagen` 20 por minuto por cliente; `texto` 5 cada 5 minutos por cliente; tope global de 2000 desafíos vivos, 2000 pases y 5000 clientes en memoria; si se llena, 429 en vez de crecer. El límite se cobra antes de dibujar, así que pedir de más no gasta CPU.
- Orden en el login: primero el CAPTCHA. Si falla, no se tocan credenciales, Argon2 ni el contador de 5 fallos, y la respuesta es la misma para una cuenta bloqueada, una que existe o una que no existe (sin oráculo de cuentas ni de bloqueo). Con el CAPTCHA bien, todo sigue igual: Argon2, TOTP con anti-replay, bloqueo de 5 minutos e incidentes `LOGIN_FAILED`/`LOGIN_LOCKED` en la bitácora.
- Los fallos de CAPTCHA mandan al hub solo el código (`kind=incident`, `reason=CAPTCHA_*`). No se escriben en la bitácora firmada: cualquiera sin cuenta podría inflarla, y los incidentes de login que ya se exportan no cambian.
- Exención para automatización local: apagada por omisión. Se prende SOLO si el proceso del nodo arranca con `ARCO_CAPTCHA_AUTOMATION=1` (exactamente "1"). Entonces el nodo genera una llave aleatoria nueva en `data/<nodo>/captcha-automation.key` (0600), lo avisa por stderr al arrancar, y acepta el login sin CAPTCHA solo si la petición trae esa llave en la cabecera `X-ARCO-Automation`. El hub nunca reenvía esa cabecera, así que desde la web no hay forma de saltarlo ni con la exención prendida. Sin la variable, el nodo borra cualquier llave vieja al arrancar. Se descartó `ARCO_CAPTCHA_LOGIN=off` a secas porque dejaría el login de la web sin CAPTCHA mientras está activa.
- Pruebas: los tests que inician sesión por programa usan el fixture `captcha_exempt`, que pone una llave aleatoria en esa app (mismo camino que la variable). Ninguno apaga el CAPTCHA.
- El middleware de registro deja pasar `/api/captcha/*` igual que `/api/auth/login`: si el registro venció, el login sigue siendo posible para que un admin lo refresque.

## Cómo se probó
```
.venv/bin/python -m pytest -q
.venv/bin/python -m ruff check --select E9,F63,F7,F82,F401,F811 .
python run_all.py                                   # sin variable: exige CAPTCHA
ARCO_CAPTCHA_AUTOMATION=1 python run_all.py         # con exención
ARCO_PENTEST_PASSWORD=… python -m attacks.run --user pentest
```
- pytest: 215 pasan, 1 se salta (23 nuevas en `tests/test_captcha.py`). ruff: sin errores.
- Con `run_all.py` en puertos por omisión, a través del hub (`/api/officer/...`): desafío imagen 200; login sin CAPTCHA 400 `CAPTCHA_REQUIRED`; respuesta incorrecta 400 `CAPTCHA_INVALID`; mismo desafío otra vez 400 `CAPTCHA_USED`; CAPTCHA de texto bien con contraseña mala 401 `LOGIN_FAILED` y luego el mismo desafío 400 `CAPTCHA_USED`; CAPTCHA bien con credenciales buenas 200; desafío `tracker` en login 400 `CAPTCHA_USED`; `verify` tracker 200 con `pass`; cabecera `X-ARCO-Automation` mandada por el hub 400 `CAPTCHA_REQUIRED`; sexto desafío de texto 429 con `Retry-After`.
- Con la exención prendida, los 4 nodos imprimen el aviso y `attacks.run` da 5/5. Sin la llave, `attacks` termina con un mensaje que dice cómo prenderla o usar `--token`.
- Muestras del SVG revisadas a ojo: se leen, con ruido.

## Evidencia ISO / ley
A.8.5 (autenticación segura): capa contra automatización antes de la contraseña y el TOTP, sin quitar MFA ni bloqueo. A.5.34 / LPDPPSO Qro: el CAPTCHA es local; ningún dato sale a terceros.

## Para el pitch / Q&A
"El CAPTCHA es nuestro y corre en el nodo: nada de Google. Frena bots baratos; lo que de verdad protege la cuenta sigue siendo la contraseña con TOTP y el bloqueo a los 5 fallos."

## Pendiente
- Avisar a Alondra (dueña de `node/`) del cambio aditivo en `Login` y de las rutas nuevas (lo hace Felipe antes del PR).
- Qué NO protege: un atacante con OCR o con personas resolviendo CAPTCHAs pasa la imagen; la pregunta de texto la resuelve cualquier script (por eso su límite es bajo). Detrás del hub, todos los navegadores de la misma máquina comparten límite (en la demo todo es 127.0.0.1). Un proceso local puede inventar `x-arco-client` para tener más cupo; el tope global lo acota. El estado vive en memoria: reiniciar el nodo borra desafíos y pases.
- La llave de automatización se queda en `data/` al apagar; el siguiente arranque la borra o la reemplaza.
- El endpoint del rastreador (#26) debe llamar `consume_pass(token, "tracker")`.
- BLUEPRINT C32 y Q&A 19: los actualiza el agente de integración.
