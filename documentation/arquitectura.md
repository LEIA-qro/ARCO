# Arquitectura

ARCO conecta dependencias del estado para que una le pregunte a otra si un requisito se cumple, sin que viaje el dato. Cada dependencia corre su propio nodo encima de su base de datos, los nodos hablan directo entre sí por mTLS, y un registro firmado publica quién es quién y qué preguntas están permitidas. No hay un nodo central en el camino del dato: el registro es solo un directorio y el hub solo sirve la interfaz y retransmite metadatos.

## Componentes

| Componente | Código | Puerto | Qué hace |
|---|---|---|---|
| Nodo de dependencia | `node/` (`python -m node.main <nodo>`) | API entre nodos `:900x` (mTLS) y API local `127.0.0.1:800x` | Pregunta (SEJUVE) o contesta (Registro Civil, CEA, Finanzas). Un mismo código para los cuatro, configurado por `config/nodes.json` |
| Registro de confianza | `registry/` | `127.0.0.1:8000` | Sirve el documento firmado con las llaves públicas de los nodos y las políticas. No tiene API de escritura |
| Hub | `hub/` | `127.0.0.1:8787` | Sirve la web, pasa `/api/officer/*` a la API local de SEJUVE y retransmite por SSE (`/events`) los eventos de los nodos |
| Interfaz | `web/` (Next.js, exportación estática en `web/out/`) | servida por el hub | Página de inicio, acceso, panel por rol, portal ciudadano, auditoría del zip y la presentación |
| Núcleo criptográfico en Rust | `arco_core/` (PyO3) | | Sobre y firmas. Opcional: si no está instalado, todo corre con la versión en Python de `common/` |

| Nodo | Puerto entre nodos | API local |
|---|---|---|
| SEJUVE (solicitante) | 9001 | 8001 |
| Registro Civil | 9002 | 8002 |
| CEA | 9003 | 8003 |
| Secretaría de Finanzas | 9004 | 8004 |

La API entre nodos solo acepta conexiones con un certificado de la CA local (`pki/make_ca.py`, TLS 1.3). La API local escucha únicamente en `127.0.0.1` y es la que usa la pantalla del funcionario, siempre a través del hub. Así el navegador habla con un solo origen, sin certificados de cliente ni CORS.

## Flujo de una verificación

1. **Login.** El funcionario entra en `/acceso` con usuario, contraseña, código TOTP y el CAPTCHA. El hub pasa la petición a la API local de SEJUVE (`node/auth.py`), que devuelve un token de sesión de 30 minutos. La web lo guarda solo en memoria.
2. **Captura.** En `/panel/verificar` el funcionario escribe el folio de la solicitud, la CURP y el número de cuenta de la CEA. La API local revisa la sesión y el rol, el límite de 30 consultas por hora (`node/ratelimit.py`) y que el folio no esté ligado a otro ciudadano ni a otra cuenta (`node/expedientes.py`).
3. **Consulta.** Por cada política firmada que tenga SEJUVE para ese programa, `node/client.py` arma la consulta con solo los campos que pide el predicado (la CURP para el Registro Civil y la cuenta para la CEA), la firma como JWS EdDSA, la cifra para ese custodio con el sobre híbrido y la manda por mTLS (`node/peers.py`).
4. **Respuesta.** El custodio (`node/app.py`) abre el sobre, revisa la firma contra la llave del remitente en el registro, la vigencia, que el `jti` no se haya usado y su propia copia de la política (el custodio es quien decide). Si todo cuadra, evalúa el predicado sobre su base en modo de solo lectura (`node/predicates.py`), firma la respuesta y la cifra de regreso. Si no, contesta un rechazo firmado con su código.
5. **Cierre.** SEJUVE verifica la respuesta (firma, emisor, destinatario, vigencia, propósito y el compromiso del sujeto), la archiva completa con su sal en `expedientes.db` y le regresa a la pantalla solo el sí o el no por custodio. Las dos dependencias escriben la transacción en su bitácora firmada y mandan un evento de metadatos al hub.

Si un custodio no contesta (caído, 5 s sin respuesta o error HTTP), su resultado sale como "no respondió" y el de los demás llega igual. Un "no" o un "no respondió" nunca rechazan la solicitud: el caso pasa a revisión de documentos, como hoy.

## Catálogo de preguntas

