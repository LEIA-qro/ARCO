# CAPTCHA: ALTCHA en lugar del reto de imágenes hecho en casa

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-28 02:00, Querétaro.
- **Issue / PR:** #91 (seguimiento); pedido de Santiago: "el CAPTCHA de verdad".
- **Archivos:**
  - Nodo: `node/captcha.py`, `node/auth.py`, `requirements.txt`.
  - Web: `web/src/lib/arco/captcha*.ts`, `web/src/components/captcha/*`, `web/src/components/acceso/{formulario,servicio}.tsx?`, `web/src/components/mis-datos/portal.tsx`, `web/scripts/altcha-worker.mjs`, `web/package*.json`.
  - Pruebas y docs: `tests/test_captcha.py`, `doc/qa/captcha-modelo-amenaza.md`, `BLUEPRINT.md` (C32, fila 19), `WORKPLAN.md`.
- **Borrados:** `node/captcha_png.py`, `node/captcha_figuras.py`, `web/src/lib/arco/captcha-figuras.json` y `tests/e2e/captcha/`.

## Qué cambió
- El reto ahora es **ALTCHA** (MIT), un CAPTCHA reconocido de prueba de trabajo, en vez de la cuadrícula de imágenes y la pregunta de texto.
  - **El nodo** emite y verifica con `altcha==2.3.0` (PBKDF2/SHA-256, 20,000 iteraciones, firma HMAC con llave solo en memoria).
  - **La web** usa el widget oficial `altcha@3.5.0` ("No soy un robot") en un worker del mismo origen.
- **Lo que no cambió:** desafío de un solo uso, 120 s, ligado a su propósito; límites y pendientes por cliente; pases del rastreador; exención para `attacks/`; incidentes acotados.
- **Nuevo:** la carga útil debe ser la de ese `challenge_id`, porque el nodo guarda la firma esperada.
- **Simulado (web sin backend):** el mismo ALTCHA, creado y verificado en el navegador con `altcha/lib`. Se usa también para el login simulado, que ahora es asíncrono.

## Decisiones
- **reCAPTCHA, hCaptcha y Turnstile, descartados** (lo eligió Santiago entre opciones): necesitan internet, mandan datos de quien visita a Google o Cloudflare y obligarían a abrir la CSP.
- **Versiones:** las más nuevas con al menos 2 semanas publicadas: Python 2.3.0 (4 oct) y npm 3.5.0 (22 oct).
- **Widget `altcha/external`, sin workers en `blob:`:** el worker se copia del paquete a `public/altcha-pbkdf2.js` en `predev`/`prebuild` y no se sube al repo.
- **El arnés e2e de Felipe se borró:** su gancho revelaba las respuestas de las imágenes. Con ALTCHA el navegador resuelve solo. Queda en el historial.
- **No marqué la casilla en el navegador:** completar un CAPTCHA no lo hago yo, ni en nuestra app. Lo marca una persona.

## Cómo se probó
- `.venv\Scripts\python -m pytest -q`: 342 pasan, 7 omitidas. En `tests/test_captcha.py` (41) se resuelven desafíos reales.
- `ruff check --select E9,F63,F7,F82,F401,F811 .`: limpio.
- `cd web; npx tsc --noEmit`: sin errores. `npx vitest run`: 401 pasan; fallan 3 de `src/components/mapa/frontera.test.ts`, igual que en main en Windows.
- Interoperabilidad: un desafío del nodo (costo real) resuelto con `altcha/lib` en Node.js en 391 ms y aceptado por el nodo; reusarlo da `CAPTCHA_USED`.
- Navegador, `run_all.py --reset --cuentas`:
  - `/acceso?fuente=hub` y `/mis-datos?fuente=hub` muestran el widget ("No soy un robot", "Protegido por ALTCHA") con el tema oscuro, y `POST /api/officer/captcha/challenge` da 200.
  - CSP estricta sin `'unsafe-inline'`: el worker carga sin violaciones y ningún recurso sale del origen.
  - `?fuente=mock` también muestra el widget.

## Para el pitch / Q&A
"¿Por qué no reCAPTCHA?" → "Porque manda a Google los datos de quien entra, justo donde se teclea la CURP, y necesita internet. Usamos ALTCHA, de código abierto, que corre en nuestro propio nodo."

## Pendiente
- Alguien marca la casilla en `/acceso` y entra con `operador` (credenciales en `data\sejuve\credenciales-demo.json`).
- En las laptops: `git pull` y `.venv\Scripts\python -m pip install -r requirements.txt` (agrega `altcha`), y en `web/` un `npm ci` si se compila ahí.
- Avisar a Felipe: cambió su componente y su contrato (`TipoCaptcha` = "altcha", sin `tipoInicial` ni clases de la pregunta de texto).
