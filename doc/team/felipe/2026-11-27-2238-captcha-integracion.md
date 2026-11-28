# CAPTCHA autoalojado: documentación, modelo de amenaza y arnés de punta a punta

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 22:38
- **Issue / PR:** #91 / sin PR (rama `cs/captcha-3`; la sesión principal integra con `cs/captcha-1` y `cs/captcha-2`)
- **Archivos:** `BLUEPRINT.md`, `WORKPLAN.md`, `doc/qa/captcha-modelo-amenaza.md` (nuevo), `doc/qa/matriz-permisos-roles.md`, `doc/qa/politica-legal-seudonimos.md`, `tests/e2e/captcha/` (nuevo)

## Qué cambió
- BLUEPRINT C32 y §1 fila 19: el CAPTCHA ya no es "solo en el rastreador, en producción". Va en `/acceso` y en `/mis-datos`, autoalojado. MFA y bloqueo siguen siendo el control principal. §2.Q7 dice que va en el paso de credenciales y no se repite en el TOTP.
- `doc/qa/`: modelo de amenaza nuevo (qué frena, qué no, supuestos). En la matriz de roles y en la política legal se quitó "en producción" donde ya no aplica.
- WORKPLAN: fila nueva en "Qué es real" y cómo correr `attacks/` con la exención (`ARCO_CAPTCHA_AUTOMATION=1`).
- `tests/e2e/captcha/`: arnés en Node sin dependencias (CDP por WebSocket, Brave sin ventana, puerto CDP 31491).

## Decisiones
- El arnés nunca prueba contra una demo ajena: si un puerto está ocupado, se detiene. Con `--desplazar N` corre sobre una copia temporal con los puertos movidos. Nació de un error: en la primera corrida mi `run_all.py` no arrancó porque la demo de `c1` ocupaba los puertos, y el arnés le mandó unas peticiones a esa demo.
- Gancho de prueba propuesto: `ARCO_CAPTCHA_TEST_ANSWERS=<ruta>` hace que el nodo escriba la respuesta de cada desafío en ese archivo (0600). Sin OCR. `run_all.py` nunca pone la variable. Solo `lib/gancho.mjs` sabe de él.
- El desafío que se resuelve es el que la página muestra (por la imagen o por la pregunta), no el último pedido: `/acceso` pide dos al cargar.
- El arnés reparte sus peticiones según el cupo de emisión (20 por minuto por cliente): la API del arnés y el navegador salen los dos de 127.0.0.1.
- Cuentas de prueba con contraseña y semilla TOTP aleatorias (`cuentas.py`), en un `ARCO_DATA_DIR` temporal. No se imprimen.

## Cómo se probó
Combinación temporal fuera del repo: merge de `cs/captcha-1` + `cs/captcha-2` + `cs/captcha-3` + `origin/main` (a62db2a), sin conflictos, con el gancho aplicado solo en esa copia.
```
python -m pytest -q                                   # 220 passed, 1 skipped
ruff check --select E9,F63,F7,F82,F401,F811 .         # All checks passed
npx tsc --noEmit; npx vitest run; next build          # 0 errores · 278 tests · build ok
node tests/e2e/captcha/run.mjs --checkout <combinación> --desplazar 20000
```
Arnés: 24 ok, 0 fallan. `run_all.py` sin variable: login sin CAPTCHA → 400 `CAPTCHA_REQUIRED`, `attacks.run` termina con un mensaje que explica la exención. Con `ARCO_CAPTCHA_AUTOMATION=1`: 5/5 ataques; la cabecera `X-ARCO-Automation` mandada por el hub no sirve (sigue `CAPTCHA_REQUIRED`).

## Evidencia ISO / ley
A.8.5 (autenticación), A.8.29 (pruebas de seguridad: `resultado.json` del arnés). LPDPPSO Qro art. 19: ninguna petición del CAPTCHA lleva CURP ni folio (lo comprueba el arnés).

## Para el pitch / Q&A
"El CAPTCHA es nuestro y corre en el nodo, sin internet. Frena bots baratos; la cuenta la protegen la contraseña con TOTP y el bloqueo."

## Pendiente
- Integrar el gancho `ARCO_CAPTCHA_TEST_ANSWERS` en `node/captcha.py` (backend); sin él el arnés sale con 2.
- `/acceso` pide 2 desafíos al cargar (gasta cupo). Lo ve la web.
- Desactualizados que no son míos: `attacks/run.py` y `attacks/__init__.py` (Diego Pasaye) y el texto de `/panel/ataques` (`ataques-view.tsx`) dicen `python -m attacks.run` sin la exención. `doc/pitch.md` (Diego Perea) no menciona el CAPTCHA, y si se corren ataques en vivo la demo tiene que arrancar con la exención.
- No probado en Windows ni con lector de pantalla real.