ARCO contesta estas preguntas y ninguna otra. Una pregunta nueva es una política nueva, firmada, nunca una consulta libre.

| Predicado | Custodio | Recibe (cifrado) | Contesta | Política |
|---|---|---|---|---|
| `edad_en_rango` (18 a 29) | Registro Civil | `curp` | `edad_en_rango_18_29: true/false` | SEJUVE, programa `SEJUVE-JUVENTUDES-2026` |
| `cuenta_activa_en_municipio` (lista fija de municipios) | CEA | `cuenta_cea` | `cuenta_activa_en_municipio: true/false` | SEJUVE, el mismo programa |
| `adeudo_refrendo_vehicular` | Secretaría de Finanzas | `curp` | nada: no hay política, siempre se niega | ninguna (es el caso del funcionario curioso en la demo) |

Los parámetros (el rango de edad, la lista de municipios) van fijos en la política. Si SEJUVE manda otros, el custodio contesta `PREDICATE_NOT_ALLOWED`. El custodio contesta el mismo `false` si la persona no existe o si no cumple, para que no se pueda averiguar quién está registrado.

## Registro de confianza

`config/global_config.yaml` es la plantilla versionada. Al arrancar, `data/keys.py` genera las llaves de cada nodo y escribe `data/authority/global_config.yaml` con las llaves públicas reales (X25519, ML-KEM-768 y Ed25519 de cada nodo) y las políticas, firmado por la autoridad de la demo. Las firmas cubren el documento completo, no cada política, así que nadie puede cambiar una llave o una política sin el quórum.

- **Quórum:** por cada custodio hay un grupo de tres firmantes (la STI, el oficial de datos de SEJUVE y el oficial de datos del custodio) y se necesitan dos firmas de tres en cada grupo (`registry/trust.py`, `config/trust_roots.json`). En la demo firmaron la STI y el oficial de datos de SEJUVE.
- **Anclas locales:** las llaves de los firmantes viven en cada nodo y nunca se bajan del registro, así que el registro no puede cambiar sus propias llaves autorizantes.
- **Caché:** cada nodo guarda la última versión válida y rechaza versiones más viejas o dos contenidos con la misma versión. Si el registro se cae o publica algo mal firmado, el nodo sigue con su caché hasta que vence (7 días en la demo). Vencida, deja de contestar.
- **Refresco:** el administrador del nodo puede pedir la versión nueva (`POST /api/registry/refresh`).

## Bitácoras y testigo

Cada nodo tiene su bitácora en SQLite (`common/audit.py`). Cada entrada lleva el hash de la anterior y una firma Ed25519 con una llave propia de la bitácora. Las entradas guardan quién preguntó, a quién, para qué, con qué política, el funcionario, un seudónimo del ciudadano, la decisión y el `req_hash` (SHA-256 del sobre tal como se mandó). Nunca guardan la CURP ni el resultado.

El seudónimo es un HMAC-SHA256 con una llave distinta por nodo, así que el mismo ciudadano tiene un seudónimo distinto en cada dependencia. Las consultas, en cambio, sí se pueden unir entre dependencias por su `tx_id`, que es justo lo que usa la conciliación.

Tras cada rechazo, y antes de verificar o exportar, los nodos mandan un punto de control firmado (secuencia y hash de la cabeza) a un testigo. En la demo el testigo es el archivo `data/testigo/checkpoints.jsonl`. En producción lo tendría un órgano fuera de la administración de la STI, como el Órgano Interno de Control o la Contraloría.

`verify.py` revisa tres cosas:
1. La cadena y la firma de cada entrada en cada nodo (`OK` o `BREAK at seq N`).
2. La conciliación entre el solicitante y el custodio por `tx_id`: entradas que solo están de un lado, `req_hash` distinto o decisiones distintas.
3. Que cada bitácora todavía contenga el último punto de control atestiguado.

## Hub y eventos

Los nodos publican eventos de metadatos en `/internal/event` (solo con el secreto compartido de `data/hub/internal.key`) y sin esperar respuesta, así que si el hub se cae la verificación sigue. Un evento lleva el nodo, el tipo, la dependencia del otro lado, el propósito, la decisión, el código y los controles ISO, nunca valores ni CURPs (`HubEvent` en `common/schemas.py`). `/events` pide una sesión de operador, supervisor, oficial de datos o administrador.

