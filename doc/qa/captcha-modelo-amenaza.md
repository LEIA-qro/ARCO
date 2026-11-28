# CAPTCHA (ALTCHA): modelo de amenaza (#91)

**Qué es:** [ALTCHA](https://altcha.org), un CAPTCHA de código abierto (licencia MIT) por **prueba de trabajo**.
- **Dónde va:** en el login de funcionarios (`/acceso`) y en la identificación ciudadana (`/mis-datos`).
- **Cómo corre:** el nodo emite y verifica los desafíos (biblioteca `altcha` de PyPI, `node/captcha.py`). La web los resuelve con el widget oficial (`<altcha-widget>`, paquete npm `altcha`) en un Web Worker del mismo origen.
- **Sin terceros:** no interviene ningún servicio externo. Funciona sin internet y cumple la CSP estricta del hub.
- **Dónde encaja:** es una capa de [seguridad.md](../seguridad.md) (web y login), no el control principal.

**Por qué no reCAPTCHA, hCaptcha o Turnstile:** los tres cargan scripts y verifican en servidores de Google o Cloudflare. Eso rompe la demo sin internet. También manda la IP, las cookies y el comportamiento de quien visita a un tercero, justo en la pantalla donde se teclea la CURP, y obliga a abrir la CSP a dominios externos. ALTCHA es un producto reconocido sin esas tres pegas.

**Cómo es el reto:**
1. La persona marca "No soy un robot".
2. El navegador busca un número que, pasado por PBKDF2/SHA-256 con 20,000 iteraciones junto con la sal del desafío, dé una llave que empiece con `00`. Son unos 256 intentos en promedio y tarda medio segundo en una laptop.
3. El widget manda la solución junto con el desafío firmado.
4. El nodo comprueba la firma HMAC, la solución y la vigencia.

No hay imágenes ni pregunta que leer, así que la misma casilla sirve con teclado y con lector de pantalla.

**Lo que es y lo que no:** fricción contra la automatización barata. No es un control fuerte. En el login, el control principal sigue siendo contraseña + TOTP y el bloqueo de 5 minutos tras 5 fallos (C29).

## Qué frena

- **Guiones baratos que prueban contraseñas en masa contra `/api/auth/login`.** Cada intento necesita un desafío nuevo resuelto, que cuesta CPU real en el cliente. Un desafío sirve para un solo intento, venza o no, y el servidor lo valida antes de mirar la contraseña.
- **Falsificar o alterar un desafío.** El nodo firma cada desafío con HMAC-SHA256. La llave vive solo en la memoria de ese proceso: no se guarda en disco y cambia al reiniciar. Si cambian el costo, el propósito, la sal o la vigencia, la firma no coincide (`CAPTCHA_INVALID`).
- **Inventarse una solución.** El nodo recalcula la llave derivada con el número que trae la carga útil. Si no empieza con `00`, es inválida.
- **Mover una solución a otro desafío.** El nodo guarda la firma esperada de cada `challenge_id`. Una carga resuelta para otro desafío, aunque sea del mismo propósito y esté vigente, es `CAPTCHA_INVALID`.
- **Reutilizar un desafío resuelto.** Se consume en cuanto se presenta (`CAPTCHA_USED` la segunda vez).
- **Guardar desafíos para después.** Vencen a los 2 minutos, con dos relojes: el del nodo y el `expiresAt` firmado de ALTCHA (`CAPTCHA_EXPIRED`).
- **Usar un desafío del rastreador para el login, o al revés.** Cada desafío lleva su propósito (`login` o `tracker`), también dentro de lo firmado, y solo sirve para él.
- **Saltarse la UI.** La validación está en el backend; la web solo resuelve.
- **Pedir desafíos sin límite.** Cada cliente tiene un límite de emisión (20 por minuto, 429 `RATE_LIMIT`) y a lo más 10 desafíos pendientes: uno nuevo saca al más viejo de ese mismo cliente.
- **Dejar sin desafíos a los demás.** El tope global (2000) cuenta solo desafíos vigentes. Al llenarse no se niega a nadie: sale el desafío más viejo del cliente que más tiene.
- **Inventarse un cliente para saltar el límite.** El nodo solo cree la dirección que le pasa el hub (`x-arco-client`) si viene con el secreto que comparten hub y nodos (`X-ARCO-Internal`, `data/hub/internal.key`). El hub cuenta la dirección TCP y no cree en `X-Forwarded-For`, salvo que venga de un proxy nombrado en `ARCO_TRUSTED_PROXIES`.
- **Llenar el panel de incidentes con fallos de CAPTCHA.** Cada cliente genera a lo más un incidente de CAPTCHA por minuto, con un máximo de 10 por minuto en total. Un desafío vencido no es incidente.

## Qué no frena

- **Un script que paga la prueba de trabajo.** Es la naturaleza de ALTCHA: no adivina si quien está del otro lado es humano, sino que vuelve caro cada intento. Unos 0.4 s de un núcleo por desafío. Un atacante con muchos núcleos sigue pudiendo, pero cada intento le cuesta y está limitado por cliente.
- **Bloquear la cuenta de otra persona.** El bloqueo (C29) es por cuenta: cinco desafíos resueltos con contraseñas falsas bloquean esa cuenta 5 minutos. El CAPTCHA lo hace más lento, no lo impide. Seguimiento pendiente: bloqueo por (usuario, IP) o espera progresiva.
- **Un atacante que ya tiene contraseña y TOTP válidos.** Eso lo cubren MFA, la atribución en bitácora y los límites por funcionario.
- **Abuso desde dentro del nodo.** Quien administra el nodo puede leer el estado en memoria, incluida la llave HMAC; el CAPTCHA no es una frontera contra la STI (§1 fila 17).
- **Enumerar CURPs en el rastreador.** Lo que lo frena es que no hay oráculo de existencia y que la consulta pide CURP + folio. El CAPTCHA solo la hace más lenta.
- **Tráfico masivo desde muchas IP.** Emitir un desafío cuesta casi nada; verificarlo cuesta una derivación PBKDF2 de 20,000 iteraciones (unos milisegundos). El límite por cliente y la expulsión justa no sustituyen a una protección de red.

## Supuestos

1. **Todo es local.**
   - El widget se empaqueta en el build (`altcha/external`, sin CDN).
   - El worker de PBKDF2 se sirve desde el mismo origen (`/altcha-pbkdf2.js`, copiado del paquete por `web/scripts/altcha-worker.mjs`), así que cumple `worker-src 'self'` sin `blob:`.
   - El desafío llega como datos, no como una URL a la que el widget llame.
   - Funciona sin internet.
2. **Ningún dato de ciudadanos entra al CAPTCHA.** Las peticiones de desafío y verificación no llevan CURP ni folio, y nada del CAPTCHA se guarda en bitácora con datos personales.
3. **Estado en memoria de un solo proceso,** como las sesiones. Si el nodo se reinicia, cambia la llave HMAC: los desafíos pendientes dejan de valer y el widget pide otro. Con varios procesos haría falta un almacén compartido.
4. **El fallo del CAPTCHA no cuenta como fallo de contraseña.** Así quien manda basura sin resolver el CAPTCHA no bloquea la cuenta de un funcionario.
5. **La exención de automatización está apagada por omisión.**
   - **Para qué existe:** los clientes del propio proyecto (`attacks/`, pruebas) usan una exención explícita y estrecha, solo para desarrollo local.
   - **Cómo se enciende:** con `ARCO_CAPTCHA_AUTOMATION=1` en el entorno de `run_all.py`, que lo avisa al arrancar.
   - **Qué no cambia:** la web sigue pidiendo CAPTCHA aunque esté encendida.
6. **El rastreador todavía es simulado (#26).** `/api/captcha/verify` entrega un pase de un solo uso y `consume_pass` está probada, pero hoy ningún endpoint la usa.
7. **En producción, Caddy es el único proxy,** y el contenedor corre con `ARCO_TRUSTED_PROXIES=127.0.0.1` (ver `infra/`, fuera de este repo).
8. **Versiones fijas:** `altcha==2.3.0` (Python) y `altcha@3.5.0` (npm). Las dos tenían más de dos semanas publicadas al adoptarlas.

## Cómo se comprueba

- **Backend:** `pytest -q tests/test_captcha.py` resuelve desafíos reales de ALTCHA (con un costo bajo para que sea rápido). Cubre:
  - resultado: correcto, solución equivocada, basura, vencido (con los dos relojes) y reutilizado;
  - firma y destino: carga movida a otro desafío, propósito cruzado, desafío alterado y firmado por otro nodo;
  - límites: pendientes por cliente, inundación y expulsión;
  - exención, llave del hub y `X-Forwarded-For`.
- **Web:** `npx vitest run src/components/captcha src/lib/arco src/components/acceso src/lib/rastreador`. Cubre la vista del widget, el control (vencimiento, 429, carreras) y el simulado.
- **Interoperabilidad:** un desafío emitido por el nodo en Python, resuelto con la biblioteca de ALTCHA en JavaScript (la misma que usa el worker del navegador) y aceptado por el nodo. Resuelto en ~0.4 s con el costo real.
- **En el navegador, con la demo completa y la CSP estricta:**
  - el widget se dibuja en `/acceso` y `/mis-datos`;
  - el desafío llega del nodo;
  - el worker carga sin violar la CSP;
  - ningún recurso sale del origen.
- **Web de demostración sin backend:** usa el mismo ALTCHA, con desafíos creados y verificados en el navegador (`web/src/lib/arco/captcha-simulado.ts`). La llave vive en la página, así que no protege nada; está rotulado como demostración.
