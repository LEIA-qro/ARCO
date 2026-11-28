# CAPTCHA: correcciones de las validaciones de seguridad y funcional (#91)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:56
- **Issue / PR:** #91 / rama `cs/captcha-fix` (sin PR)
- **Archivos:** `node/captcha.py`, `node/captcha_png.py` (nuevo), `node/app.py`, `common/relay.py` (nuevo), `hub/app.py`, `run_all.py`, `tests/test_captcha.py`, `tests/test_cuentas.py`, `tests/e2e/captcha/` (`gancho/sitecustomize.py` nuevo, `lib/gancho.mjs`, `run.mjs`, `README.md`), `web/src/components/captcha/`, `web/src/components/acceso/`, `web/src/lib/arco/captcha*.ts`, `doc/qa/captcha-modelo-amenaza.md`, `BLUEPRINT.md`, `WORKPLAN.md`

## Qué cambió
- **H1:** la imagen ya no es SVG. El nodo la dibuja píxel a píxel y entrega un PNG gris + alfa con `zlib` y `struct`, sin dependencias: tinta oscura sobre fondo transparente, 240×80, unos 5 KB y unos 7 ms por desafío. El límite se cobra antes de dibujar, y el endpoint corre en el pool de hilos.
- **H2:** el tope global cuenta solo desafíos vigentes; los vencidos van a una lista aparte con su propio tope. Cada cliente tiene a lo más 10 pendientes (uno nuevo saca a su propio más viejo). Al llenarse el tope no se niega a nadie: sale el más viejo del cliente que más tiene.
- **H3:** el nodo cree `x-arco-client` solo si viene con `X-ARCO-Internal`, el secreto hub-nodo de `common/internal.py`. Es el mismo que llegó de main para `/internal/event`, así que no se duplica el mecanismo. El hub cuenta la IP TCP (`run_all.py` lo arranca con `--no-proxy-headers`). Solo toma la última entrada de `X-Forwarded-For` si la petición viene de un proxy nombrado en `ARCO_TRUSTED_PROXIES`.
- **H6:** `node/` ya no tiene gancho de prueba. Ahora está en `tests/e2e/captcha/gancho/sitecustomize.py`, que solo se carga si el arnés pone esa carpeta en `PYTHONPATH`.
- **H7 y punto 5:** un vencimiento ya no es incidente. Los demás fallos de CAPTCHA llegan al hub como máximo 1 por cliente por minuto, y 10 por minuto en total.
- **H8:** `repr=False` en `answer`, `challenge_id` y el cliente.
- **Web:**
  - Un solo desafío por carga: fuente del servidor estable y arranque diferido un tick.
  - Sin #418: el rótulo de simulación se decide después de montar, y en `/acceso` se quitó el del CAPTCHA (queda el del mapa).
  - El 429 usa el `Retry-After` real, no lo tapa el error de campo vacío y pide otro solo (con anuncio).
  - Foco opaco en "No puedo ver la imagen" y `title` duplicado fuera.
  - El aviso de "sin conexión" se limpia al llegar un desafío.
- **H5:** el modelo de amenaza, C32, Q&A 19 y WORKPLAN dicen ahora lo que el control hace y lo que no. `run_all.py` avisa si la exención quedó puesta en la terminal.

## Contrato (cambio del campo `image`)
`POST /api/captcha/challenge` → `image`: `"data:image/png;base64,…"` (antes `data:image/svg+xml`). Mismo nombre de campo y misma forma; `null` en `texto`. El simulador del navegador sigue dando SVG y el componente acepta los dos.

## Decisiones
- **Fondo transparente en lugar de opaco:** la imagen toma el color del campo, en claro y en oscuro. La inversión con CSS sigue sirviendo en oscuro.
- **Expulsión:** al llenarse, sale el más viejo del cliente con más pendientes, no el más viejo global. Así una inundación desde muchas IP no saca el desafío de una persona que solo tiene uno.
- **Confianza en `X-Forwarded-For`:** es explícita (`ARCO_TRUSTED_PROXIES`) y no se deduce. En el EC2 hace falta poner `ARCO_TRUSTED_PROXIES=127.0.0.1` en el contenedor; si no, todos comparten un cupo. `infra/` no está en el repo y no lo toqué.
- **Commits:** van por grupo de archivos (H1/H2/H8 juntos en `node/captcha.py`, H3/H7 juntos en `node/app.py`), porque comparten archivos.

## Cómo se probó
```
.venv/bin/python -m pytest -q                       # 295 passed, 1 skipped
.venv/bin/python -m ruff check --select E9,F63,F7,F82,F401,F811 .   # limpio
cd web && npx tsc --noEmit && npm test && npm run build   # 0 errores; 38 archivos, 321 pruebas; build con csp-hashes
node tests/e2e/captcha/run.mjs --desplazar 23000    # 24 ok · 0 fallan · 0 omitidas (tras el merge de main)
python extractor.py --png <checkout> 200            # 0/200 resueltos por estructura (antes, en b781f97: 195/200)
python probe2.py fill    # 2100 peticiones con XFF rotando: 20×200 y 2080×429; otro cliente obtiene desafío y entra (200)
python probe2.py limits  # XFF rotando y x-arco-client falso: todo 429; X-ARCO-Internal falso: 429
```
- **Muestras:** 20 montadas en una imagen; se leen. Tiempo 6–7 ms y 5.1–5.4 KB por PNG (12 ms por HTTP).
- **CDP (Brave, puerto 34100):** en `/acceso?fuente=hub` hay 1 petición de desafío por carga, ningún error de JS ni #418, `html.dark` aplica en oscuro, un solo "Simulación" y ninguna petición fuera del origen. Solo quedan los 401 de la sonda de sesión, que se esperan.

## Evidencia ISO / ley
A.8.5 (autenticación segura): el CAPTCHA es una capa de fricción; el control sigue siendo MFA + bloqueo. A.8.16 (monitoreo): los incidentes de CAPTCHA se limitan para que no tapen incidentes reales.

## Para el pitch / Q&A
"El CAPTCHA lo dibuja nuestro nodo, sin internet. Frena scripts baratos, pero no es la defensa principal: un OCR lo puede leer. La defensa es contraseña + TOTP + bloqueo."

## Pendiente
- **Infra:** poner `ARCO_TRUSTED_PROXIES=127.0.0.1` en el contenedor del EC2 (`docker-compose.prod.yml`, fuera del repo).
- **H4:** bloqueo por (usuario, IP) o espera progresiva. Hoy, 5 CAPTCHA resueltos bloquean la cuenta de otra persona.
- **H9:** cupo de la pregunta de texto detrás de un NAT.
- **#26:** el rastreador debe consumir el pase.
- **Cuentas del pentest:** los scripts que inicien sesión por el hub con `data/cuentas.py` necesitan la exención, igual que `attacks/`.
- **No medido:** la legibilidad con personas reales.