El proxy del hub sí pasa el cuerpo entre la pantalla del funcionario y SEJUVE (con la CURP, la cuenta y el resultado), ya que es la pantalla de esa misma dependencia. Es decir, "solo metadatos" vale para los eventos y el tablero, no para el proxy.

## Interfaz

| Ruta | Para quién | Qué tiene |
|---|---|---|
| `/` | público | La página de inicio sobre el mapa de Querétaro |
| `/acceso` | funcionarios | Login real y, en la demo, un selector de rol |
| `/panel/*` | funcionarios, según su rol | Verificar y Mis trámites (operador), Equipo y Alertas (supervisor), Bitácora, Integridad, Evidencia, Incidentes y Políticas (oficial de datos), Nodo (administrador), Red en vivo, Eventos y Ataques |
| `/mis-datos` | ciudadanos | Con CURP y folio, quién consultó sus datos, para qué y qué se respondió, con opción de denunciar una consulta. Hoy corre con datos de ejemplo |
| `/auditoria` | auditor | Carga un `evidencia.zip`, recalcula los SHA-256, el encadenado y el último punto de control |
| `/pitch` | presentación | La presentación de 3 minutos, hecha en la misma web |

En `/mis-datos` la persona ve, por cada consulta, quién preguntó, a qué dependencia, cuándo, para qué trámite, con qué fundamento y si se respondió o se bloqueó. El tema de la pregunta sale de una lista cerrada de etiquetas por predicado (por ejemplo, "si cumples la edad del programa"), con el mismo detalle para una consulta respondida que para una bloqueada, ya que un intento bloqueado también es un tratamiento que la persona tiene derecho a conocer. Un predicado sin etiqueta se muestra como "sobre un dato tuyo", nunca con el texto de la petición. El portal nunca muestra el sí o el no, la CURP, la cuenta, el funcionario ni el seudónimo (`web/src/lib/rastreador/simulado.ts`).

Los permisos por rol salen de una sola tabla (`web/src/lib/permisos/matriz.ts`). La web puede correr contra el hub (`?fuente=hub`, datos reales) o en simulación, sin backend, con un rótulo de demostración. El backend solo tiene cuatro roles (`operador_tramite`, `supervisor_area`, `dpo`, `admin_nodo`). Los demás roles de la web (ciudadano, firmante, auditor, ciberseguridad) existen solo en la simulación.

## Estructura del código

| Carpeta | Archivos principales |
|---|---|
| `common/` | `crypto.py` (sobre), `jws.py` (firmas y compromiso del sujeto), `audit.py` (bitácora), `schemas.py` (contratos congelados), `pseudonym.py`, `headers.py`, `relay.py`, `internal.py`, `native.py` (carga `arco_core`), `config.py`, `keys.py` |
| `node/` | `app.py` (las dos APIs), `main.py` (los dos listeners), `client.py` (lado solicitante), `peers.py` (transporte mTLS), `auth.py`, `captcha.py`, `policy.py`, `predicates.py`, `ratelimit.py`, `alerts.py`, `expedientes.py` |
| `registry/` | `app.py`, `trust.py` (verificación 2 de 3), `sign_config.py`, `demo.py` |
| `hub/` | `app.py` |
| `pki/` | `make_ca.py`, `tls.py` |
| `data/` | `seed.py` (datos sintéticos), `curp.py`, `cuentas.py` (cuentas de prueba), `keys.py` |
| `attacks/` | `run.py`, `auth_matrix.py`, un módulo por ataque y `report.py` |
| `evidence/` | `export.py` (`evidencia.zip`) |
| raíz | `run_all.py` (arranca todo), `verify.py` |

## Producción y despliegue

La demo corre como procesos de Python en una laptop. La versión pública en https://arco-mexico.site corre en un servidor EC2 con Docker y Caddy como único proxy (la configuración del servidor no está en este repo). En producción el diseño prevé una máquina virtual por dependencia en el Centro de Datos del estado, operada por la STI, con una vista de solo lectura sobre la base de cada dependencia, llaves en un HSM, NTP del Centro de Datos y el proveedor de identidad del estado en lugar de las cuentas locales.

Las referencias a `BLUEPRINT` (secciones, filas, C1–C35) y a rutas `archivo:doc/…` en los comentarios del código apuntan al documento de diseño original y a las notas del equipo, que se conservan en la rama [`archivo`](https://github.com/LEIA-qro/ARCO/tree/archivo) (`git show archivo:doc/…`).
