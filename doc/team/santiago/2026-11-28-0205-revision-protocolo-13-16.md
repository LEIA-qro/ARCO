# Revisión de calidad del protocolo (#13–#16): 4 fallos confirmados y arreglados

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-28 02:05
- **Issue / PR:** Refs #13 #14 #15 #16 / rama `protocol/revision-13-16`
- **Archivos:** `node/expedientes.py`, `node/app.py`, `registry/trust.py`, `tests/test_revision_13_16.py`

## Qué cambió
Alondra había encontrado fallos en #13–#16 pero su sesión se perdió. Releí todo el código (registry/, node/, hub/app.py,
common/schemas.py solo lectura) contra lo que promete el BLUEPRINT. Cada hallazgo tiene una prueba en
`tests/test_revision_13_16.py` que falla con el código de `main` y pasa con el arreglo.

| # | Archivo:línea (antes) | Qué pasaba | Gravedad | Estado |
|---|---|---|---|---|
| H1 | `node/app.py:267` (`bind_folio`), `node/expedientes.py:44` | El folio se ligaba solo a la CURP. La CEA se consulta por `cuenta_cea`, así que con un folio y la misma CURP un funcionario podía sondear otras cuentas CEA (C15: un folio = un ciudadano). | alta | arreglado |
| H2 | `node/app.py:135` (consulta del par) | En un rechazo, el `purpose_code` sin validar de los claims iba al hub y a la alerta. Si no era texto, `HubEvent` reventaba: 500 en vez de un rechazo firmado y sin alerta. Si era texto, podía llevar una CURP en claro al hub. | media | arreglado |
| H3 | `registry/trust.py:108` | Se contaban firmantes por nombre, no por llave: una misma llave publicada con dos nombres en `trust_roots.json` alcanzaba el 2-de-3. | baja (las raíces son locales) | arreglado |
| H4 | `node/app.py` (API local) | El 422 por defecto de FastAPI repite cada valor inválido: la contraseña (si pasa de 128), el TOTP y la CURP mal escrita volvían en la respuesta. | media | arreglado |

Arreglos (el cambio más pequeño):
- H1: tabla nueva `expedientes_cuentas(folio, account_pseudonym)`. La cuenta se liga la primera vez que llega; después, otra cuenta da `FOLIO_SUBJECT_MISMATCH` (403, alerta, nada sale al custodio). Las peticiones sin cuenta (`/api/demo/unauthorized`) siguen igual. Solo se guarda el seudónimo.
- H2: igual que `local_denial`: solo un `purpose_code` de las políticas firmadas llega a la bitácora, al hub y a la alerta; si no, `None`.
- H3: también se lleva la cuenta de las llaves usadas; una llave repetida da `CONFIG_BAD_SIGNATURE`.
- H4: manejador de `RequestValidationError` en la API local con la misma forma (`detail: [{type, loc, msg}]`), pero sin `input` ni `ctx`. El contrato de `/api/auth/*` no cambia.

## Sospechas (no confirmadas con prueba o fuera de alcance; no se tocaron)
| # | Dónde | Qué | Gravedad |
|---|---|---|---|
| S1 | `node/app.py` `/api/demo/unauthorized` | Existe aunque `ARCO_DEMO_MODE` esté apagado. No da permisos de más (exige `operador_tramite` y el custodio niega), pero en producción no debería existir. Ponerle una compuerta rompería la demo y attacks/. | baja |
| S2 | `node/auth.py` tabla `attempts` | Se agrega una fila por cada usuario inexistente y nunca se borra (solo al entrar bien). Crece sin límite. | baja |
| S3 | `node/app.py` consulta del par | `policy_id` y `officer_ref` de un nodo par autenticado entran crudos a la bitácora; un nodo malicioso con llave firmada podría meter una CURP ahí. | baja |
| S4 | `node/client.py` | Si el custodio responde mal (sin `status`, firma inválida, 400), la API local da 500 sin registrar incidente. No filtra detalles: Starlette responde "Internal Server Error". | baja |
| S5 | `common/util.py` `ub64` | Acepta base64 no canónico (ignora caracteres fuera del alfabeto). No afecta al quórum. | baja |
| S6 | API local `/docs`, `/openapi.json` | Sin sesión. Solo en 127.0.0.1 y el hub no los reenvía. | baja |

## Revisado sin hallazgo
- #13: cuenta firmantes distintos y solo de `trust_roots`; firma y verifica `DOMAIN + canon(config)`; rechaza versión menor (`CONFIG_ROLLBACK`) y misma versión distinta (`CONFIG_EQUIVOCATION`); la caché se verifica al arrancar y cada `snapshot()`; un registro vencido o inválido da 503.
- #14: el límite usa `actor["officer_ref"]` de la sesión (el `officer_ref` del cuerpo se ignora); ventana móvil exacta y Retry-After correcto; candado en `consume`; las alertas no llevan CURP ni seudónimo.
- #15: `BEGIN IMMEDIATE` serializa la primera liga; folio cerrado → `FOLIO_MISSING`; aserciones solo con `INSERT` (PK `tx_id`); un error de SQLite da 503.
- #16: los 7 endpoints de `/api/*` piden sesión (prueba que enumera las rutas), con el rol correcto; el bloqueo aplica a usuarios inexistentes; el TOTP no se reusa (`last_step`); las sesiones vencen a los 1800 s y el logout revoca; el token solo se guarda como SHA-256; `ARCO_DEMO_MODE` solo pone la etiqueta; el hub manda Authorization solo a `local_url('sejuve')`.

## Cómo se probó
```
.venv\Scripts\python -m pytest -q tests/test_revision_13_16.py   # con node/app.py y trust.py de main
```
4 fallos antes (H1, H2 ×2, H4); H3 falló antes de tocar `trust.py` ("DID NOT RAISE ConfigError").
```
.venv\Scripts\python -m pytest -q
.venv\Scripts\python -m ruff check --select E9,F63,F7,F82,F401,F811 .
```
166 passed, 1 skipped. Ruff: All checks passed!

## Evidencia ISO / ley
A.8.3 y C15 (folio = un ciudadano, H1); A.8.15 y A.8.16 (bitácora y alertas sin datos personales, H2); A.5.15 (quórum 2-de-3, H3); A.8.5 (login sin repetir credenciales, H4). LPDPPSO-Qro art. 19 (minimización).

## Para el pitch / Q&A
"Un folio queda ligado a la persona y a su cuenta de agua: no sirve para ir probando otras cuentas."

## Pendiente
- Sospechas S1–S6, si da tiempo después del feature freeze. S1 le toca a quien maneje la demo; S3 y S4 a protocolo (Alondra).
- Felipe (PR #62): el 422 ya no trae `input`; si la UI lo mostraba, que use `loc` y `msg`.
