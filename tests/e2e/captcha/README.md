# Arnés de punta a punta del CAPTCHA (#91)

Levanta la demo completa (`python run_all.py`) con datos limpios, prueba la API del CAPTCHA por el proxy del hub y recorre la web con **Brave sin ventana** por CDP, con clics y teclado reales. No usa dependencias nuevas: solo `node` (22 o más, por `WebSocket` y `fetch`) y el Python del proyecto. No lo corre `pytest` ni el CI: tarda unos 6 minutos (espera a que venza un desafío) y necesita la web compilada y un navegador.

## Un comando

Desde la raíz de un checkout con la web compilada (`web/out/`) y el venv del proyecto:

```
node tests/e2e/captcha/run.mjs
```

Si ya hay otra demo en los puertos normales (8787, 8000, 8001–8004, 9001–9004), córrelo sobre una copia temporal con los puertos desplazados (no toca el checkout):

```
node tests/e2e/captcha/run.mjs --desplazar 20000
```

Opciones: `--checkout <dir>` (otro checkout; por omisión, este), `--python <exe>` (por omisión `.venv` del checkout o `ARCO_PYTHON`), `--browser <exe>` (por omisión Brave; también `ARCO_E2E_BROWSER`), `--out <dir>` (resultado y capturas), `--keep` (no borra el directorio temporal).

Sale con `0` si todo pasa, `1` si algo falla, `2` si el backend no tiene el gancho de prueba y `3` si no pudo correr (puertos ocupados, falta `web/out`, la demo no arrancó).

## Qué hace

1. Revisa que los puertos de la demo y el de CDP (`31491`, fijo) estén libres. Nunca prueba contra una demo ajena.
2. Arranca `run_all.py` con `ARCO_DATA_DIR` y `ARCO_PKI_DIR` en un directorio temporal (llaves, CA y semilla nuevas) y **sin ninguna variable `ARCO_*` heredada**: ni la exención de automatización ni el modo demo.
3. Crea cuentas de operador con `cuentas.py`: contraseña y semilla TOTP aleatorias, generadas al vuelo. Solo viven en la memoria del arnés y en la base temporal; no se imprimen ni se guardan en el repo.
4. Corre las pruebas y escribe `resultado.json`, `peticiones.json` (URL, método y estado, sin cuerpos) y una captura por cada fallo.
5. Detiene la demo y el navegador. Borra el temporal si todo pasó.

## Qué cubre

| Prueba | Cómo |
|---|---|
| `run_all.py` no enciende el gancho ni la exención | lectura del archivo |
| Por omisión el login exige CAPTCHA (`CAPTCHA_REQUIRED`) y eso no cuenta como fallo de contraseña | API + tabla `attempts` |
| Desafío de imágenes: id opaco, 9 `data:image/png` distintos y del mismo tamaño en bytes, sin texto ni metadatos; la respuesta (2 a 4 casillas) no viaja en la carga útil | API |
| Desafío de texto: pregunta, sin imagen, respuesta numérica | API |
| Login correcto → 200; reutilizado → `CAPTCHA_USED`; incorrecto → `CAPTCHA_INVALID` y queda consumido; desconocido → `CAPTCHA_USED` | API |
| Propósito cruzado (rastreador ↔ login) rechazado | API |
| 5 CAPTCHA fallidos no suman fallos de contraseña; CAPTCHA bueno con contraseña mala sí suma uno | API + tabla `attempts` |
| `verify` del rastreador da un pase; repetir → `CAPTCHA_USED` | API |
| Vencido → `CAPTCHA_EXPIRED` en login y en `verify` | API, tras esperar `expires_in` |
| Login en `/acceso` con CAPTCHA correcto entra a `/panel`; una sola petición de login con `captcha_id`, `captcha_answer` y `totp`; el paso TOTP no muestra ni pide otro CAPTCHA | navegador, clics y teclado |
| Reenviar desde el navegador la misma petición de login → `CAPTCHA_USED` | `fetch` en la página |
| "Otro reto" trae un desafío nuevo | navegador |
| Cuadrícula **solo con teclado**: Tab por las 9 casillas con foco visible, Espacio marca, Enter envía, y entra | navegador |
| CAPTCHA incorrecto: aviso en `role=alert`/`aria-live`, error asociado al campo (`aria-invalid`/`aria-describedby`), desafío nuevo, usuario conservado, cero fallos de contraseña; luego entra con el nuevo | navegador + tabla `attempts` |
| "No puedo ver las imágenes" → pregunta de texto → entra, **solo con teclado** (Tab, Enter, teclas) | navegador |
| `/mis-datos`: identificación con CAPTCHA del servidor → `verify` → pase; el pase no queda en `localStorage`/`sessionStorage` | navegador |
| El desafío vence en pantalla: la página pide otro y lo anuncia en `aria-live` | navegador, ~2 min |
| Ninguna petición del navegador sale del origen (y el navegador corre con DNS bloqueado salvo 127.0.0.1) | registro de CDP |
| Sin violaciones de CSP en la consola | `securitypolicyviolation` + consola |
| Ninguna petición del CAPTCHA lleva CURP ni folio | URL y cuerpo de cada petición |
| La pregunta de texto tiene límite (429 `RATE_LIMIT`) | API, al final porque agota el cupo |

El cupo de emisión es por cliente y aquí todo sale de 127.0.0.1, así que el arnés espera cuando hace falta para no chocar con el límite (`ARCO_E2E_CUPO_IMAGEN`, 20 por minuto por omisión).

## El gancho de prueba (vive aquí, no en el backend)

Para "resolver" el CAPTCHA sin un modelo de visión, el arnés lee la respuesta que el nodo publica **solo dentro del proceso que lanza el arnés**:

- `gancho/sitecustomize.py` envuelve `node.captcha.Captcha.issue` y agrega una línea JSON por desafío (`{"challenge_id", "purpose", "kind", "answer"}`; en `imagen` la respuesta son las casillas correctas, p. ej. `"0,4,7"`) a la ruta de `ARCO_CAPTCHA_TEST_ANSWERS`, en un archivo `0600`.
- Python solo carga ese archivo si su carpeta está en `PYTHONPATH`. El arnés pone esa carpeta y la variable únicamente en el `run_all.py` que lanza (los nodos lo heredan) y borra el archivo al terminar.
- `node/` no tiene ningún gancho: un `python run_all.py` normal no tiene nada que encender, aunque la variable esté puesta.

Toda la lectura del gancho está en `lib/gancho.mjs`. Sin gancho, las pruebas que necesitan resolver el CAPTCHA se marcan como omitidas y el arnés sale con `2`.

## Archivos

- `run.mjs`: el arnés.
- `lib/cdp.mjs`: cliente CDP mínimo (lanzar Brave, clics y teclas reales).
- `lib/totp.mjs`: TOTP RFC 6238 para las cuentas de prueba.
- `lib/gancho.mjs`: de dónde sale la respuesta del CAPTCHA.
- `gancho/sitecustomize.py`: el gancho que publica las respuestas, solo en el proceso del arnés.
- `cuentas.py`: crea las cuentas de prueba y lee el contador de fallos.
