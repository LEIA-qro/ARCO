# ARCO: notas compiladas del equipo

Generado con `python doc/team/combinar.py`. 47 notas.

## Línea de tiempo

| Fecha | Persona | Nota |
|---|---|---|
| 2026-11-27 16:00 | santiago | [Esqueleto funcional, plan de trabajo e issues asignados](team/santiago/2026-11-27-1600-esqueleto-y-plan.md) |
| 2026-11-27 16:48 | alondra | [Registro firmado y caché verificable por nodo](team/alondra/2026-11-27-1648-registro-firmado.md) |
| 2026-11-27 16:50 | santiago | [Compuerta Rust: PyO3 compila e importa en Windows](team/santiago/2026-11-27-1650-compuerta-rust.md) |
| 2026-11-27 16:51 | alondra | [Límite de consultas y alertas deterministas](team/alondra/2026-11-27-1651-rate-limit-alertas.md) |
| 2026-11-27 16:53 | pasaye | [mTLS en los puertos peer + CA local (PKI)](team/pasaye/2026-11-27-1653-mtls-pki.md) |
| 2026-11-27 17:05 | santiago | [Cifrado real del sobre: X25519 + ML-KEM-768 + HKDF + AES-256-GCM](team/santiago/2026-11-27-1705-sobre-hibrido.md) |
| 2026-11-27 17:12 | santiago | [Firmas EdDSA reales en los JWS](team/santiago/2026-11-27-1712-firmas-eddsa.md) |
| 2026-11-27 17:16 | felipe | [Hub: tests, proxy que no truena y SSE sin duplicados ni colas infinitas](team/felipe/2026-11-27-1716-hub-robustez.md) |
| 2026-11-27 17:16 | santiago | [arco_core: núcleo criptográfico en Rust, interoperable con Python](team/santiago/2026-11-27-1716-arco-core-rust.md) |
| 2026-11-27 17:17 | felipe | [Guía de Q&A de política, legal y seudónimos](team/felipe/2026-11-27-1717-qa-politica-legal.md) |
| 2026-11-27 17:19 | felipe | [La alarma de push directo a main ya no da falsos positivos](team/felipe/2026-11-27-1719-ci-alarma-push-directo.md) |
| 2026-11-27 17:20 | pasaye | [Cabeceras de seguridad en hub, APIs locales, peer y registro (C31)](team/pasaye/2026-11-27-1720-cabeceras.md) |
| 2026-11-27 17:25 | santiago | [La web compilada llega a las laptops sin Node](team/santiago/2026-11-27-1725-web-compilada-en-ci.md) |
| 2026-11-27 17:31 | alondra | [Expedientes ligados a un ciudadano y archivo de aserciones](team/alondra/2026-11-27-1731-expedientes-activos.md) |
| 2026-11-27 17:35 | felipe | [Correcciones a la guía de Q&A de política, legal y seudónimos](team/felipe/2026-11-27-1735-qa-correcciones.md) |
| 2026-11-27 17:45 | felipe | [CI: la alarma de push directo pasa a su propio workflow](team/felipe/2026-11-27-1745-ci-alarma-workflow-propio.md) |
| 2026-11-27 17:45 | perea | [Bitácora firmada Ed25519 + verificador con conciliación y testigo externo](team/perea/2026-11-27-1745-audit-verify.md) |
| 2026-11-27 17:45 | santiago | [Versiones fijas iguales al CI + entorno .venv](team/santiago/2026-11-27-1745-versiones-fijas-y-venv.md) |
| 2026-11-27 17:52 | felipe | [Hub: test de atomicidad del SSE](team/felipe/2026-11-27-1752-hub-test-sse-atomicidad.md) |
| 2026-11-27 18:24 | alondra | [Acceso con TOTP, sesiones y permisos por rol](team/alondra/2026-11-27-1824-login-totp.md) |
| 2026-11-27 18:30 | santiago | [Prueba integral con todo mergeado + `run_all.py --reset`](team/santiago/2026-11-27-1830-reset-y-prueba-integral.md) |
| 2026-11-27 18:36 | pasaye | [Scripts de ataque + pentest_report (C28)](team/pasaye/2026-11-27-1836-ataques-pentest.md) |
| 2026-11-27 19:15 | santiago | [Revisión de #60 (ataques) + `pentest_report` dentro de `evidencia.zip`](team/santiago/2026-11-27-1915-revision-ataques-pentest.md) |
| 2026-11-27 19:27 | felipe | [Matriz de permisos y roles de Diego Pasaye integrada al repo y puesta al día contra `main`](team/felipe/2026-11-27-1927-matriz-roles.md) |
| 2026-11-27 19:33 | felipe | [Panel: menos texto en pantalla y acento azul](team/felipe/2026-11-27-1933-panel-limpieza-texto.md) |
| 2026-11-27 19:46 | felipe | [Base del panel y del acceso en la web (concepto Partitura)](team/felipe/2026-11-27-1946-panel-base-partitura.md) |
| 2026-11-27 19:50 | felipe | [Arreglos del panel tras el segundo juicio (rama cs/ui-panel-arreglos)](team/felipe/2026-11-27-1950-panel-arreglos.md) |
| 2026-11-27 20:05 | felipe | [Rediseño del panel, Lote 0: permisos como datos, sesión real, shell por rol](team/felipe/2026-11-27-2005-rediseno-lote0.md) |
| 2026-11-27 20:06 | felipe | [Portal ciudadano /mis-datos/ (Lote D): quién consultó tus datos](team/felipe/2026-11-27-2006-portal-ciudadano.md) |
| 2026-11-27 20:10 | felipe | [Login con mapa de Querétaro, Magic UI para la landing y documentos de diseño](team/felipe/2026-11-27-2010-login-mapa-magic-docs.md) |
| 2026-11-27 20:26 | felipe | [Landing "territorio": la página de inicio ocurre sobre el mapa de Querétaro](team/felipe/2026-11-27-2026-landing-territorio.md) |
| 2026-11-27 20:33 | alondra | [Fallos de login incluidos en la evidencia](team/alondra/2026-11-27-2033-incidentes-login.md) |
| 2026-11-27 20:34 | felipe | [Rediseño del panel, Lote B: gobierno de datos (DPO, firmante, auditor)](team/felipe/2026-11-27-2034-rediseno-lote-b.md) |
| 2026-11-27 20:35 | alondra | [Validación de respuestas antes de archivar aserciones](team/alondra/2026-11-27-2035-validacion-aserciones.md) |
| 2026-11-27 20:36 | felipe | [Rediseño del panel, Lote C: Nodo, Eventos y Ataques (R5, R6) y escenario sin display fijo](team/felipe/2026-11-27-2036-rediseno-lote-c.md) |
| 2026-11-27 20:42 | felipe | [Rediseño del panel, Lote A: Verificar y Mis trámites (operador), Equipo y Alertas (supervisor)](team/felipe/2026-11-27-2042-rediseno-lote-a.md) |
| 2026-11-27 21:05 | felipe | [Mapa del acceso: sin trabones en los zooms y a sangre en todo el panel](team/felipe/2026-11-27-2105-mapa-rendimiento.md) |
| 2026-11-27 21:11 | felipe | [Atrás funciona entre el acceso y las superficies, y el portal ciudadano permite denunciar una consulta](team/felipe/2026-11-27-2111-denuncia-navegacion.md) |
| 2026-11-27 21:13 | felipe | [Mapa del acceso: el worker de la placa cumple la CSP del hub y tiene respaldo](team/felipe/2026-11-27-2113-mapa-csp.md) |
| 2026-11-27 21:30 | felipe | [Buscar (⌘K) ya no rompe el panel](team/felipe/2026-11-27-2130-buscar-paleta.md) |
| 2026-11-27 21:30 | felipe | [Inicio "Territorio" sobre el mismo mapa del acceso (motor compartido)](team/felipe/2026-11-27-2130-landing-territorio-motor-compartido.md) |
| 2026-11-27 21:32 | felipe | [Escenario: la última escena queda quieta y con salida](team/felipe/2026-11-27-2132-escenario-cierre.md) |
| 2026-11-27 21:34 | felipe | ["Ver evento" en los avisos de consulta bloqueada](team/felipe/2026-11-27-2134-aviso-ver-evento.md) |
| 2026-11-27 21:35 | santiago | [Prueba de login inestable en CI](team/santiago/2026-11-27-2135-prueba-totp-inestable.md) |
| 2026-11-27 22:15 | felipe | [Mis datos: el tema de la pregunta se dice igual en permitidas y bloqueadas](team/felipe/2026-11-27-2215-tema-consulta-ciudadano.md) |
| 2026-11-27 22:55 | perea | [Evidencia ISO/LPDPPSO, analítica/pitch y auditoría documental pre-entrega](team/perea/2026-11-27-2255-evidencia-pitch-auditoria-docs.md) |
| 2026-11-28 02:05 | santiago | [Revisión de calidad del protocolo (#13–#16): 4 fallos confirmados y arreglados](team/santiago/2026-11-28-0205-revision-protocolo-13-16.md) |

## alondra

### Registro firmado y caché verificable por nodo

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, cuenta comprobada con `gh api user --jq .login`).
- **Fecha:** 2026-11-27 16:48, Querétaro.
- **Issue / PR:** #13; PR por crear.
- **Archivos:** `registry/`, `config/`, `common/config.py`, `node/app.py`, `node/policy.py`, `run_all.py`, `data/seed.py`, `tests/test_registry.py`.

#### Qué cambió
El JSON de políticas sin firma se sustituye por un documento YAML con nodos,
llaves públicas y políticas. Dos firmantes distintos autorizan el contenido
completo. Cada nodo valida las firmas y la vigencia, conserva una caché persistente
y rechaza retrocesos de versión. El registro arranca con `python run_all.py`.

#### Decisiones
- Anclas de confianza locales: el registro no puede sustituir sus propias llaves autorizantes.
- Quórum por custodio: STI + DPO SEJUVE + DPO custodio; dos firmas de tres por grupo.
- Firma sobre JSON canónico con separación de dominio; YAML con claves duplicadas se rechaza.
- Una actualización inválida genera incidente y conserva la caché válida. Una caché vencida no autoriza consultas, pero puede renovarse.
- `registry.demo` permite crear una autoridad sintética nueva; no sobrescribe anclas existentes.
- Sin cambios a schemas congelados ni funciones stub de criptografía.

#### Cómo se probó
```sh
.venv/bin/python -m pytest -q
.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .
git diff --check
```
24 pruebas pasan en esta rama; Ruff y diff sin errores. Casos: modificación de
llaves o políticas, firma única/repetida, quórum de custodio, caché tras reiniciar,
rollback, vencimiento, recuperación y registro caído. El rechazo de una sola firma
queda en bitácora y se emite al hub. `doc/registry.md` incluye los pasos de demo.

#### Evidencia ISO / ley
Apoya el control de acceso y la trazabilidad previstos en el diseño (A.5.15 y
A.8.15). La evidencia comprobable son los tests de rechazo, la configuración
firmada y los incidentes; no se afirma certificación ni validación jurídica.

#### Para el pitch / Q&A
El directorio publica información firmada; cada nodo decide si puede confiar en
ella. Una firma sola o un cambio al contenido se detectan y se rechazan.

#### Pendiente
- Integrar las llaves reales del sobre/JWS con Santiago (#11/#12); las publicadas aquí son de demo.
- Autorización administrativa de `/api/registry/refresh` mediante roles en #16.
- Validación de transporte TLS corresponde a #20. La verificación actual del flujo usa los stubs existentes.
- La caché local no resiste a un administrador que borre todo el estado local; las garantías de testigo son otra tarea.
- Nota creada al incorporar AGENTS.md recién publicado por el equipo; el desarrollo de esta tarea ya había comenzado.

### Límite de consultas y alertas deterministas

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin).
- **Fecha:** 2026-11-27 16:51, Querétaro.
- **Issue / PR:** #14; depende del registro firmado de #13 (PR #34).
- **Archivos:** `node/ratelimit.py`, `node/alerts.py`, `node/app.py`, `node/client.py`, `tests/test_rate_limit.py`, `tests/conftest.py`, `doc/rate-limit.md`.

#### Qué cambió
La API local permite como máximo 30 verificaciones por funcionario en una ventana
móvil de una hora. La consulta 31 recibe 429 antes de contactar custodios y queda
en bitácora. Se generan alertas por límite excedido, propósito no autorizado y
código de folio que no coincide.

#### Decisiones
- Token bucket con reloj monotónico más tope móvil: un bucket recargable solo permitiría más de 30 consultas espaciadas en una hora.
- Verificación y ataque de demostración comparten cuota; consultar dos custodios cuenta una sola vez.
- Se ignora la identidad enviada por el formulario. Hasta #16 se usa una identidad demo fija del servidor, sin simular autenticación real.
- Los rechazos locales llevan `scope: local` y `direction: local`; no deben conciliarse como transferencias remotas en #17.
- La ventana queda en memoria de una instancia; reinicia al reiniciar el nodo. Varias réplicas necesitan estado compartido.

#### Cómo se probó
```sh
.venv/bin/python -m pytest -q
.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .
git diff --check
```
34 pruebas pasan; Ruff sin errores. Se probaron separación de funcionarios,
concurrencia, recuperación de cuota, límite menor en política, intentos de cambiar
la identidad, alertas y ausencia de datos personales en la evidencia de rechazo.

Además se inició `python run_all.py` con un cliente HTTP de comprobación: registro,
hub y cuatro nodos; dos verificaciones exitosas por el proxy del hub; consulta de
Finanzas rechazada; consulta 31 bloqueada y registrada. El lanzador y sus procesos
se detuvieron al terminar. La verificación del flujo usa los stubs de crypto/JWS
actuales; no demuestra todavía el núcleo seguro completo.

#### Evidencia ISO / ley
Apoya los controles previstos A.5.15, A.8.15 y A.8.16. La evidencia son el rechazo
en bitácora, el `tx_id` y el evento `incident` del hub. No se afirma certificación.

#### Para el pitch / Q&A
Cambiar la identidad en el formulario no evita la cuota. Un intento excedido se
detiene antes de consultar a otra dependencia y deja evidencia del bloqueo.

#### Pendiente
- #16: resolver la identidad desde una sesión autenticada y agregar roles/MFA. El estado actual es de un funcionario demo.
- #15: implementar el vínculo folio–ciudadano. Aquí se prueba la alerta ante ese código, sin afirmar que ya exista el vínculo.
- Integrar con #17 los rechazos locales que no tienen contraparte remota.
- Nota creada al sincronizar las reglas nuevas del equipo; el desarrollo había comenzado antes de que se publicara AGENTS.md.

### Expedientes ligados a un ciudadano y archivo de aserciones

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, cuenta verificada).
- **Fecha:** 2026-11-27 17:31, Querétaro.
- **Issue / PR:** #15; implementación autorizada, PR pendiente de revisión de Alondra.
- **Archivos previstos:** `node/expedientes.py`, `node/app.py`, `node/client.py`, pruebas de expedientes.

#### Qué cambió
SQLite conserva folio, estado, propósito y seudónimo. La API normal y la de demo
bloquean otro ciudadano o un folio cerrado antes del envío y reutilizan la alerta local.
Las aserciones verificadas y sus sales se archivan por folio/transacción/custodio,
sin devolverlas a la pantalla ni sobrescribir evidencias. Error de archivo: HTTP 503.

#### Decisiones
- `git pull --ff-only` sobre main limpio; base `26984f5`. Revisados AGENTS, WORKPLAN, CONTRIBUTING, blueprint, CI y plantilla.
- Rama exclusiva `protocol/expedientes-activos`; tres commits por comportamiento.
- SQLite separado de la bitácora, transacciones atómicas y HMAC existente; sin otra copia de la CURP.
- El primer uso válido registra un expediente OPEN en la demo. No equivale a comprobar un trámite real ni sustituye #16.
- Conservar el cifrado, JWS y mTLS ya integrados; no modificar schemas ni funciones criptográficas.
- Verificar también el folio en el ataque demo: ese endpoint no debe eludir el vínculo.
- Archivar antes de registrar éxito; conservar también las respuestas con predicado falso. Sin endpoints nuevos de lectura de evidencia.

#### Cómo se probó
`.venv/bin/python -m pytest -q tests/test_expedientes.py`: 5 pasan (persistencia,
concurrencia y rechazos). `.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .`:
sin errores. Solo se instaló kyber-py 1.2.0, ya requerido por main. La suite base
tuvo 3 errores de sockets del sandbox. Repetida con permiso de puertos locales:
`.venv/bin/python -m pytest -q`: 109 pasan, 1 omitida (núcleo Rust no instalado).
Integración: `.venv/bin/python -m pytest -q tests/test_expedientes.py tests/test_flow.py tests/test_rate_limit.py`:
27 pasan; rechazo antes del envío, alerta, reinicio, firma/compromiso de cada evidencia,
historial y ausencia de tokens/sales en HTTP/logs/eventos. Un fallo real de SQLite devuelve 503.
Suite final con permiso de puertos locales: `.venv/bin/python -m pytest -q`: 116 pasan, 1 omitida.
Ruff y `git diff --check`: sin errores. Prueba real: `.venv/bin/python ../check-issue15.py`,
cliente local sobre `run_all.main()` sin descarga web y con datos/PKI temporales aislados:
hub, registro y cuatro nodos mTLS; reintentos, bloqueo antes de custodios, firmas y compromiso,
persistencia tras reinicio y folio cerrado verificados. Servicios detenidos al finalizar.

#### Evidencia ISO / ley
Controles previstos A.5.15 y A.8.15: rechazo local y alerta. Sin afirmaciones jurídicas.

#### Para el pitch / Q&A
Un folio abierto queda ligado a un solo ciudadano y la
evidencia firmada se conserva en el expediente, fuera de la respuesta a la pantalla.

#### Pendiente
- Implementación y pruebas completas; pendiente la revisión de Alondra antes del PR y su CI.
- Revisar los cambios con Alondra antes de crear PR; no hacer push, PR ni merge en esta etapa.
- #16 mantiene pendiente autenticación y roles; esta tarea no añade interfaces de consulta ni cierre de expedientes.

### Acceso con TOTP, sesiones y permisos por rol

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, cuenta verificada en esta sesión).
- **Fecha:** 2026-11-27 18:24, Querétaro.
- **Issue / PR:** #16; implementación autorizada tras explicación, PR pendiente de revisión.
- **Archivos previstos:** `node/auth.py`, API local, proxy del hub, pruebas y dependencias.

#### Qué cambió
Cuentas locales Argon2/TOTP, bloqueo persistente de 300 s tras cinco fallos y OTP
no reutilizables. La API exige sesión y rol; el hub reenvía Authorization.

#### Decisiones
- `git pull --ff-only`, base `79b2682`; revisados AGENTS, WORKPLAN, blueprint, CONTRIBUTING y CI.
- Hash Argon2 y TOTP pyotp; cuentas provisionadas localmente, sin usuario ni contraseña predeterminados.
- Persistir bloqueo y contador TOTP en SQLite. Sesiones de 30 minutos en memoria, revocables, token almacenado solo como hash.
- `officer_ref` y rol vienen del servidor. Modo demo etiqueta una sesión ya autenticada; no permite elevar permisos.
- Mantener schemas wire y funciones criptográficas. Commits pequeños; publicar PR solo tras revisión.

#### Cómo se probó
`.venv/bin/python -m pytest -q tests/test_auth.py`: 4 iniciales pasan (MFA, OTP,
bloqueo tras reiniciar, vencimiento y logout). Integración con expedientes/flujo,
registro/cabeceras/proxy: 80 pruebas pasan. Ruff sin errores; falta la suite final.
Final: `.venv/bin/python -m pytest -q`: 147 pasan, 1 omitida (Rust opcional), aviso de deprecación de TestClient de las versiones fijadas. Ruff y `git diff --check` sin errores.
`.venv/bin/python ../check-issue16.py`: login real por hub, consulta mTLS, identidad de sesión, roles, bloqueo, etiqueta demo y logout verificados con datos/PKI temporales; servicios detenidos.

#### Evidencia ISO / ley
Controles previstos A.8.5, A.5.3 y A.5.15: autenticación y separación de funciones.

#### Para el pitch / Q&A
Las consultas se atribuyen a la sesión; cambiar el formulario no cambia de funcionario.

#### Pendiente
- Implementación probada; pendiente revisión de Alondra antes de publicar el PR y ejecutar su CI.
- Contrato para Felipe: `POST /api/officer/auth/login` con `{username,password,totp}` devuelve `access_token`.
- Enviar `Authorization: Bearer …` en cada llamada; guardar solo en memoria. `GET /api/officer/auth/session` devuelve identidad/rol/propósitos y `demo_label`; `POST /api/officer/auth/logout` revoca.
- Preparar cuentas antes del escenario: `.venv/bin/python -m node.auth operador operador_tramite --purpose SEJUVE-JUVENTUDES-2026`. URI de enrolamiento en archivo privado `*.key`; nunca en notas/Git. `ARCO_DEMO_MODE=1` etiqueta las sesiones MFA; no omite el login.
- Una instancia local: las sesiones se cierran al reiniciar. Producción: IdP estatal, MFA y gestión de secretos.

### Fallos de login incluidos en la evidencia

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, identidad verificada previamente).
- **Fecha:** 2026-11-27 20:33, Querétaro.
- **Issue / PR:** fix de #16; sin PR por indicación de Alondra.
- **Archivos:** `node/app.py`, `tests/test_login_incidents.py`.

#### Qué cambió
Los rechazos de autenticación ahora se clasifican como incidentes para que
el exportador existente los incluya en `incidentes.json`.

#### Decisiones
- `git pull --ff-only origin main` antes de implementar; base `85f367f`.
- Rama `fix/login-incidents` en un worktree limpio; conservar el borrador previo de reset aparte.
- Solo cambiar la clasificación de nuevos fallos; accesos exitosos siguen como `auth`.
- Sin cambios a contratos, exportador, schemas, frontend ni controles de bloqueo/MFA.

#### Cómo se probó
`../hackaton-cripto-2026/.venv/bin/python -m pytest -q tests/test_login_incidents.py`
Antes del fix: 2 fallos; ambos casos registraban `auth`, no `incident`.

`../hackaton-cripto-2026/.venv/bin/python -m pytest -q`
Después: 168 passed, 1 skipped (núcleo Rust opcional no instalado).
Los dos casos nuevos cubren usuario conocido/desconocido, seis rechazos, recuperación
tras 300 s, ZIP con seis incidentes, verificación de bitácora OK y ausencia de credenciales.
Se ajustó la comprobación de privacidad para leer bytes: el ZIP contiene llaves públicas binarias.

`../hackaton-cripto-2026/.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .`
All checks passed. `git diff --check`: sin errores.

Verificación conjunta en copia temporal (sin merge): `python -m pytest -q -p no:cacheprovider`
con los archivos de ambos fixes: 192 passed, 1 skipped; Ruff también limpio.

#### Evidencia ISO / ley
A.8.5 y A.8.15: los fallos de autenticación quedan en bitácora firmada y evidencia.

#### Para el pitch / Q&A
La evidencia incluye los intentos fallidos y bloqueos de autenticación sin credenciales.

#### Pendiente
Alondra autorizó push, PR y squash merge si todo el CI pasa y no hay conflictos.
Antes del PR: `git pull --no-rebase --no-edit origin main` integró `d1c72b5` (#67)
sin conflictos; añade sesión web real y bearer, sin cambiar el contrato de login.
Se repitieron pytest (168 passed, 1 skipped), Ruff y `git diff --check`: correctos.
Comprobar otra vez main y CI antes del merge. Los registros históricos no se reescriben;
el fix clasifica los nuevos eventos. No se modificó el exportador de Perea.

### Validación de respuestas antes de archivar aserciones

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, identidad verificada previamente).
- **Fecha:** 2026-11-27 20:35, Querétaro.
- **Issue / PR:** fix de protocolo relacionado con #15; sin PR por indicación de Alondra.
- **Archivos previstos:** `node/client.py`, `tests/test_assertion_validation.py`.

#### Qué cambió
El solicitante comprueba vigencia, propósito, sobre y correspondencia de la respuesta
antes de archivar. Los rechazos generan un error controlado y un incidente sin datos sensibles.

#### Decisiones
- `git pull --ff-only origin main` antes del segundo fix; base `85f367f`.
- Rama independiente `fix/assertion-validation`, sin incluir el fix de login ni el borrador de reset.
- BLUEPRINT §2.Q2/Q4/Q6: aserciones válidas hasta 600 s; tolerancia de reloj de 30 s.
- Mantener los contratos congelados y funciones criptográficas; validar del lado solicitante.
- Rechazos con HTTP 502 genérico y bitácora/evento de incidente usando códigos existentes.
- Comprobar además emisor/destinatario del sobre, correlación, compromiso de sujeto y tipos estrictos.
- Los rechazos válidos conservan el contrato `Deny` sin añadir `exp`; se comprueban `iat` y `tx_id`.

#### Cómo se probó
`../hackaton-cripto-2026/.venv/bin/python -m pytest -q tests/test_assertion_validation.py -k invalid_signed --tb=short`
Antes del fix: 13 failed, 5 deselected. Siete respuestas inválidas se aceptaban con 200
(expiración, reloj futuro, TTL y finalidad); las otras seis producían 500 sin incidente.

`../hackaton-cripto-2026/.venv/bin/python -m pytest -q tests/test_assertion_validation.py tests/test_flow.py tests/test_expedientes.py --tb=short`
Tras el fix: 35 passed; después se añadieron casos de sobre ilegible y contrato de rechazo.

`../hackaton-cripto-2026/.venv/bin/python -m pytest -q`
190 passed, 1 skipped (Rust opcional no instalado). Las 24 regresiones nuevas cubren
vigencia/TTL, tolerancia de reloj, finalidad, correlación, firma, sobre, compromiso de sujeto,
rechazos sin `exp`, no archivar ni emitir allow al rechazar y ausencia de datos sensibles.

`../hackaton-cripto-2026/.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .`
All checks passed. `git diff --check`: sin errores.

Verificación conjunta en copia temporal de `git archive HEAD`, añadiendo los tres archivos
del fix de login: `python -m pytest -q -p no:cacheprovider` → 192 passed, 1 skipped.
`ruff check --select E9,F63,F7,F82,F401,F811 .` → All checks passed. No se hizo merge.

#### Evidencia ISO / ley
A.8.15 y A.8.24: verificar vigencia y finalidad antes de usar o archivar la prueba firmada.

#### Para el pitch / Q&A
Una firma válida también debe corresponder a la solicitud, propósito y periodo de uso.

#### Pendiente
Alondra autorizó push, PR y squash merge si todo el CI pasa y no hay conflictos.
Antes del PR: `git pull --no-rebase --no-edit origin main` incorporó #67 y después
`ad5029c` (#68, fix de login ya mergeado), sin conflictos ni reescritura de historial.
Se repitieron pytest (192 passed, 1 skipped), Ruff y `git diff --check`: correctos.
Comprobar otra vez main y CI antes del merge; verificación conjunta completada.
Las pruebas usan nodos en proceso y datos temporales: no se intervino la demo.
Una respuesta inválida puede dar discrepancia bilateral frente al allow del custodio;
el incidente conserva esa evidencia, sin alterar el verificador de Perea.


## felipe

### Hub: tests, proxy que no truena y SSE sin duplicados ni colas infinitas

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 17:16
- **Issue / PR:** sin issue / sin PR todavía (rama `hub/robustez-y-tests`, sin push)
- **Archivos:** `hub/app.py`, `tests/test_hub.py`

#### Qué cambió
- Nuevo `tests/test_hub.py` (28 tests): eventos, SSE, proxy y la página de "web no compilada".
- Si SEJUVE está caído el proxy contesta **502** y si tarda **504**, con un JSON fijo:
  `{"error": "upstream_unavailable" | "upstream_timeout", "detail": "UPSTREAM_...", "message": "<texto en español>"}`.
  Antes era un 500 sin cuerpo. No incluye URLs ni trazas.
- El caso feliz no cambia: mismas rutas, mismo cuerpo, mismo status y content-type.

#### Bugs corregidos
1. **Evento duplicado en el SSE.** La cola se registraba antes de leer el historial; un evento que llegaba en medio salía dos veces. Ahora se suscribe y se copia el historial sin `await` en medio.
2. **Suscriptor que no se limpiaba.** Si el cliente se iba antes de que arrancara el cuerpo, su cola se quedaba en `_subscribers` para siempre. Ahora se registra dentro del generador, que siempre la quita al cerrar.
3. **Cola sin límite por cliente.** Un cliente SSE colgado acumulaba eventos sin tope. Ahora la cola es de 500; si se llena se descarta el más viejo (el historial los conserva para la reconexión).
4. **El proxy tiraba el query string.** `GET /api/officer/x?a=1` llegaba a SEJUVE sin `?a=1`.
5. **El proxy se salía de `/api/`.** `/api/officer/../../docs` llegaba a `/docs` de la API local (httpx resuelve los `..`). Ahora un segmento `.` o `..` da 404 y el resto de la ruta se vuelve a codificar (`%3F` ya no se convierte en query).
6. **El proxy tiraba `Retry-After` y `X-ARCO-Tx-Id`.** El nodo los manda en el 429/403 y la UI los necesita. Se reenvían solo esas dos cabeceras.

#### Decisiones
- El error lleva `detail` además de `error` porque el cliente de la UI ya lee `detail` como código en los demás errores.
- Cola llena: se descarta lo más viejo en vez de cortar al cliente. Cortarlo lo haría reconectar y repetir todo el historial.
- `mount_web(app, web_out)` y `_upstream_client()` existen para poder probar sin depender de si `web/out` está en disco ni de la red. `hub.app:app` se usa igual.
- No se tocó `common/`, `node/` ni `web/`. El TODO de cabeceras de Diego Pasaye sigue igual.

#### Cómo se probó
```
python -m pytest -q
python -m ruff check --select E9,F63,F7,F82,F401,F811 .
```
- `104 passed in 2.26s` (76 de antes + 28 nuevos). Ruff: `All checks passed!`
- Los tests nuevos corridos contra el `hub/app.py` de `main`: 6 fallan y 13 dan error, así que sí detectan los cambios.
- Hub real en el puerto 18787 con `curl`: evento 200, SSE reproduce el historial, `/` da 503 con la página, `--path-as-is /api/officer/../../docs` da 404, y el proxy contra un SEJUVE que ya estaba corriendo regresa su 422 tal cual.
- 502 y 504 con sockets reales (puerto cerrado y socket que no contesta): regresan el JSON de arriba.

#### Evidencia ISO / ley
A.8.26 (requisitos de seguridad de aplicaciones) y A.8.28 (codificación segura): el proxy no expone rutas fuera de `/api/` ni detalles internos en errores. Evidencia: `tests/test_hub.py`.

#### Para el pitch / Q&A
Si un nodo se cae, la pantalla del funcionario recibe un mensaje claro y el resto del tablero sigue vivo; el hub nunca regresa trazas ni direcciones internas.

#### Pendiente
- **`/internal/event` no tiene autenticación.** Cualquier proceso local puede publicar eventos falsos en el tablero. Hoy solo lo protege que `run_all.py` levanta el hub en `127.0.0.1`. Un navegador no puede (sin `application/json` FastAPI da 422, y con él hay preflight sin CORS). Falta decidir: token compartido o revisar IP de origen. Toca `common/events.py`. Decide Felipe con Diego Pasaye.
- **`HubEvent` no limita el largo de sus textos** (`reason`, `node`, `iso`…). El historial guarda 500 eventos de cualquier tamaño. El esquema está congelado; avisar a su dueño.
- **BLUEPRINT dice `"ts": "…"` (texto) y el esquema usa `int`.** Solo documentación.
- **`/api/officer/audit` pasa por el proxy sin sesión ni rol** (el BLUEPRINT dice que la bitácora es del DPO). Depende del login TOTP (#16).
- **Cabeceras de seguridad (C31, #21):** de Diego Pasaye, no se tocó. Las respuestas 502/504 del proxy tampoco llevan `Cache-Control: no-store`; entra con su middleware.
- La UI (`web/src/lib/arco/client.ts`, sin commitear) tiene comentarios que dicen que el proxy no reenvía `Retry-After`; ya lo reenvía.

### Guía de Q&A de política, legal y seudónimos

- **Persona:** Felipe Pacheco Zamorano (con Claude Code)
- **Fecha:** 2026-11-27 17:17
- **Issue / PR:** sin issue / sin PR (commit local en `doc/qa-politica-legal`, sin push)
- **Archivos:** `doc/qa/politica-legal-seudonimos.md`

#### Qué cambió
Solo documentación. Hay una guía de estudio para las preguntas del jurado que le tocan a Felipe (BLUEPRINT §5, "Q&A owners"): 18 preguntas con respuesta hablada, referencia al repo y límite honesto. Al final trae las frases a evitar, 13 discrepancias entre el BLUEPRINT y el código, y 13 preguntas que el repo no contesta. No se tocó código.

#### Decisiones
- Todo sale del repo (`main` en `b614d1d`) y cada afirmación lleva archivo y sección o línea. No se citó ninguna ley de memoria ni se buscó en internet.
- Las diferencias entre el BLUEPRINT y el código no se resolvieron: quedan listadas con las dos referencias para que el equipo decida.
- Lo que no tiene respuesta en el repo va en "Sin respuesta en el repo" en lugar de improvisarse.

#### Cómo se probó
```
git ls-files | grep -v '^web/'
grep -rn "FOLIO_MISSING\|requires_folio\|FOLIO_SUBJECT\|expedientes" --include="*.py" .
grep -n "ssl\|https\|verify" node/peers.py node/main.py
```
Se leyeron completos `BLUEPRINT.md`, `WORKPLAN.md`, `config/`, `registry/`, `node/`, `common/` (jws, pseudonym, audit, schemas), `hub/app.py`, `doc/mentoria_2026-11-27_150057.md`, `red-team-perea-verdict.md` y las notas de Alondra, Santiago y Pasaye. Los grep confirman que no existen `verify.py`, `evidence/` ni `attacks/`, que `requires_folio` no se usa en `node/policy.py` y que el transporte ya usa mTLS. No se corrió `pytest`: no cambió código.

#### Evidencia ISO / ley
No aplica (no cambia el sistema). La guía resume A.5.31 y A.5.34 y los artículos de la LPDPPSO Qro tal como están en BLUEPRINT §4.

#### Para el pitch / Q&A
"Nadie pregunta nada por default: cada pregunta permitida es un renglón de una política firmada, y la dependencia que tiene el dato la vuelve a revisar antes de contestar."

#### Pendiente
- Alondra: la firma del custodio no es obligatoria con el 2-de-3 actual (D1), y #15 y #16 siguen abiertos (D3, D4). Hay que ajustar la respuesta de BLUEPRINT §1 fila 18 o el quórum.
- Alondra / Perea: el seudónimo de la consulta a CEA sale del número de cuenta y no de la CURP (D5); afecta al rastreador y a la lista de notificación.
- Perea: la frase del pitch sobre detectar el borrado depende de #17 (D7).
- Santiago / Felipe: actualizar la tabla "Qué es real y qué es stub" de `WORKPLAN.md` (D9).
- Con mentores de la STI o jurídico: órgano garante vigente, plazo de conservación, convenio y reglas de operación (H2, H3, H4).
- Releer la guía si entran #15, #16, #17 o #26 antes del pitch: varias discrepancias dejarían de serlo.

### La alarma de push directo a main ya no da falsos positivos

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 17:19
- **Issue / PR:** sin issue / pendiente (rama `fix/ci-alarma-push-directo`, sin push)
- **Archivos:** `.github/workflows/ci.yml` (solo el job `direct-push-alarm`)

#### Qué cambió
El job "Direct push to main alarm" preguntaba una sola vez a `commits/{sha}/pulls` y fallaba si venía vacío. Ahora hace hasta 6 intentos (10 s entre cada uno, ~50 s máximo) y en cada intento usa dos señales: `commits/{sha}/pulls` y la lista de PRs cerrados buscando uno mergeado cuyo `merge_commit_sha` sea el commit. Solo da la alarma si ninguna lo encuentra en todos los intentos.

#### Causa raíz (confirmada con los logs)
Carrera de indexado: GitHub tarda unos segundos en asociar el commit de merge con su PR. Tiempo entre `mergedAt` del PR y la llamada del job:

| PR | commit | segundos tras el merge | resultado |
|---|---|---|---|
| #5 | 090daf2 | 6.6 | falló |
| #27 | e3d9f5b | 7.5 | falló |
| #37 | 7447a17 | 6.8 | falló |
| #39 | b614d1d | 6.4 | falló |
| #38 | b4b4665 | 8.4 | pasó |

Hoy el mismo endpoint devuelve el PR correcto para los cuatro que fallaron, así que fueron 4 falsas alarmas, no solo 2. No se pudo reproducir la carrera en vivo (habría que mergear algo).

#### Decisiones
- Reintentos + segunda señal en vez de solo esperar: `merge_commit_sha` sale del registro del PR, no del índice commit→PR que es el que llega tarde.
- No se usa el "(#N)" del mensaje del commit: se falsifica escribiéndolo a mano.
- No se usa la API de búsqueda: también es un índice que llega tarde.
- Un error de la API cuenta como "no encontrado" y se reintenta; si persiste, el job falla (prefiere alarma de más que de menos).
- `repository`, `sha` y `actor` pasan por `env` en vez de interpolarse en el script.

#### Cómo se probó
```
ruby -ryaml -e 'd=YAML.load_file(".github/workflows/ci.yml"); puts d["jobs"].keys.inspect'
### extraer el run del job a alarm.sh, luego:
bash -n alarm.sh
REPO=LEIA-qro/hackaton-cripto-2026 ACTOR=prueba-local SHA=<sha> bash -e alarm.sh
```
- YAML parsea, 5 jobs intactos. `actionlint` y `shellcheck` no están instalados; no se corrieron.
- b614d1d, 7447a17, b4b4665: "OK: commit belongs to a PR", exit 0 al primer intento.
- c06693f (commit inicial, sin PR): 6 intentos, 59.6 s, "::error::... pushed to main without a PR", exit 1.
- Segunda señal sola: 1 para b614d1d y 7447a17, 0 para c06693f.
- Repo inexistente (404 en ambas llamadas): no aborta a medias, termina en alarma.

#### Evidencia ISO / ley
No aplica.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- El job real solo corre en GitHub tras un merge a main: falta ver el primer merge después de este cambio (el propio PR de este arreglo sirve de prueba).
- Los 4 runs rojos viejos se quedan rojos; no se relanzaron.
- `concurrency: cancel-in-progress` puede cancelar la alarma si llega otro push a main en menos de ~50 s (ya pasaba; ahora la ventana es más larga solo cuando no hay PR). Decidir si el job sale del grupo de concurrencia.
- La segunda señal mira los 50 PRs cerrados más recientes; de sobra para un merge de hace segundos.

### Correcciones a la guía de Q&A de política, legal y seudónimos

- **Persona:** Felipe Pacheco Zamorano (con Claude Code)
- **Fecha:** 2026-11-27 17:35
- **Issue / PR:** sin issue / sin PR (commit local en `doc/qa-correcciones`, sin push)
- **Archivos:** `doc/qa/politica-legal-seudonimos.md`

#### Qué cambió
Solo documentación. Dos revisiones contra el código encontraron respuestas habladas ("Di…") que eran falsas en `main`. Se corrigieron y ahora el "Di" describe solo lo que corre hoy (`main` en `26984f5`); lo que es diseño va en futuro. La guía abre con una sección nueva, "Lo que NO debes decir", con seis trampas y su frase segura.

#### Decisiones
- Cada corrección se comprobó en el código antes de escribirla. Todas las de los revisores se confirmaron; ninguna se descartó.
- Tres respuestas eran falsas: la CEA no firmó la política de la demo (pregunta 5), las bitácoras sí se unen por `tx_id` sin llave (13) y nada detecta hoy un borrado porque no existe el verificador de #17 (17).
- Precisiones en las preguntas 2, 3, 4, 6, 8, 9, 11, 15, 16 y 18, en D1, D3, D5, D6, D7 y D9, y en H6, H8 y H10.
- Tres discrepancias nuevas: D14 (el custodio no limita consultas), D15 (el BLUEPRINT dice que no se pueden cruzar bitácoras) y D16 (las dos consultas de un trámite no se ligan en la bitácora de SEJUVE).
- Referencias de línea actualizadas a `main` de hoy: `hub/app.py:76-99`, `common/jws.py:66-74`, `86-88` y `31-53`, `common/crypto.py:22`.
- Se ajustó también la tabla de frases: "cualquier alteración se detecta" y "apoya Acceso y Rectificación" se dicen como diseño mientras no entren #17 y #26.
- No se tocó código ni `BLUEPRINT.md`. La guía creció de unas 4,300 a unas 5,500 palabras; ya no se lee en 10 minutos, por eso la sección inicial.

#### Cómo se probó
```
grep -rn "FOLIO_SUBJECT_MISMATCH" . -I --exclude-dir=.git
grep -rn "rate_limiter\|folio" node/*.py
ls verify.py evidence attacks
git diff --stat b614d1d origin/main
```
`FOLIO_SUBJECT_MISMATCH` solo aparece en `common/schemas.py`, `node/alerts.py`, `doc/rate-limit.md` y un test que lo simula. El limitador solo se usa en `node/app.py:219` (API local). El folio no se escribe en ninguna bitácora. No existen `verify.py`, `evidence/` ni `attacks/`. Se leyeron completos `node/app.py`, `node/client.py`, `node/peers.py`, `common/audit.py`, `common/jws.py`, `hub/app.py`, `registry/trust.py`, `registry/sign_config.py` y `config/trust_roots.json`. No se corrió `pytest`: no cambió código.

#### Evidencia ISO / ley
No aplica (no cambia el sistema).

#### Para el pitch / Q&A
"El seudónimo no sirve para cruzar personas entre dependencias; las consultas sí se concilian una a una por su identificador, a propósito."

#### Pendiente
- Perea: #17 (verificador y conciliación). Hasta que entre, la frase del pitch sobre detectar el borrado va en futuro.
- Alondra: el custodio no limita consultas (D14) y la bitácora no guarda el folio (D16); decidir si se arregla o se ajusta el BLUEPRINT.
- Alondra: `/api/verify` no atrapa el error de un custodio caído y se pierde la respuesta del otro (pregunta 6).
- Quien edite el BLUEPRINT: fila 3 ("joins are impossible", D15) y fila 18 (la CEA "co-firma", D1).
- Pasaye / Alondra: `WORKPLAN.md:68` y `doc/registry.md:62-63, 76` siguen diciendo que no hay mTLS ni firmas reales (D9).
- Felipe: recortar la guía si se quiere volver a los 10 minutos de lectura.

### CI: la alarma de push directo pasa a su propio workflow

- **Persona:** Felipe Pacheco Zamorano (agente: Claude Code)
- **Fecha:** 2026-11-27 17:45
- **Issue / PR:** sin issue; sigue al PR #42

#### Qué cambió
- El job `direct-push-alarm` salió de `.github/workflows/ci.yml` y ahora vive en `.github/workflows/direct-push-alarm.yml`, sin `concurrency`.
- La condición es más estricta: el commit debe ser el `merge_commit_sha` de un PR ya mergeado a `main`. Antes bastaba con que el commit "perteneciera" a cualquier PR.

#### Por qué
Dos validadores revisaron el PR #42 y encontraron:
- `ci.yml` usa `cancel-in-progress`. Con los reintentos, una alarma real tarda ~1 min; si en ese minuto llegaba otro merge, el run se cancelaba y la alarma nunca salía. En `main`, 6 de 26 intervalos entre pushes fueron de 60 s o menos.
- `commits/{sha}/pulls` también devuelve PRs abiertos o cabezas de rama: empujar directo a `main` la cabeza de un PR sin mergear pasaba como "OK". Esto ya existía antes del #42.

#### Cómo lo probé
Script del job extraído del YAML y corrido en local con `bash -e` contra la API real:
```
26984f5 (merge de #44)            → OK: merge commit of a merged PR (commits/pulls, attempt 1)
31be549 (cabeza de rama del #42)  → ::error:: (antes pasaba como OK)
```
YAML de los dos workflows parsea; `ci.yml` conserva guard, lint-test, rust-core, team-notes y web-build.

#### Pendiente
- El job real solo corre tras un merge a `main`: el merge de este PR es la primera prueba.
- Solo se revisa la punta del push (`github.sha`); commits intermedios de un push múltiple no se revisan uno por uno. Un push directo de varios commits sí suena, porque su punta no es un merge de PR.
- Un fallo persistente de la API termina en alarma (falla segura); el mensaje pide relanzar el job antes de culpar a nadie.

### Hub: test de atomicidad del SSE

- **Persona:** Felipe Pacheco Zamorano (agente: Claude Code)
- **Fecha:** 2026-11-27 17:52
- **Issue / PR:** sin issue; sigue al PR #41

#### Qué cambió
Dos tests nuevos en `tests/test_hub.py`. No cambia `hub/app.py`.
- `test_sse_event_racing_the_subscription_arrives_exactly_once`: un evento publicado mientras un cliente se conecta llega una sola vez (ni perdido ni duplicado).
- `test_proxy_forwards_the_callers_content_type_as_is`: el proxy reenvía el `content-type` del cliente aunque no sea JSON.

#### Por qué
Un validador hizo pruebas de mutación sobre el PR #41: 40 mutaciones, casi todas detectadas, pero dos sobrevivían. Meter un `await` entre suscribir la cola y copiar el historial (evento duplicado o perdido) no rompía ningún test, y era justo el bug que el PR decía corregir. Fijar el `content-type` en JSON tampoco.

#### Cómo lo probé
```
pytest -q tests/test_hub.py            → 30 passed
mutación "await entre add y list"      → el test nuevo falla
mutación "list, await, add"            → el test nuevo falla
pytest -q                              → toda la suite en verde
```

#### Pendiente
- Ningún test del SSE pasa por ASGI real (`Request.is_disconnected`); se llama al handler directo.
- El test de desconexión no tiene timeout: si esa salida se rompe, el CI se cuelga en vez de fallar.
- El timeout real del cliente hacia SEJUVE (`_upstream_client`) no tiene cobertura.

### Matriz de permisos y roles de Diego Pasaye integrada al repo y puesta al día contra `main`

- **Persona:** Felipe Pacheco Zamorano (@FelipeJackFox)
- **Fecha:** 2026-11-27 19:27
- **Issue / PR:** sin issue propio; revisa lo que dejaron #15, #16 (PR #58), #17, #18, #20, #22 (PR #60) y #26 / PR #61 abiertos
- **Archivos:** `doc/qa/matriz-permisos-roles.md`

#### Qué cambió
La matriz de Diego Pasaye (estaba fuera del repo) ahora vive en `doc/qa/`, junto a la guía de Q&A de política. Se conservó todo su contenido y autoría. Se agregó: equivalencias de nombres de rol, estado en `main` de cada acción y de cada brecha B1–B7 con `archivo:línea`, decisiones de UI y preguntas abiertas.

#### Decisiones
- Ubicación `doc/qa/`: en `main` ya existe `doc/qa/politica-legal-seudonimos.md` y el propio documento lo sugería.
- Manda la matriz; las diferencias se anotan como desfase del backend.
- Supervisor: solo su equipo. Cambio mínimo propuesto: columna `area` en `users` y filtro en `/api/audit`. Mientras no exista, la UI dice que muestra la bitácora completa del nodo.
- "El custodio co-firma": falso en la demo. Firman `sti` y `dpo_sejuve` (`config/global_config.yaml:83-89`, `registry/sign_config.py:39`). La UI y el pitch dicen "quórum 2 de 3; en la demo firman la STI y el DPO de SEJUVE".
- Se leyó el código con `git show origin/main:<ruta>`, sin merge ni cambio de rama. No se tocó `web/` ni código.

#### Cómo se probó
```
git fetch origin                       # origin/main en e4cd09c
git show origin/main:node/auth.py      # y node/app.py, hub/app.py, registry/*, config/*, attacks/*, common/audit.py, verify.py, evidence/export.py
git show origin/main:tests/test_auth.py | grep -n role   # matriz de roles probada: 75-80
gh issue view N --json state,title     # N = 12 13 15 16 17 18 20 21 22 26 28
gh pr list --state open                # PR #61 pentest_report dentro de evidencia.zip
```
Resultado: B1 y B3 cerradas; B2, B5 y B6 parciales; B4 y B7 abiertas. #26 sigue abierto. "#28" del original era el criterio C28 (el #28 es un PR del hub).

#### Evidencia ISO / ley
A.5.3 (segregación), A.5.15 (control de acceso), A.8.5 (autenticación), A.8.15 (bitácora). El SoA de `evidence/export.py:32-38` todavía marca A.5.3 como "Planificado"; con #16 ya podría ser "Parcial".

#### Para el pitch / Q&A
"Cada consulta queda atribuida a una sesión con contraseña y TOTP; operador, DPO y admin tienen permisos separados. La política se firma 2 de 3; en la demo firmaron la STI y SEJUVE."

#### Pendiente
- Supervisor por área (`node/auth.py`, `node/app.py`): Alondra.
- Firma del custodio en la config de demo y regla en `registry/trust.py:137-139`: Alondra, avisando a Santiago.
- Ajustar `doc/pitch-analytics.md:65` ("co-firma la política"): dueño del pitch.
- Preguntas abiertas de la §11 (quién lanza el ataque, DPO de RC, cuentas DPO/firmante, feed del hub): Pasaye, Alondra, Felipe.

### Panel: menos texto en pantalla y acento azul

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 19:33
- **Issue / PR:** sin issue / sin PR (commit local en `cs/ui2-panel`)
- **Archivos:** `web/src/components/panel/**`, `web/src/app/globals.css`

#### Qué cambió
- Cada vista perdió su bloque de cabecera (antetítulo, título grande, párrafo). El título queda solo en el encabezado del panel, como `h1`.
- Barra lateral sin la línea "No ve…", sin el bloque de rol duplicado y sin el identificador `sejuve:op:demo`. Banda de modo demo en una línea, sin instrucciones de URL. Los puntos Nodo/Hub solo aparecen si algo falla.
- Verificar: sin ayudas obvias; "Lo que va a salir" pasa a la columna derecha mientras no hay resultado. Formulario y botón caben sin bajar a 1366×768 y 1920×1080. Los pasos Sellada/Enviada/Firmada solo se ven mientras la consulta está en curso.
- "póliza" → "política" en el panel (las etiquetas de `lib/arco/labels.ts` no se tocaron).
- Afirmaciones corregidas: comprobante en simulación dice "simulada: sin firma real"; `chain_verification.json` lleva `sha256` y `signature: null` en vez de un falso `ed25519:`; Nodo y `policy_snapshot.yaml` muestran al DPO de RC como pendiente; el ataque dice "Consulta rechazada" en vez de "0 registros leídos".
- Acento: `--signal` #5B95C5, `--signal-ink` #266FB6 (claro) y #5B95C5 (oscuro).

#### Decisiones
- Se dejó la ayuda "Viene en el recibo de agua." (evita capturar otro número) y "Reintentar (usa otra consulta)" (gasta cuota).
- Se dejaron datos: tablas, fundamento legal de cada política, lista de archivos del paquete y lo que prueba cada uno.
- `--chart-4` sigue en ámbar en `globals.css`: ningún componente lo usa.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
64 pruebas pasan, build estático sin errores. Palabras visibles por vista medidas con Brave sin ventana (`--dump-dom`) antes y después; capturas a 1366×768 y 1920×1080 fuera del repo.

#### Evidencia ISO / ley
No aplica (texto de interfaz).

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- `lib/arco/labels.ts` todavía dice "póliza" en los motivos de rechazo (POLICY_NO_PURPOSE, etc.): le toca a quien es dueño de esa capa.

### Base del panel y del acceso en la web (concepto Partitura)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 19:46
- **Issue / PR:** #25, #24 / (este PR)
- **Archivos:** `web/src/app/acceso/`, `web/src/app/panel/`, `web/src/components/acceso/`, `web/src/components/panel/`, `web/src/lib/arco/`, `web/src/components/ui/`, `doc/design/`

#### Qué cambió
La web deja de ser una página vacía. Ahora tiene la pantalla de acceso (`/acceso/`) y el panel por rol (`/panel/…`, 17 rutas): verificar, mis trámites, equipo, alertas, bitácora, integridad, incidentes, evidencia, políticas, nodo, escenario de demo y red en vivo. La raíz lleva al acceso. Todo corre hoy con datos simulados en el navegador.

#### Decisiones
- Se construyeron tres paneles distintos y se eligió este como base tras dos rondas de juicio: es el único con guarda de roles y rutas compartidas entre varios roles, que es lo que pide la matriz de permisos.
- Acento azul (`--signal: #5B95C5`); el ámbar salió de la paleta.
- Pasada de limpieza de texto: un solo título por vista, sin notas de desarrollo en pantalla.
- En simulación el comprobante dice "simulada: sin firma real"; no se presenta nada como firma verificada.
- `lib/arco/labels.ts`: se agregaron `LOGIN_FAILED` y `ROLE_FORBIDDEN` (los emite el backend desde el PR 58) y "póliza" pasó a "política".
- Conflicto de `ci.yml` al traer `main`: se tomó el de `main`.

#### Cómo se probó
```
cd web && npm ci && npx tsc --noEmit && npm test && npm run build
pytest -q
```
Resultado: tipos sin errores, 64 pruebas web, build estático correcto, 155 pruebas Python (1 omitida). Capturas sin ventana de acceso y verificar a 1366×768. Desplegado en la instancia de pruebas con el backend de `main`; las rutas responden 200.

#### Evidencia ISO / ley
No aplica todavía: el panel no está conectado al backend.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- El cliente web no manda el token de sesión: contra el hub real todo responde 401. Falta conectar el acceso a `/api/auth/*` y que el panel lea esa sesión.
- La matriz pide 8 roles de persona; el panel modela 4.
- El ataque de demo está al alcance de cualquier rol; la matriz lo reserva a ciberseguridad.
- Nadie probó las animaciones ni el escenario completo en un navegador real, ni con proyector.
- El ejemplo "predial" está en revisión (el impuesto es municipal).

### Arreglos del panel tras el segundo juicio (rama cs/ui-panel-arreglos)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 19:50
- **Issue / PR:** sin PR (commits locales sobre `cs/ui-panel-base`, PR 62)
- **Archivos:** `web/src/components/panel/**` (nodo, bitácora, alertas/incidentes, políticas, verificar, escenario, kpi, partitura, guarda, roles, panel-state, scenes, api, curp), `web/src/app/globals.css` (un token)

#### Qué cambió
- Nodo: solo cifras de `config/global_config.yaml` v1 y `config/nodes.json` (v1, vence, 2 de 3 STI · DPO SEJUVE, puertos, Ed25519) y el conteo de incidentes técnicos. Se quitó "vence en N días" por par y "Alcanzable: sí". El par apagado por escena dice "(escena simulada)".
- Bitácora: sin columna Controles ni código crudo (motivo con `reasonLabel`), hash y seudónimo visibles a 1366, contador "N de M". Sin `layout` en las filas: era la fila fantasma.
- Alertas e incidentes: sin Código ni Controles; la ficha ya no dice "No se leyó ningún dato personal"; el toast ya no lleva ISO.
- Cuota: arranca en 0, "Restablecer" la deja en 0, el ataque del escenario ya no la gasta; con el hub dice "Consultas en esta sesión".
- Textos: `chain_verification.json` = "Resultado de recorrer la cadena"; KPI "Documentos o datos fuente recibidos por SEJUVE: 0" + "Sí/no firmados recibidos: N"; fuera "Evidencias ISO" (contaba etiquetas) y "0 datos" de la partitura.
- Guarda: "Estás como <rol>. No ves …". El escenario en reposo cuenta desde que se abre (KPIs en 0 con carriles vacíos).
- Verificar: tras consultar, el campo CURP muestra la enmascarada y "· consultada"; máscara `XX····01` (sin iniciales ni fecha). Resultado en tarjetas con ícono de estado en círculo de color; botón principal con el acento en oscuro.
- Políticas: tarjeta por política con quórum por custodio (STI ✓, DPO SEJUVE ✓, DPO del custodio · falta). Escenario paso 2: "Recibiría: la CURP, cifrada" antes del ataque.
- Token `--signal-foreground: #161B38` para texto sobre el acento (5.3:1 con #5B95C5; el marino daba 4.2). Mismo valor en claro y oscuro.

#### Decisiones
- Operador ve "Red en vivo": la matriz (`doc/qa/matriz-permisos-roles.md`, O6 y A6 con ✓ para R2, "feed en vivo") lo permite; se corrigió el `noVe` del operador ("ni la red" contradecía al menú).
- `noVe` pasa a segunda persona porque solo lo usa la guarda.
- La CURP consultada va como placeholder (no valor): se puede escribir otra sin pulsar "Nuevo trámite".
- Clicker del escenario (→, espacio, AvPág): ya existía en esta base; no se trasplantó nada.
- No se tocó el ejemplo "predial" ni `components/acceso/` (allí `pantalla.tsx:151` sigue con marino sobre acento).

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -m http.server 3377 --bind 127.0.0.1   # en web/out
node scratchpad/foto-cdp.mjs <url> <png> 1366 768 <ms>
```
tsc limpio, 70 pruebas (nuevas: `lib/curp.test.ts`, `lib/panel-state.test.ts`), build estático OK. Capturas en el scratchpad (`arreglos-B/`): nodo, bitácora (4 tiempos distintos, sin fila fantasma), incidentes, alertas, políticas, verificar, guarda, red, escenario en reposo y paso 2, evidencia; 1366 y 1920, claro y oscuro.

#### Evidencia ISO / ley
A.5.3 (guarda por rol), A.8.11 (máscara de CURP), A.8.15 (bitácora con hash). BLUEPRINT §2.Q5: el sí/no también es dato personal; ya no se afirma "0 datos personales".

#### Para el pitch / Q&A
"SEJUVE no recibe documentos ni el dato fuente: recibe un sí/no firmado por requisito, y eso también lo tratamos como dato personal."

#### Pendiente
- El nodo no expone estado de pares ni cuota de la hora (falta `GET /api/node/status`); hoy no se muestra.
- No se probó contra el hub real ni interacción (Atender, ⌘K, Ver comprobante), ni ancho móvil.
- `components/acceso/pantalla.tsx:151`: cambiar `text-brand` por `text-signal-foreground` (lo dueño del login).

### Rediseño del panel, Lote 0: permisos como datos, sesión real, shell por rol

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:05
- **Issue / PR:** — / — (rama `cs/ui-rediseno`, sin PR)
- **Archivos:** `web/src/lib/permisos/*`, `web/src/lib/sesion/*`, `web/src/lib/arco/config-firmada.ts`, `web/src/lib/arco/client.ts`, `web/src/components/panel/shell/*`, `web/src/components/panel/{alertas,equipo,incidentes,politicas}/*`, `web/src/components/acceso/{servicio,formulario,selector-rol,revision,textos,roles,eleccion-demo,estado-hub}.ts(x)`, `web/vitest.config.mts`

#### Qué cambió
- La matriz de `doc/qa/matriz-permisos-roles.md` vive como datos (`lib/permisos`): 8 roles, rol × recurso con su nota, acciones con su estado en el backend y los rótulos de desfase. `VISTAS` trae las 16 rutas, también las que construyen los lotes A–D.
- Menú, título, guarda y paleta salen de esas tablas. Ningún menú pasa de 6 entradas; el grupo Demo solo aparece con sesión demo.
- Sesión real: login contra `node/auth.py` por el hub (contraseña + TOTP en una petición), bearer solo en memoria, `Authorization` en cada llamada, 401 `AUTH_REQUIRED` → `/acceso?motivo=expirada`.
- `IdentidadChip` en el encabezado ("DPO · Registro Civil", insignia Demo) reemplaza la franja demo, el pie de usuario y la campana.
- `oversight-views.tsx` partido en 5 archivos para que A y B no compartan.

#### Decisiones
- No se tocó `acceso/pantalla.tsx` ni `acceso/partitura/` (otra rama los reemplaza). Por eso `acceso/roles.ts` queda como puente sobre `lib/permisos` y `createSimAcceso` elige fuente (hub o simulación); el código nuevo usa `crearAcceso()`. D13, D14 y el borrado de `acceso/partitura/*` quedan para esa rama.
- Barra lateral con mecánicas de riel: ⌘B y botón, se recuerda en localStorage, colapsada con tooltip, punto de pendientes y barra del activo; cajón en móvil que se cierra al navegar; flechas ↑ ↓ Inicio Fin. Sin ancho ajustable, sin abrir al pasar el mouse y sin grupos plegables: con 2–6 entradas no aportan.
- `veAlertas(rol)` (menú con O5) reemplaza el "atender_alertas" de D12, que no es un id de acción de la matriz.
- `?demo=0` crea la misma sesión con origen "backend" y sin token, solo para revisión. `?rol=` se ignora con `fuente=hub`.
- Simulación: usuarios `sejuve_op01`, `sejuve_sup01`, `sejuve_dpo`, `rc_admin`.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 154 tests (incluye `derivar.test.ts`: las 4 reglas de §2.3; `sesion.test.ts`; `config-firmada.test.ts`; `client-auth.test.ts`), build estático en verde.

Login real: `python run_all.py --reset` en un checkout de `origin/main` con este `web/out`, cuentas `sejuve_dpo` (dpo) y `sejuve_op01` (operador) provisionadas con `python -m node.auth`. En el navegador: el DPO entra a `/panel/bitacora` y la bitácora real carga (200, entrada LOGIN_OK); con `volver=/panel/integridad` aterriza ahí; al recargar se pierde el token y vuelve a `/acceso?motivo=expirada`. Procesos y checkout borrados al terminar.

Capturas de los 8 roles, la guarda, el riel expandido y colapsado y el cajón a 390 en el scratchpad de la sesión (`rediseno/lote0/`).

#### Evidencia ISO / ley
A.5.3 (segregación de funciones) y A.5.15 (control de acceso): `derivar.test.ts` falla si una vista muestra a un rol un recurso que la matriz no le da.

#### Para el pitch / Q&A
"Cada pantalla del panel sale de la matriz de permisos; un test impide que un rol vea algo que la matriz no le da."

#### Pendiente
- Lotes A–D: las vistas siguen como estaban (bitácora fija a SEJUVE, textos de D16–D64). `/panel/eventos`, `/panel/ataques`, `/auditoria` y `/mis-datos` todavía no existen: el menú de Admin y Ciberseguridad enlaza a 404 hasta que C, B y D los creen.
- La rama del acceso nuevo debe llamar `crearAcceso()` y `destino()` de `lib/permisos/derivar` y borrar el puente `acceso/roles.ts`.

### Portal ciudadano /mis-datos/ (Lote D): quién consultó tus datos

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:06
- **Issue / PR:** #26 (endpoint pendiente) / sin PR (rama local `cs/ui-ciudadano`)
- **Archivos:** `web/src/app/mis-datos/{layout,page}.tsx`, `web/src/components/mis-datos/*`, `web/src/lib/rastreador/*`

#### Qué cambió
Nueva superficie `/mis-datos/`, fuera del panel: la persona escribe su CURP y el folio de su solicitud y ve
qué dependencia preguntó, a quién, cuándo, para qué trámite, con qué fundamento y qué se respondió
("respondió sí o no" o "se bloqueó"). Detalle en pantalla propia con tres acciones ARCO (no reconozco,
corregir un dato, pedir aclaración). Datos simulados con rótulo de demostración: el endpoint (#26) no existe.

#### Decisiones
- Pasos en estado de React, sin rutas ni historial. La CURP completa se descarta al llegar la respuesta; solo queda `XX····A1`.
- Se borra todo con Salir, con `pagehide` (bfcache) y tras 10 min sin uso. Nada en localStorage/sessionStorage/URL.
- CURP desconocida y folio equivocado dan el mismo mensaje (no revela si la CURP existe).
- `simulado.ts` guarda registros con forma de bitácora (`tx_id`, `officer_ref`, `subject_pseudonym`) y `proyectar()` los reduce; la prueba verifica que nada de eso sale.
- Contactos de las unidades de transparencia en `contactos.ts` con `contacto: null` → "Dato de contacto pendiente". No se inventó ninguno.
- No dependo del Lote 0: el rótulo es `RotuloDemo` propio (no `<Desfase>`), `maskCurp` viene de `components/panel/lib/curp.ts` (solo lectura) y el fundamento se escribió en palabras a partir de `legal_basis` de `config/global_config.yaml`.
- `lib/rastreador` usa imports relativos: vitest no tiene alias `@/` y no quise agregar config compartida.
- Tuteo, como el acceso. Sin barra lateral, ⌘K, tablas, filtros ni gráficas.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -m http.server 3313 --bind 127.0.0.1   # dentro de web/out
```
Resultado: tsc limpio, 83 pruebas (13 nuevas en `lib/rastreador/simulado.test.ts`), build con `/mis-datos`.
40 capturas CDP (10 estados × 390×844 y 1366×768 × claro/oscuro): sin scroll horizontal, sin jerga en pantalla, sin errores de consola.
Estados de revisión: `/mis-datos/?ver=consultas|bloqueo|vacio|detalle|incorrecta|error|cargando|salida|expiro` (no llevan CURP).

#### Evidencia ISO / ley
LPDPPSO Qro: derecho de acceso del titular a saber quién trató sus datos y con qué fundamento (arts. 16, 63, 64 citados en la póliza). Minimización: no se muestra el valor sí/no (A19).

#### Para el pitch / Q&A
"Cualquier persona puede ver quién preguntó por sus datos, para qué y con qué ley, sin que ARCO guarde su CURP. Y ve que la respuesta fue un sí o un no, nunca su acta."

#### Pendiente
- Endpoint real `POST /api/rastreador` (#26) con seudónimo por nodo; cambiar `cliente.ts`.
- CAPTCHA autoalojado (C32) antes de consultar en producción.
- Teléfonos/correos reales de cada unidad de transparencia.
- Al fusionar con el Lote 0: cambiar `RotuloDemo` por `<Desfase id="rastreador-simulado">` y `maskCurp` por `lib/curp.ts`.
- Al volver de un detalle, el foco va al título y no a la fila abierta.

### Login con mapa de Querétaro, Magic UI para la landing y documentos de diseño

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:10
- **Issue / PR:** #25, #24 / (este PR)
- **Archivos:** `web/src/components/acceso/mapa/`, `web/src/components/acceso/pantalla.tsx`, `web/src/components/magic/`, `web/components.json`, `web/STACK.md`, `doc/qa/matriz-permisos-roles.md`, `doc/design/mapa/`, `doc/design/veredicto/`

#### Qué cambió
El display del acceso ahora es un mapa del estado de Querétaro (INEGI, límites simplificados) con cámara: abre en el estado, entra a la capital y sigue cada consulta entre las sedes reales de las dependencias; el intento hacia Finanzas se bloquea. Entran nueve componentes de Magic UI (copiados al repo, sin dependencia) para la landing. Entra la matriz de permisos y roles de Diego Pasaye como documentación, puesta al día contra `main`.

#### Decisiones
- Una sola placa con el estado completo y zoom, en vez de nodos sacados del mapa.
- Siglas en Poppins (OFL, archivo local), la tipografía de los sitios del gobierno estatal. Sin logos ni escudo.
- Magic UI vive en `components/magic/`, separado de shadcn; el panel no lo usa.
- Conflictos al traer el login: `ci.yml` y `lib/arco/labels*` de `main`; `pantalla.tsx` del login nuevo.

#### Cómo se probó
```
cd web && npm ci && npx tsc --noEmit && npm test && npm run build
```
Tipos sin errores, 74 pruebas, build correcto. El mapa se revisó con capturas congeladas (`/acceso/?t=<segundos>`, `/acceso/?muestra=nodos`); la animación continua no se ha visto en un navegador real.

#### Evidencia ISO / ley
No aplica.

#### Para el pitch / Q&A
Las sedes del mapa son las reales; el crédito a INEGI va al pie del display.

#### Pendiente
- Ver el movimiento de cámara en vivo y decidir si el mapa gira al acercarse.
- De cerca no hay nada que identifique a Querétaro (solo retícula y límites).
- Coordenadas de varias sedes son aproximadas por calle o colonia.

### Landing "territorio": la página de inicio ocurre sobre el mapa de Querétaro

- **Persona:** Felipe Pacheco Zamorano (con agentes: líder + constructor de secciones + crítico)
- **Fecha:** 2026-11-27 20:26
- **Issue / PR:** sin issue / sin PR (rama local `cs/landing-4`, propuesta 4 de 5)
- **Reemplazada por:** `2026-11-27-2130-landing-territorio-motor-compartido.md`. Felipe eligió esta propuesta con una condición: un solo mapa, el del login. El escenario propio, su cámara y su placa (y las oficinas de la CEA en Amealco y Cadereyta) se quitaron; esta nota queda como historia de la propuesta.
- **Archivos:** `web/src/app/page.tsx`, `web/src/app/pitch/page.tsx`, `web/src/components/inicio/` (`inicio.tsx`, `momentos.tsx`, `cabecera.tsx`, `pie.tsx`, `territorio/{escenario.tsx,camara.ts,camara.test.ts,placa.tsx,nombres.ts,municipios.ts}`)

#### Qué cambió
`/` ya no redirige al acceso: es una landing con un solo mapa de Querétaro fijo detrás de la página. Arriba, el estado entero respira y las consultas cruzan el estado en arco (capital → oficinas regionales de la CEA en Amealco y Cadereyta). Al bajar, la cámara entra a la capital y cada sección ancla un momento: la pregunta (SEJUVE → Registro Civil), el sí firmado (vuelve verde; luego CEA), el bloqueo (Finanzas levanta su cerca) y el cierre con los tres arcos. `/pitch/` es solo un marcador.

#### Decisiones
- Se reutilizan la técnica y las marcas del login (`acceso/mapa/escena.ts`, `marcas.tsx`, `rotulos.ts`, `etiquetas.tsx`, `sedes.ts`, `queretaro.ts`) importándolas, sin modificarlas.
- La cámara la mueve el scroll (punto continuo 0–4 entre los centros de las secciones, suavizado); los momentos se disparan al cruzar un umbral y corren en tiempo real (no se "raspan" con el scroll).
- ARCO como imagen: cada arco que termina queda como puente fino con plomadas al suelo; el exitoso en verde `--ok`, el bloqueado rojo punteado hasta la cerca. Sin acueducto literal ni escudos.
- De cerca se reconoce Querétaro: los 18 municipios (INEGI) con nombre, colocados por muestreo de lo visible (punto en polígono), límite punteado, Querétaro y Corregidora teñidos, mancha urbana INEGI tenue con máscara radial. Sin vialidades: no hay dato local confiable.
- Celular: el mapa vive en la mitad de arriba, el texto en la de abajo; sedes de presencia (DIF, AMEQ, USEBEQ) fuera en celular y desde el bloqueo.
- Sin dependencias nuevas.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -m http.server 3324 --bind 127.0.0.1   # en web/out
zsh <scratchpad>/landing/l4/fotos.sh 1920 1080 oscuro   # capturas CDP por sección
```
tsc sin errores; 78 pruebas (incluye `camara.test.ts`); build estático OK. Capturas a 1920/1366/390 en claro y oscuro, revisadas en dos rondas con el crítico; tras la segunda se corrigieron los rótulos en celular (pegados a su poste), el arco bloqueado más alto que el de Registro Civil y la respuesta que vuelve por el mismo arco. `?p=<0..4>` fija la cámara con los momentos resueltos; `?t=<s>` congela el reloj.

#### Evidencia ISO / ley
No aplica (página de presentación). El texto cita `SEJUVE-JUVENTUDES-2026 · LPDPPSO Qro, art. 64 fr. II` tal como está en el BLUEPRINT.

#### Para el pitch / Q&A
"Todo pasa en Querétaro: la consulta viaja en arco entre dependencias y regresa un sí firmado; lo que no tiene finalidad se queda en la cerca de Finanzas."

#### Pendiente
- Ver el scroll y las animaciones en un navegador real (el headless corre lento el reloj).
- Registro Civil y Finanzas están casi alineados desde SEJUVE: el arco bloqueado va 45 % más alto para separarlos.
- `/mis-datos/` lo construye otro equipo; aquí solo se enlaza.

### Rediseño del panel, Lote B: gobierno de datos (DPO, firmante, auditor)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:34
- **Issue / PR:** — / — (rama `cs/ui-lote-b`, sin PR)
- **Archivos:** `web/src/components/panel/{bitacora,integridad,evidencia,incidentes,politicas}/*`, `web/src/components/panel/bitacora/nodo-vista.tsx` (nuevo), `web/src/app/auditoria/{layout,page}.tsx`, `web/src/components/auditoria/auditoria-view.tsx`, `web/src/lib/auditoria/{unzip,cadena}.ts` + tests

#### Qué cambió
- Bitácora, Integridad y Evidencia son del nodo de la sesión (`sesion.dependencia`), ya no de SEJUVE fijo. Ciberseguridad (alcance red) elige nodo con pestañas; con hub siempre SEJUVE.
- Fuera el panel de controles ISO de Bitácora y Evidencia, la cinta y la barra cronometrada de Integridad (quedan solo en el escenario, `compact`), la lista previa de archivos y los archivos inventados del zip (`access_review.csv`, `soa_extract.html`). `policy_snapshot.yaml` se serializa de `CONFIG_FIRMADA`.
- Incidentes: tres variantes por el veredicto de la ruta (DPO su nodo con ficha, "Cerrar con nota" y "Ver en la bitácora"; Admin solo técnicos con su rótulo; Ciberseguridad los 4 nodos). Se borró la prop `technical`.
- Políticas: todo de `CONFIG_FIRMADA`/`QUORUM`. DPO ve las de su dependencia (Finanzas: "no tiene políticas firmadas"); el firmante ve todas con su firma resaltada, "Firmar" deshabilitado, rótulo `firma-offline` y comando copiable.
- `/auditoria` nueva, sin el shell: cargar el zip, SHA-256 del zip y de cada archivo, comparación con el SHA-256 dado, encadenado de cada bitácora y último punto de control. Lee el zip de la web y el de `evidence/export.py` (deflate).

#### Decisiones
- `useIntegrity(node, { ritmo })` y `useEvidence({ node, ritmo })`: sin argumentos se portan igual que antes (lo usa el escenario); la vista de trabajo pasa `ritmo: false` y corre directo. Los controladores ganan `node`, `checkedAt` y `chain` (solo se agregan campos).
- Conciliación para nodos distintos de SEJUVE con `conciliar(node)` en `integrity.tsx`: `reconcile()` de `ledger.ts` está congelado y solo mira SEJUVE.
- `chainChecks` solo registra revisiones de SEJUVE: la partitura marca rupturas de SEJUVE y no sabe de qué nodo es cada revisión.
- "Restaurar la base de demo" solo aparece tras una ruptura en la simulación y vuelve a revisar.
- La firma cubre la configuración completa, así que "Firmar" va una vez arriba, no por política. "2 de 3" va por política (el quórum es por par).
- En el auditor, si la cadena encadena pero el punto de control ya no está en la bitácora (se borró la última entrada), el veredicto es "Ruptura en seq N" con N = la entrada que falta, igual que el testigo del panel.
- `IsoControlList` sigue en `evidence.tsx` (marcada `@deprecated`) porque el escenario todavía la importa; se borra cuando el Lote C quite D33.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 187 tests (14 nuevos en `lib/auditoria`: ida y vuelta con `makeZip`, deflate como el de export.py, zip truncado, cadena íntegra, borrado en medio, hash reescrito, truncado detectado por el punto de control, formato de export.py). Build estático en verde.

Servido `web/out` en :3332 y capturado con CDP (Brave sin ventana) a 1366×768, 1920×1080 y `/auditoria` a 390×844, claro y oscuro. Ida y vuelta real en el navegador: `/panel/evidencia` genera el zip → `/auditoria` lo carga → "Íntegra: seq 1–34"; tras `/panel/integridad?estado=alterada` → "Ruptura en seq 31" (falta la 30). `/auditoria?rol=dpo` muestra "Esta vista es de Auditor".

No se corrió `pytest -q` (no hay entorno de Python en esta máquina); el lote no toca Python.

#### Evidencia ISO / ley
A.8.15 (registro) y A.5.33 (protección de registros): el auditor comprueba el encadenado y el punto de control de un paquete sin red y sin ver el contenido de las filas. LPDPPSO-Qro art. 33: incidentes por nodo con cierre anotado.

#### Para el pitch / Q&A
"El auditor carga el zip en su navegador, sin red: ve el SHA-256, si la cadena está íntegra y en qué seq se rompió. No ve ningún dato de las filas, solo seq y hashes."

#### Pendiente
- Fuera del lote (shell congelado): el contador del menú de Incidentes del DPO cuenta las alertas de todos los nodos, mientras la vista solo muestra las de su dependencia (`pendientesDe` en `panel-shell.tsx`).
- `TxScore` (Lote C) se corta a la derecha dentro de la ficha de la bitácora (hoja de `sm:max-w-xl`).
- Lote C: al quitar `IsoControlList` de `demo-stage.tsx`, borrarla de `evidence.tsx`.
- Con hub no se probó en esta rama (bitácora real, `proxy-sejuve`, `testigo-api`): necesita login real.

### Rediseño del panel, Lote C: Nodo, Eventos y Ataques (R5, R6) y escenario sin display fijo

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:36
- **Issue / PR:** — / — (rama `cs/ui-lote-c`, sin PR)
- **Archivos:** `web/src/components/panel/{demo/demo-stage,red/*,partitura/partitura,roles/admin-views,lib/scenes}.ts(x)`, `web/src/components/panel/{eventos,ataques}/*`, `web/src/app/panel/{eventos,ataques}/page.tsx`; borrado `web/src/components/acceso/partitura/partitura.tsx`

#### Qué cambió
- Escenario (`/panel/demo`): fuera "Cada dependencia es un carril", la lista de dependencias con palomitas y la revisión previa que no revisaba nada. El paso 0 solo dice "Simulación" o "Hub: conectado / sin conexión" (y si hay sesión de operador). Fuera el letrero repetido, los controles ISO del paso 4 y las frases del cierre (queda logo + "Verificar sin copiar."). El paso 2 lo hace Ciberseguridad ("prueba guionizada", etiqueta Intento); con hub lleva el desfase `ataque-rol`.
- Partitura y Red en vivo: sin "500 actas", "padrón…", "pregunta/custodio", "0 registros salieron" ni "0 datos". El Directorio dice `v1 · 2 firmas` sacado de `CONFIG_FIRMADA`. Los incidentes ya no pintan el código crudo. Lista y ficha: solicitante y pregunta salen del evento y de la política firmada, sin "SEJUVE →" fijo, sin fila de Controles ISO ni "El observador no ve…".
- "Firmada" solo con hub: en la simulación no hay firma real, así que dice "Respondida" y "sí/no recibidos".
- Nodo (`/panel/nodo`): versión, fechas y firmas de `CONFIG_FIRMADA`, "este nodo" = dependencia de la sesión, sin columna de llave, y botón **Refrescar configuración** (`POST /api/officer/registry/refresh` con hub; v1 en la simulación).
- Nuevas: `/panel/eventos` (lista + ficha, filtros Todo / Sin respuesta / Bloqueadas / Incidentes, `?tx=`, "Sin respuesta de CEA (n)") y `/panel/ataques` (4 ataques con esperado, observado y enlace a la entrada de bitácora; los de CLI en una línea).

#### Decisiones
- La etiqueta del actor en el paso 2 es "Ciberseguridad · simula un cliente alterado de SEJUVE": con el texto pelado de la espec, el chip no decía el rol.
- Subtítulo del paso 0: "Cuatro dependencias, sin internet." ("corriendo en nuestras laptops" no es cierto con la simulación).
- Se quitó "Recibiría: la CURP, cifrada" del paso 2: en la simulación nada se cifra.
- `ataquesSimulados` (ráfaga y firma inválida) devuelve lo que registró. Ataques lee lo observado de la bitácora simulada, no de lo que se mandó. El borrado usa `useIntegrity` (contrato de B) para detectar la ruptura.
- La partitura del acceso se borró; `acceso/partitura/simulacion.ts` se queda porque `acceso/mapa/guion.ts` usa `FASE`.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
npx serve out -l 3333   # y foto-cdp.mjs a 1366×768 y 1920×1080
grep -rn "500 actas\|registros salieron\|observador no ve" src   # sin resultados
```
tsc limpio, 173 tests, build estático en verde (21 rutas, con `/panel/eventos` y `/panel/ataques`). Capturas de los 6 pasos, Nodo con refresco, Eventos, Ataques con los 4 lanzados y Red, en claro y oscuro (scratchpad `rediseno/loteC/`). En Ataques los 4 dan lo esperado: rechazo sin política, 7 detenidas por límite, incidente en Registro Civil, ruptura de cadena.

#### Evidencia ISO / ley
A.8.15 (registro) y A.5.24–A.5.26 (incidentes): Ataques muestra cada rechazo y la entrada de bitácora que lo registró.

#### Para el pitch / Q&A
"Ciberseguridad lanza el ataque y la misma pantalla le dice qué esperaba, qué pasó y en qué renglón de la bitácora quedó."

#### Pendiente
- Con hub real no se probó el refresco ni el ataque (necesita `run_all.py` y cuentas `admin_nodo` / operador).
- D14 sigue: `pantalla.tsx` pinta `T.sr` (frase de concepto). Hay que quitar esa línea y la clave `sr` de `acceso/textos.ts`; no se tocó porque `pantalla.tsx` está fuera de este lote.
- Fuera del lote: `VerifyResult` (Lote A) dice "Firmado HH:MM" también en la simulación. La bitácora (Lote B) debe leer `?q=` y, para Registro Civil, `&nodo=registro_civil`, que es lo que manda Ataques.

### Rediseño del panel, Lote A: Verificar y Mis trámites (operador), Equipo y Alertas (supervisor)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:42
- **Issue / PR:** — / — (rama `cs/ui-lote-a`, sin PR)
- **Archivos:** `web/src/components/panel/verificar/{verify-view,verify-page,use-verify,proposito}.ts(x)`, `verificar/{proposito,fallo-custodio}.test.ts`, `roles/operator-views.tsx`, `equipo/equipo-view.tsx`, `alertas/alertas-view.tsx`

#### Qué cambió
- Verificar pregunta con el programa de la sesión (`sesion.purpose_codes`): uno se muestra por nombre, varios dan un selector, ninguno muestra "Tu cuenta no tiene programas asignados" y deshabilita el formulario.
- Fuera de Verificar: el fundamento con enlace muerto, "Lo que va a salir", el avance Sellada/Enviada/Firmada (y su temporizador), la nota "No trae la CURP…", la llave "v1" escrita a mano (ahora `CONFIG_FIRMADA.version`) y "Se avisó a tu supervisora". Sin resultado, el formulario va en una sola columna.
- Por custodio, el resultado dice qué salió, derivado de `subject_fields` de la política firmada: "Se envió solo la CURP, cifrada."
- Fallo del backend: un 500 o un corte deja cada custodio como "CEA no respondió." con Reintentar; los avisos ya no pintan códigos crudos (`CONFIG_EXPIRED`, `POLICY_NO_PURPOSE`, mensajes de error).
- Mis trámites filtra con `?folio=` (lo manda ⌘K) y lleva `<Desfase id="nota-local">`.
- Equipo carga la bitácora real con hub (`useHubAudit`), lleva `<Desfase id="supervisor-equipo">`, cuenta solo lo de hoy, toma la cuota de la política firmada y ya no muestra "En revisión documental".
- Alertas muestra las del nodo de la sesión (donde bloqueó o preguntó) con conteo en cada pestaña.

#### Decisiones
- `VerifyController` gana `purpose` y `setPurpose`; arranca con el programa de SEJUVE para que el escenario (Lote C) siga igual sin tocarlo. `Row.step` se conserva aunque ya no se use el paso 2.
- El límite de la hora se muestra también al recargar con el límite corriendo (antes quedaba el formulario deshabilitado sin explicación).
- Las alertas se filtran por `node === dep || peer === dep`: una consulta de SEJUVE que bloquea CEA queda con `node: "cea"`, y el supervisor de SEJUVE sí debe verla.
- `?folio=` se lee con `useSearchParams` (dentro de su Suspense) para que "Ver todos" y ⌘K funcionen sin recargar.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 181 tests (nuevos: `proposito.test.ts` y `fallo-custodio.test.ts`, que cubre 500, timeout y 422 con `type`/`loc`/`msg`), build estático en verde.

Capturas con `web/out` servido en 127.0.0.1:3331 y Brave sin ventana por CDP, a 1366×768 y 1920×1080, claro y oscuro: `/panel/verificar?rol=operador&fuente=mock&estado=si|no|politica|limite|sin-conexion|sin-respuesta`, comprobante, Mis trámites (con y sin `?folio=`), Equipo, Alertas y el diálogo de atender. Los cinco estados del criterio caben a 1366×768 sin bajar. El escenario sigue corriendo el paso 1 con `VerifyForm`/`VerifyResult`.

#### Evidencia ISO / ley
A.5.34 (privacidad y protección de datos personales): la operadora ve, por custodio, que solo salió el campo que la política firmada autoriza. A.5.15: el formulario no deja consultar sin un programa asignado a la cuenta.

#### Para el pitch / Q&A
"La operadora no ve un texto de lo que debería salir: ve, en cada respuesta, el único dato que salió, tomado de la política firmada."

#### Pendiente
- No se probó contra el hub real: el 500 del custodio está cubierto con test, no en pantalla con el backend.
- `pytest -q` no se corrió (no hay pytest en esta máquina); este lote no toca Python.
- El aviso "sin programas asignados" no tiene URL de revisión: con `?rol=operador` la sesión demo siempre trae el programa. Se cubre con el test.

### Mapa del acceso: sin trabones en los zooms y a sangre en todo el panel

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:05
- **Issue / PR:** — / (lo abre el coordinador; rama `cs/ui-mapa-rendimiento`)
- **Archivos:** `web/src/components/acceso/mapa/{lienzo,placa-raster,pintor,motor,camara,mapa,escena,guion,sedes}.ts(x)`, `motor.test.ts`, `pantalla.tsx`

#### Qué cambió
- La placa del estado ya no se re-pinta como SVG en cada cuadro: se rasteriza en un `<canvas>` (en un worker, con doble búfer) y se mueve con una matriz CSS 2D en su propia capa. Solo se vuelve a rasterizar si la escala sale de [0.72, 1.38] o el canvas deja de cubrir el panel (~45 veces por ciclo de 25.6 s, en vez de ~45 por segundo).
- React ya no renderiza por cuadro: el reloj, la cámara y la inclinación viven en `motor.ts`; las marcas se escriben directo en el DOM (`pintor.ts`). React solo se entera de los cambios de fase del guion (~1 por segundo).
- Rótulos: se colocan una vez por fase y tramo, con la cámara más abierta del tramo; en cada cuadro solo siguen a su cabeza.
- Se pausa con la pestaña oculta o con el display sin tamaño.
- Display a sangre: el plano y la retícula llegan a los cuatro bordes; logo, "Simulación" y crédito flotan encima con degradados suaves. Los encuadres usan una zona segura que deja libres el logo y el crédito.
- Se quitó el contador "0 documentos recibidos por SEJUVE" (Felipe: no se entendía).

#### Decisiones
- Canvas en worker con `OffscreenCanvas` armado desde un Blob (Turbopack copió el `.worker.ts` como archivo estático sin compilar). Sin OffscreenCanvas se pinta igual en el hilo principal.
- Canvas cuadrado de 1.2 × la diagonal del panel: el giro de la cámara no lo descubre. DPR del canvas topado a 1.25 (la placa son líneas finas y rellenos lisos).
- Canto del estado con copias solo de trazo (los rellenos por copia cubrían todo el canvas en cada pasada).
- Retícula: 10 km en el suelo hasta mucho más allá del encuadre más abierto + 1 km sobre la cara que entra con el zoom; la bruma de arriba la desvanece hacia el horizonte.

#### Cómo se probó
```
node medir.mjs "http://127.0.0.1:3312/acceso/?tema=claro" <1|4|6> 26     # Brave sin ventana por CDP (puerto 24713), 1920×1080, DPR 2
DPR=2 SINGPU=1 node medir.mjs ...                                        # rasterizado por software (peor caso)
npx tsc --noEmit && npm test && npm run build
```
Rasterizado por software, DPR 2 (antes → después): rasterizado ~1000–1500 ms/s → ~30 ms/s; renders de React 30/s → 1.2/s; cuadros caídos 25–367 → 8–30 por ciclo; con CPU ×4 el cuadro más largo bajó de 100 ms a 33.4 ms. Con GPU: 0 cuadros > 20 ms a ×1 y ×4. 92 pruebas en verde (incluida `motor.test.ts`, que falla si React vuelve a recibir el reloj por cuadro).

#### Evidencia ISO / ley
No aplica.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- No se probó en la Mac de Felipe ni a través de Parsec: las cifras son de Brave sin ventana.
- Con rasterizado por software quedan cuadros sueltos de 33 ms al cambiar de búfer (un vsync perdido). Con GPU no aparecen.

### Atrás funciona entre el acceso y las superficies, y el portal ciudadano permite denunciar una consulta

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:11
- **Issue / PR:** #74, #75 (y #26 para el endpoint real) / rama `cs/ui-denuncia-navegacion`
- **Archivos:** `web/src/components/acceso/pantalla.tsx` (1 línea), `web/src/components/acceso/selector-rol.tsx`, `web/src/components/acceso/eleccion-demo.ts`, `web/src/components/panel/shell/identidad.tsx`, `web/src/components/auditoria/auditoria-view.tsx`, `web/src/app/mis-datos/layout.tsx`, `web/src/components/mis-datos/{portal,historial,denuncia,volver,copiar,detalle-consulta,que-puedo-hacer}.ts(x)`, `web/src/lib/rastreador/{denuncia,cliente,simulado,textos}.ts`, `web/src/lib/sesion/navegacion.ts`

#### Qué cambió
- **Navegación.** Entrar desde `/acceso/` a cualquier superficie ya se deshace con Atrás (antes `router.replace` borraba el acceso del historial y Atrás sacaba del sitio). En `/mis-datos/` cada paso (identifícate → consultas → detalle → denuncia → revisión → acuse) es una entrada del historial: Atrás retrocede un paso y desde el primero sale a donde venías.
- **Camino visible de regreso (#74).** Panel: el chip de identidad tiene "Ir al selector de roles" (demo) además de cambiar de rol y cerrar sesión. `/mis-datos/`: enlace "Demo · Cambiar de rol" (con sesión demo) o "Volver al acceso" (portal público). `/auditoria/`: "Cambiar de rol (demo)" junto al chip.
- **Selector demo (#75).** Una sola regla para los 8 roles: clic, toque, flechas y `1`–`8` solo seleccionan (se lee la descripción y, si aplica, se elige dependencia o firmante); se entra con el botón, `Enter` o doble clic.
- **Denuncia.** Desde el detalle → "No reconozco esta consulta" → "Denunciar esta consulta": formulario en pantalla propia (consulta prellenada, motivo cerrado, descripción opcional de 500, correo o teléfono validado, "Lo que digo es cierto"), revisión, y acuse con folio, a quién se turna, qué sigue, Copiar y Guardar (.txt hecho en el navegador).

#### Decisiones
- **Regla de historial:** `push` cuando la persona navega por voluntad (entrar desde el acceso, pasos del portal); `replace` solo en redirecciones automáticas que rebotarían (raíz `/` → acceso, `/panel/` → inicio del rol, guarda sin sesión → acceso, guarda de otra superficie, 401 del hub) y al cambiar de rol desde el chip (la vista anterior es de otro rol y la guarda la mandaría de regreso: rebote).
- **Atrás al acceso con sesión demo: la sesión se conserva.** El acceso no redirige solo, así que no hay rebote; Adelante regresa a la superficie con la sesión viva. Elegir otro rol la reemplaza; "Cerrar sesión" la borra. Con sesión real pasa igual (el token sigue en memoria hasta que se entra de nuevo o se cierra).
- **Portal: en `history.state` solo va `{ paso, n }`.** Nunca CURP, folio ni lo capturado; la URL no cambia. Si una entrada ya no tiene datos (Salir, caducidad, recarga), no resucita nada: Adelante muestra "identifícate" y Atrás sale del portal sin repetir pantallas (`historial.ts`, probado).
- **El acuse sustituye a denuncia y revisión en el historial:** tras enviar, Atrás lleva al detalle ("Ya denunciaste esta consulta · Ver acuse") y no deja reenviar.
- **Fallo encontrado probando:** el portal escribe su paso al montar, antes de que Next parche `pushState`; escribir solo nuestro estado borraba `__NA` y Next recargaba la página al volver (se perdía el acuse al entrar por URL directa). `escribirEstado()` conserva las claves de Next.
- **Verbo "Denunciar"** (lo pidió Felipe); "Revisar denuncia" → "Enviar denuncia".
- **Honestidad:** `presentarDenuncia` vive detrás de `lib/rastreador/cliente.ts` (`crearPresentarDenuncia`), simulado: no sale nada del navegador. Folio `DEMO-XXXX-XXXX`; el acuse dice "Demostración: esta denuncia no se envió a ninguna autoridad". Se turna a la unidad de `contactos.ts`; contacto "Dato de contacto pendiente"; plazo "Pendiente de confirmar" (no hay plazo verificado en BLUEPRINT ni `doc/qa/`). Lo enviado no lleva CURP: la consulta va por su referencia de 8 caracteres.
- **Auditoría** no tiene pasos internos (cargar y ver resultado en la misma pantalla): no se le agregó historial.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 <scratchpad>/servir-csp.py web/out 3313        # con la cabecera CSP del servidor real
node <scratchpad>/nav-cdp.mjs                           # Brave sin ventana por CDP, puerto 25731
node <scratchpad>/fotos-denuncia.mjs                    # 390×844 y 1366×768, claro y oscuro
```
- `tsc` limpio, 219 pruebas en verde (nuevas: `historial.test.ts`, `denuncia.test.ts`, `eleccion-demo.test.ts`, `navegacion.test.ts`), build estático OK.
- Recorridos con clics reales y `Page.navigateToHistoryEntry`: (a) raíz → acceso → Ciudadano → consultas → detalle → Atrás ×3 hasta el acceso; (b) Operador → Mis trámites → Atrás ×2; (c) Auditor → Atrás; (d) DPO → Integridad → Bitácora → Atrás ×3; (e) Atrás/Adelante en panel y portal; (f) `/mis-datos/`, `/panel/bitacora/` y `/panel/` directos sin sesión; (g) denuncia completa con Atrás/Adelante y Salir; (h) chip y enlaces de cambio de rol; (i) recarga en el detalle y en el panel; (j) selector demo con clic, flechas, `4`, `Enter` y doble clic; (k) denuncia entrando por URL directa. Sin rebotes, pantallas en blanco ni bucles; consola sin errores ni violaciones de CSP. "Guardar acuse" (blob) descarga con la CSP puesta.

#### Evidencia ISO / ley
Derecho de la persona a saber y reclamar sobre el tratamiento de sus datos (LPDPPSO Qro, derechos ARCO); el acuse no cita artículos ni plazos porque no están verificados en el repo. Privacidad: nada de lo capturado va a URL, historial ni almacenamiento del navegador (prueba en `simulado.test.ts`).

#### Para el pitch / Q&A
"Si ves una consulta que no reconoces, la denuncias desde ahí mismo y te llevas un acuse con folio. En la demo el envío está simulado y lo decimos en pantalla."

#### Pendiente
- Endpoint real de la denuncia (con #26): `POST`, sin CURP, misma forma `Denuncia` → `AcuseDenuncia`.
- Datos de contacto de cada unidad y plazo legal de respuesta: siguen pendientes (duda 5 de la espec).
- Volver con Atrás a `/acceso/?motivo=expirada&volver=…` tras entrar muestra otra vez el aviso de sesión vencida aunque ya hay sesión (cosmético; tocaría `pantalla.tsx`, que otra rama está cambiando).

### Mapa del acceso: el worker de la placa cumple la CSP del hub y tiene respaldo

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:13
- **Issue / PR:** — / #73
- **Archivos:** `web/public/mapa-worker.js`, `web/src/components/acceso/mapa/{lienzo,placa-raster,pintor,mapa}.ts(x)`, `csp.test.ts`

#### Qué cambió
- En producción la placa del estado no se pintaba: el worker se creaba desde un Blob URL y la CSP del hub (`script-src 'self' 'unsafe-inline'`, sin `worker-src`) lo bloquea. Confirmado sirviendo `web/out` con esa misma cabecera: `Creating a worker from 'blob:…' violates … script-src`.
- El dibujo de la placa vive ahora en `web/public/mapa-worker.js`, JS plano del mismo origen. El Worker se crea con `new Worker("/mapa-worker.js")`.
- Respaldo: si no hay OffscreenCanvas, si el Worker no se puede crear, falla o no contesta en 1.5 s, el mismo archivo se carga como `<script>` y la placa se pinta en el hilo principal, en otro par de canvas, con el mismo redibujado poco frecuente. `?placa=local` lo fuerza.

#### Decisiones
- Un solo archivo para el worker y el respaldo: el dibujo no se duplica.
- Cuatro canvas: dos se transfieren al worker y no se pueden volver a usar en el hilo principal; los otros dos son del respaldo.

#### Cómo se probó
```
python3 -I servir_csp.py web/out          # http.server con la CSP exacta del hub, puerto 3312
node consola.mjs http://127.0.0.1:3312/<ruta> …   # captura por CDP + Log.entryAdded + securitypolicyviolation
npx tsc --noEmit && npm test && npm run build
```
Cero violaciones de CSP en `/acceso/`, `/`, `/panel/verificar/`, `/mis-datos/` y `/auditoria/`. Con `worker-src 'none'` (worker bloqueado a propósito) la placa sale igual por el respaldo. `csp.test.ts` falla si vuelve `createObjectURL`, `blob:`, `data:` (fuera de imágenes), `eval`, `new Function` o `import.meta.url` al código del mapa.

#### Evidencia ISO / ley
No aplica.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- No se probó contra el hub real (solo con un servidor que manda la misma cabecera).

### Buscar (⌘K) ya no rompe el panel

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:30
- **Issue / PR:** #77
- **Archivos:** `web/src/components/panel/shell/command-palette.tsx`

#### Qué cambió
Al abrir Buscar (botón o ⌘K) el panel entero caía en la página de error con `Cannot read properties of undefined (reading 'subscribe')`. Ahora la paleta abre y lista vistas, demo, transacciones y folios.

#### Decisiones
- La causa: el `CommandDialog` de shadcn base-nova ya no envuelve a sus hijos en `<Command>`, y sin esa raíz cmdk no tiene store. Se envolvió el contenido en `<Command>` dentro de la paleta.
- No se tocó `components/ui/command.tsx` para no divergir del componente generado por shadcn; la paleta es el único uso.
- Sin prueba automática: el repo no tiene entorno DOM en vitest y montarlo para esto no es barato.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
200 pruebas en verde, build estático correcto. Con `web/out` servido con la CSP del servidor real y Brave sin ventana: `/panel/?rol=dpo` + ⌘K abre la paleta, sin excepciones ni errores en consola.

#### Evidencia ISO / ley
No aplica.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- No se reprodujo aparte "al volver queda en blanco sin modo oscuro": dependía del crash, que ya no ocurre. Si vuelve a verse con otro error, revisar la página de error.
- No se probó la navegación al elegir un resultado más allá de que la lista se muestra.

### Inicio "Territorio" sobre el mismo mapa del acceso (motor compartido)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:30
- **Issue / PR:** — / (lo abre el coordinador; rama `cs/ui-landing-territorio`)
- **Archivos:** `web/src/components/mapa/` (movido desde `acceso/mapa/`, más `conductor.ts`, `scroll.ts`, `nombres.ts`, `municipios.ts`, `index.ts`, `frontera.test.ts`, `conductor.test.ts`), `web/src/components/acceso/mapa/mapa.tsx`, `web/src/components/inicio/`, `web/src/app/{page.tsx,layout.tsx,pitch/page.tsx}`, `web/STACK.md`, `web/public/mapa-worker.js`

#### Qué cambió
- Felipe eligió la landing 4 con una condición: "no hagas dos" mapas. El diorama del acceso ahora vive en `components/mapa/` y es el único dibujante del estado. El acceso es una capa delgada (logo, "Simulación", crédito INEGI, bruma y zona segura).
- `/` ya no redirige al acceso: es la página de inicio sobre el mismo mapa (misma placa en worker, mismas marcas, cámara y guion). Secciones: Inicio → La pregunta → Sí, firmado → Bloqueada → Cierre → Pie. `/pitch/` es solo un marcador.
- Opciones nuevas del motor, apagadas en el acceso: `conductor` (el scroll gobierna el reloj del guion; cada sección ancla un momento y al soltar el scroll el momento se resuelve), `vida` (tiempo real para pulsos y deriva cuando el guion está quieto), capa `nombres` de municipios (18 en el estado; de cerca QUERÉTARO / CORREGIDORA). En el acceso queda `NOMBRES_MUNICIPIOS = false`.
- Se borró el mapa propio de la landing 4 (escenario, su cámara y su placa) y las "oficinas regionales de la CEA" en Amealco y Cadereyta (fuente no oficial). Solo las sedes de la capital del acceso.

#### Decisiones
- API pública en `components/mapa/index.ts`: `Diorama` (props `zonaSegura`, `quieto`, `conductor`, `nombres`, `fondo`, `children`), `crearConductor`, `usarScroll`, `MOMENTOS`, `ATRIBUCION`. `frontera.test.ts` falla si algo fuera del módulo importa sus partes internas, copia un trazo del estado o de un municipio, o mete otro trazo geográfico largo.
- Anclas (guion.ts `MOMENTOS`): estado 0.7 s · pregunta (consulta en Registro Civil, verificando) · firmado (el sí acaba de volver) · bloqueo (cerca arriba, consulta caída) · resumen. La pregunta se ancla justo antes del cambio de tramo para que los rótulos se coloquen con la cámara real (en 390 px "SEJUVE" se salía de pantalla).
- Mientras se desplaza, el reloj sigue al scroll (suavizado 7/s); suelto 160 ms, camina al ancla más cercana entre ×1 y ×5. Con movimiento reducido: un encuadre fijo por sección, sin rAF.
- Tema: oscuro por defecto en `/` (script de layout + efecto en la página); al salir a otra ruta se devuelve el del sistema. `?tema=` manda.
- Textos: sin etiquetas sobre los títulos; "Ningún documento viaja"; Finanzas: "por adeudos con el estado… La consulta llega y Finanzas la rechaza"; bitácora: "la respuesta no se guarda".

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # tsc OK · 211 pruebas · build estático OK
python3 -I servir-csp.py web/out 3324                         # CSP exacta del hub (queda corriendo)
node fotos.mjs login-antes.json / login-despues.json          # Brave sin ventana, CDP 26431
node medir.mjs "http://127.0.0.1:3324/?tema=oscuro" <1|4> scroll 1920 1080   # CDP 26432
```
- Acceso antes/después (build de `main` en 3329 vs esta rama en 3324): 16 de 16 capturas idénticas byte a byte (`?t=0.8, 2.6, 6.8, 17.4, 21.6`, `?movimiento=reducido`, `?muestra=nodos`, `?t=6.8&placa=local`; 1920 claro y 1366 oscuro).
- Recorrido de scroll completo (bajar sección por sección con pausas de 2 s y volver arriba, 20.5 s), GPU: ×1 y ×4 → p95 16.7–16.8 ms, 0 cuadros > 33 ms en 10 de 12 corridas; en 2 corridas apareció UN cuadro de 100 ms suelto, no reproducible. React: 2.4 commits/s (todos son cambios de fase del diorama). Placa rasterizada 19–29 veces por recorrido. Acceso, un ciclo: p95 16.7, máx. 16.8 con ×4.
- CSP: 0 violaciones y 0 errores de consola en `/`, `/acceso/`, `/acceso/?placa=local` y `/pitch/`.

#### Evidencia ISO / ley
No aplica (página de presentación). Cita `SEJUVE-JUVENTUDES-2026 · LPDPPSO Qro, art. 64 fr. II` como en el BLUEPRINT.

#### Para el pitch / Q&A
"La página de inicio y el acceso son el mismo mapa: lo que ven al bajar es la misma consulta que corre detrás del login."

#### Pendiente
- No probado en la Mac de Felipe ni por Parsec; cifras de Brave sin ventana.
- En 390 px, en "Sí, firmado", el rótulo REGISTRO CIVIL queda sobre la ruta gris (no hay lugar libre a esa escala).
- El cuadro de 100 ms intermitente no se pudo ubicar.

### Escenario: la última escena queda quieta y con salida

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:32
- **Issue / PR:** #79
- **Archivos:** `web/src/components/panel/demo/demo-stage.tsx`, `web/src/components/panel/partitura/partitura.tsx`

#### Qué cambió
Al terminar la demostración, la partitura se detiene (antes el eje de tiempo seguía corriendo y parecía que algo cargaba) y el pie cambia Pausa / Siguiente apagado / ícono de reinicio por dos botones: "Repetir demostración" y "Ver red en vivo".

#### Decisiones
- `Partitura` recibe `frozenAt` opcional: con él, su reloj queda en ese instante. Sin él se comporta igual que antes (Red en vivo no cambia).
- No se agregó el resumen que propone el issue: los tres contadores de arriba ya dicen 2 sí/no, 1 bloqueada, 1 alteración, y quedan a la vista en el cierre.
- "Repetir demostración" vuelve a correr directo (no regresa al paso 0).
- Los 502 de `/panel/demo/` no son de la web estática: son del hosting/despliegue y no se tocan aquí.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
200 pruebas en verde. Build servido con la CSP real, Brave sin ventana en `/panel/demo/?rol=dpo&paso=5`: se ven los dos botones y el HTML de la partitura es idéntico 3.5 s después (no avanza).

#### Evidencia ISO / ley
No aplica.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- No se probó la corrida a ritmo normal de principio a fin ni el clic en "Repetir demostración" (solo el salto con `?paso=5`).
- 502 intermitente del despliegue: lo revisa quien despliega.

### "Ver evento" en los avisos de consulta bloqueada

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:34
- **Issue / PR:** #78
- **Archivos:** `web/src/components/panel/lib/alerts.ts`, `web/src/lib/permisos/derivar.ts`, `web/src/lib/permisos/derivar.test.ts`

#### Qué cambió
El aviso de consulta bloqueada o incidente trae un botón "Ver evento" que lleva a ese suceso en una vista que el rol sí puede ver.

#### Decisiones
- El destino sale de los permisos del rol (`rutaDeSuceso`), igual que el salto por tx de ⌘K: bitácora filtrada por la transacción (DPO, Ciberseguridad), eventos (Admin) o, si no tiene ninguna o el incidente no trae transacción, su bandeja (Alertas / Incidentes).
- No se usó `/panel/red?tx=` que sugiere el issue: Red en vivo es solo de demo y no está en sesiones reales.
- En el Escenario el botón saca al presentador de la demostración; es lo que pide el issue.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
204 pruebas en verde (4 nuevas de `rutaDeSuceso`). Build servido con la CSP real, Brave sin ventana en `/panel/demo/?rol=dpo&paso=2`: el aviso muestra "Ver evento" y el clic abre `/panel/bitacora` filtrada con las 2 entradas de esa consulta.

#### Evidencia ISO / ley
A.8.16 (seguimiento de actividades): del aviso a la entrada de bitácora en un clic.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
- Solo se probó en pantalla con DPO en simulación; Supervisor, Ciberseguridad y Admin quedan cubiertos por la prueba unitaria, no por captura.
- La bandeja no resalta el suceso al llegar (Alertas / Incidentes no aceptan parámetro).

### Mis datos: el tema de la pregunta se dice igual en permitidas y bloqueadas

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 22:15
- **Issue / PR:** #76
- **Archivos:** `web/src/lib/rastreador/simulado.ts`, `web/src/lib/rastreador/simulado.test.ts`, `doc/design/panel/DISENO.md`

#### Qué cambió
En el portal ciudadano, la consulta bloqueada de Finanzas ya dice qué se intentó preguntar ("si tienes adeudos") en vez de "por datos que este programa no puede pedir". El nivel de detalle ya no depende del predicado `"otro"` del ejemplo.

#### Decisiones
- Decisión de Felipe (opción A): la persona titular ve el tema de la pregunta con el mismo detalle si se respondió o si se bloqueó. Nunca el valor del sí/no.
- Las etiquetas salen de una lista cerrada (`PREGUNTAS`); un predicado desconocido usa "sobre un dato tuyo", nunca texto de la petición.
- Texto de Finanzas: "si tienes adeudos" (sin "predial"; y sin repetir "Finanzas", que ya va en la frase).
- `sin_adeudos` es un nombre de predicado del ejemplo: el backend no tiene uno para Finanzas.
- Se ajustó el ejemplo de `DISENO.md` §8.1 para que coincida.
- Lista, detalle y texto para lectores de pantalla usan la misma cadena (`c.pregunta`); no hubo que tocar componentes.

#### Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
241 pruebas en verde (2 nuevas: misma etiqueta en permitida y bloqueada; texto genérico para predicado desconocido; y la frase exacta de la bloqueada). Build servido con la CSP real, Brave sin ventana: `/mis-datos/` con el ejemplo "Con un intento bloqueado" muestra "SEJUVE intentó preguntar a Finanzas si tienes adeudos, para Juventudes 2026".

#### Evidencia ISO / ley
Derecho de acceso y lealtad (LPDPPSO Qro, art. 13): la persona ve también los intentos bloqueados y sobre qué fueron. Minimización: nunca el valor de la respuesta.

#### Para el pitch / Q&A
"La persona ve quién intentó preguntar por ella y sobre qué, aunque se haya bloqueado; nunca ve ni viaja la respuesta."

#### Pendiente
- El issue pide también la política para funcionario, supervisor, DPO y auditor, y quién aprueba etiquetas nuevas: eso no se decidió aquí; le toca al equipo y al endpoint del #26. Por eso el PR no cierra el issue.
- No se capturó el detalle de la consulta (solo la lista); usa la misma cadena.


## pasaye

### mTLS en los puertos peer + CA local (PKI)

- **Persona:** Diego Alberto Pasaye González (con OpenCode)
- **Fecha:** 2026-11-27 16:53
- **Issue / PR:** #20 / (este PR)
- **Archivos:** `pki/make_ca.py`, `pki/paths.py`, `pki/tls.py`, `node/main.py`, `node/peers.py`, `node/client.py`, `common/config.py`, `run_all.py`, `tests/test_pki.py`, `tests/conftest.py`

#### Qué cambió
Antes: el transporte entre nodos era HTTP plano (`node/peers.py` con `httpx.AsyncClient` sin `verify`, listener peer de `node/main.py` sin TLS). Ahora: `python pki/make_ca.py` genera una CA local y un certificado por nodo; el listener peer pide certificado de cliente (`ssl.CERT_REQUIRED`, TLS 1.3) y el cliente `peers.post` presenta el certificado del nodo que pregunta. El API local (`127.0.0.1:800x`) sigue en HTTP plano, como manda el blueprint (C2).

#### Decisiones
- Material PKI en `pki/out/` (gitignoreado), nunca en el repo: el CI bloquea `*.key`.
- ECDSA P-256 y validez de 30 días: es una CA de demo; en producción sería CA interna estatal con HSM (§2.Q1).
- SAN de cada hoja: `DNS:localhost`, `DNS:<node_id>`, `IP:127.0.0.1`, EKU serverAuth+clientAuth (cada nodo es servidor y cliente).
- La identidad del certificado TLS no se usa como autorización: la ligadura de identidad sigue siendo la firma de app (`iss` contra el registro firmado, gotcha de uvicorn en §2.Q1).
- `peer_url` pasó a `https://…` (solo la usa `peers.py`).
- `peers.post` gana el kwarg opcional `client_id` (default `sejuve`); `node/client.py` pasa `me`. Los tests que sustituyen `post` solo agregan `**_`.
- `run_all.py` llama `pki/make_ca.ensure()` antes de arrancar nodos: la demo sigue siendo un solo comando.

#### Cómo se probó
```
pytest -q                       # 29 en verde (12 de flujo + 6 de PKI + 11 del registro)
ruff check --select E9,F63,F7,F82,F401,F811 .   # limpio
```
E2E real (worktree en /tmp con puertos alternos 910x/810x y `global_config` refirmado con
`demo_bundle`, para no chocar con la demo vieja que seguía arriba):
```
ARCO_GLOBAL_CONFIG=... ARCO_TRUST_ROOTS=... python run_all.py
curl http://127.0.0.1:8101/api/verify -d '{"folio":"SEJ-2026-...","curp":"XXAA050312HQTXXXA1","cuenta_cea":"100200300"}'
→ HTTP 200, registro_civil y cea "allow" vía mTLS (:9102/:9103); SSE /events muestra
  query_out → query_in allow del viaje cifrado.
curl https://127.0.0.1:9102/v1/query (sin cert) → rechazo en el handshake, nunca llega a FastAPI.
```
`tests/test_pki.py` deja el criterio de #20 como test: con cert de la CA → 200; sin cert o
autofirmado → `httpx.TransportError` (el cliente con TLS 1.3 ve el alerta como EOF al leer).

#### Evidencia ISO / ley
A.8.20 (seguridad de redes) y A.8.22 (segregación de redes): peer API en :900x con mTLS, API local solo en 127.0.0.1. Art. 25–28 LPDPPSO Qro: medidas técnicas de seguridad en la transmisión. Evidencia: tests de handshake rechazado y bitácora de incidentes.

#### Para el pitch / Q&A
"Entre nodos hablamos por mTLS con una CA estatal: un cliente sin certificado no completa el handshake; la identidad la ata la firma del mensaje, porque uvicorn no expone el certificado del cliente a la app."

#### Pendiente
- Scripts de ataque (bad cert / sin cert) y `pentest_report`: #22.
- Nodo revocado (cert válido, llave fuera del registro firmado) lo rechaza la app: ya existe `CONFIG_NODE_REVOKED` de #13; el caso demo va en #22.
- La demo que seguía corriendo desde las 16:39 (main viejo, HTTP plano en 900x) hay que reiniciarla para que tome mTLS.
- Avisar en el chat: toqué `node/` (Alondra), `common/config.py` (`peer_url`, Santiago) y `run_all.py`.

### Cabeceras de seguridad en hub, APIs locales, peer y registro (C31)

- **Persona:** Diego Alberto Pasaye González (con OpenCode)
- **Fecha:** 2026-11-27 17:20
- **Issue / PR:** #21 / (este PR)
- **Archivos:** `common/headers.py`, `hub/app.py`, `node/app.py`, `registry/app.py`, `tests/test_headers.py`

#### Qué cambió
Antes: ninguna app mandaba cabeceras de seguridad y `hub/app.py` tenía el `TODO(Diego Pasaye)`.
Ahora un middleware común (`common/headers.py`) añade a **todas** las respuestas:
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`;
`Cache-Control: no-store` solo en respuestas de API (`/api`, `/internal`, `/events` en hub;
`/v1`+`/api` en peer; todo en registro), y `Content-Security-Policy: default-src 'self'`.
El listener peer (TLS) añade además `Strict-Transport-Security: max-age=31536000; includeSubDomains`.

#### Decisiones
- Un módulo compartido en `common/` en vez de copiar 10 líneas por app: el hub (Felipe), nodos (Alondra) y registro (Alondra) llaman `add_security_headers(app, …)`.
- `no-store` solo en API, no en el estático de `web/out`: la UI no manda `Cache-Control` (caché normal).
- HSTS solo con `hsts=True` (peer con mTLS); el API local es HTTP plano en 127.0.0.1 y mandarlo sería mentir.
- **CSP del hub condicional por dato, no por flag:** la UI es la exportación estática de Next (`web/out`, ver `web/STACK.md`) y trae `<script>` inline. El build de la web (Felipe, comentó en #21) va a dejar los hashes `sha256-…` en `web/out/csp-hashes.txt`; el middleware los lee en cada request: con hashes → `script-src 'self' <hashes>` (estricta, sin `'unsafe-inline'`); sin archivo → `script-src 'self' 'unsafe-inline'` de respaldo para que la página no quede en blanco. Cuando el archivo exista, la CSP estricta se activa sola, sin tocar código. Con `web/out` presente y sin hashes, loggea un warning una sola vez.
- `style-src 'self' 'unsafe-inline'` siempre: motion escribe `style="…"` en los elementos (Felipe lo avisó). `img-src 'self' data:`, `connect-src 'self'` y `font-src 'self'` cubren SSE, imágenes y fuentes empaquetadas.
- Registry y peer mandan la CSP base `default-src 'self'` (solo sirven JSON/YAML, nunca HTML).

#### Cómo se probó
```
uv sync && uv pip install -r requirements.txt    # venv de la laptop sin deps
.venv/bin/python -m pytest -q                    # 65 passed (58 previos + 7 nuevos)
uvx ruff check --select E9,F63,F7,F82,F401,F811 .   # All checks passed!
```
6 tests nuevos en `tests/test_headers.py`: base en hub (`/internal/event` y `/`), registro,
API local (sin HSTS), peer (con HSTS, incluso en 422), CSP sin hashes → `'unsafe-inline'`,
CSP con hashes → estricta.

E2E con la web compilada de CI (rama `web-build`, `git archive` → `web/out/`) y el hub real:
```
.venv/bin/python -m uvicorn hub.app:app --port 8787
curl -sI http://127.0.0.1:8787/            → 200 + nosniff/DENY/no-referrer/CSP,
                                             sin Cache-Control (estático) ni HSTS
curl -si -X POST .../internal/event        → 200 + Cache-Control: no-store
```
El build actual trae 4 `<script>` inline y **no** trae `csp-hashes.txt` → arrancó con el
fallback `script-src 'self' 'unsafe-inline'` y loggeó el warning una sola vez. Simulé el
archivo con los sha256 de esos 4 scripts (mismo cálculo que hace Next) y la CSP estricta
se activó **sin reiniciar el hub** (`script-src 'self' <4 hashes>`), comprobando el diseño
de activación por dato. El archivo simulado se borró: el real lo genera el build de `web/`.

#### Evidencia ISO / ley
A.8.24 (uso de criptografía → transporte), A.8.12/8.13 (DLP, prevención de clickjacking y
fuga por referer/caché), art. 25–28 LPDPPSO Qro: medidas técnicas. Evidencia: los tests de
cabeceras y el `pentest_report` de #22 (curl a cada puerto mostrando las cabeceras).

#### Para el pitch / Q&A
"Las cabeceras de seguridad vienen por defecto en todos los servicios: sin JS inline inyectado,
sin iframes, sin fuga de referer y sin caché de respuestas de API; el hub verifica contra los
hashes que genera el propio build de la interfaz."

#### Pendiente
- **Fallback temporal:** `script-src 'self' 'unsafe-inline'` hasta que el build de `web/`
  genere `web/out/csp-hashes.txt` (dueño: Felipe, formato acordado en #21: un
  `sha256-…` por línea de los scripts inline). Con el archivo presente no hay que cambiar
  nada de código: la CSP estricta se activa sola (verificado con hashes simulados).
  Riesgo residual: motion y la app deben funcionar con `style-src 'unsafe-inline'` y los
  hashes exactos del build de Felipe — hay que probarlo en navegador cuando él suba el suyo.
- Probar la CSP contra `web/out` real: `python run_all.py --web`, arrancar el hub y verificar
  que la UI carga con la CSP activa (curl -I y navegador).
- Avisar en el chat: toqué `hub/` (Felipe), `node/` y `registry/` (Alondra).

### Scripts de ataque + pentest_report (C28)

- **Persona:** Diego Alberto Pasaye González (con OpenCode)
- **Fecha:** 2026-11-27 18:36
- **Issue / PR:** #22 / (este PR)
- **Archivos:** `attacks/__init__.py`, `attacks/client.py`, `attacks/report.py`, `attacks/unauthorized_purpose.py`, `attacks/tamper_log.py`, `attacks/replay.py`, `attacks/rogue_node.py`, `attacks/enumerate.py`, `attacks/run.py`, `tests/test_attacks.py`

#### Qué cambió
Antes: no había carpeta `attacks/`; los ataques solo existían como pruebas sueltas (`/api/demo/unauthorized`, `test_pki`, `test_rate_limit`) y sin evidencia. Ahora `python -m attacks.run` corre los 5 ataques contra la demo viva (`python run_all.py` arriba) y escribe `pentest_report.json` + `pentest_report.html` en `data/` (los lee `evidence/export.py` de #18, C28). Cada ataque registra: ataque, hora, esperado, observado y las entradas de bitácora que lo dejaron constancia.

**Actualización tras el merge de main (#47 bitácora firmada, #55 expedientes, #56 reset, #58 TOTP):**
- Los API locales piden sesión TOTP (`current_officer`): el runner abre sesión con `--token` o `--user pentest` (contraseña por `ARCO_PENTEST_PASSWORD` o prompt; el código TOTP se calcula de `data/<node>/<user>-enrollment.key`). Si el código cae cerca del límite de los 30 s, espera el paso nuevo y reintenta una vez (una carrera de frontera hizo fallar un login con `LOGIN_FAILED`).
- La evidencia de bitácora se lee directo del SQLite de cada nodo (misma forma que `/api/audit`), sin necesitar sesión dpo/supervisor.
- `tamper_log` ahora usa `verify.py` de Perea (#17): edición ingenua → `HASH_MISMATCH` y edición con hash recalculado → `INVALID_SIGNATURE`, ambas en la misma fila (con firma por entrada ya no hace falta que haya fila sucesora).
- `unauthorized_purpose` y `enumerate` usan folio aleatorio nuevo por corrida (#55 `bind_folio`): reutilizar uno daba `FOLIO_SUBJECT_MISMATCH`.
- Orden del runner: unauthorized → replay → tamper (el replay llena el log de RC que tamper necesita) → rogue → enumerate (la enumeración gasta la cuota, al final).

#### Decisiones
- Cada ataque es un módulo con `run(report, target)`; `target` abstrae los endpoints (local API real con httpx en la demo; transporte ASGI en los tests con el fixture `arco`).
- Reporte escrito en `data/pentest_report.json` + `.html` (gitignoreados): `evidence/export.py` de #18 exporta desde `config.DATA_DIR`; le dejé comentario en #18 con el fragmento de 3 líneas que los empqueta.
- **Propósito no autorizado (must):** POST a `/api/demo/unauthorized` de SEJUVE (el "cliente adulterado"); esperado `POLICY_NO_PURPOSE` y negación en la bitácora de SEJUVE y Finanzas.
- **Alteración de bitácora (must):** se copia `audit.db` (+ wal/shm) a un directorio temporal, NUNCA se toca la de la demo. Detección con `verify.py` de #17 en dos niveles: editar el cuerpo (hash ≠ contenido, `HASH_MISMATCH`) y recalcular el hash del atacante (la firma Ed25519 quedó sobre el digest viejo, `INVALID_SIGNATURE`).
- **Replay:** el script actúa como SEJUVE comprometido: construye, firma y sella un sobre real con las llaves de `data/sejuve` y lo reenvía dos veces por mTLS a Registro Civil; el 2º envío con el mismo `jti` → deny `REPLAY` + alerta.
- **Nodo revocado:** (a) handshake sin certificado, (b) certificado autofirmado → ambos rechazados en TLS (nada llega a la app), (c) escenario de revocación reproducido en proceso: config firmada 2-de-3 sin el nodo → `CONFIG_NODE_REVOKED` (503) como destino y `UNKNOWN_NODE` como remitente, ambos con incidente en bitácora. No toca el registro de la demo viva.
- **Enumeración de CURPs:** 31 consultas con CURPs sintéticos `XX…` nacidos fuera del rango 18–29 (así `false` es inequívoco): respuestas uniformes sin oráculo de existencia y luego `RATE_LIMIT` (429, `Retry-After`). Va al final porque gasta la cuota del funcionario de demo.
- Reporte: lista `attacks[]` con `{id, name, time, expected, observed, pass, must|should, log_entries}`; HTML imprimible con CSS inline, sin CDN. `log_entries` usa una lista blanca de campos de bitácora (metadatos y seudónimos, nunca CURP).
- Sin dependencias nuevas: httpx, cryptography, uvicorn ya están.

#### Cómo se probó
```
pytest -q                                   # 155 passed, 1 skipped (6 nuevos en test_attacks)
ruff check --select E9,F63,F7,F82,F401,F811 .  # All checks passed!
python run_all.py                           # demo arriba en otra terminal
python -m node.auth pentest operador_tramite --purpose SEJUVE-JUVENTUDES-2026  # cuenta del pentest
ARCO_PENTEST_PASSWORD=... python -m attacks.run --user pentest   # 5/5 ataques, exit 0
```
E2E real contra la demo viva tras el merge de main (mTLS en :9001–9004, sesión TOTP):
- `unauthorized_purpose`: deny `POLICY_NO_PURPOSE` + bitácora en SEJUVE (2) y Finanzas (1, con alerta).
- `replay`: 1er envío allow, reenvío idéntico deny `REPLAY`; 2 entradas en RC con el mismo tx_id.
- `tamper_log`: edición ingenua `HASH_MISMATCH` (fila 59) y con hash recalculado `INVALID_SIGNATURE` (misma fila); la bitácora real quedó intacta (se trabaja sobre copia).
- `rogue_node`: sin cert y autofirmado → conexión cortada en TLS, nada llegó a la app; revocado → `CONFIG_NODE_REVOKED` (503) y `UNKNOWN_NODE` (400), ambos con incidente en bitácora (y eventos al hub).
- `enumerate`: respuestas uniformes `edad_en_rango_18_29: false` (sin oráculo de existencia) y luego HTTP 429 `RATE_LIMIT` (Retry-After). Sin CURP en el reporte (regex verificada).
Después de los ataques la demo sigue arriba; la cuota del funcionario queda agotada por la enumeración (429 si se repite la consulta): reiniciar `run_all.py` para otra corrida completa.

#### Evidencia ISO / ley
A.8.29 (pruebas de seguridad en desarrollo y aceptación), A.8.15/A.8.16 (registro y alertas), A.8.20 (mTLS), art. 33 LPDPPSO Qro (bitácora de rechazos). Evidencia: `pentest_report.html/.json` dentro de `evidencia_<fecha>.zip` (#18).

#### Para el pitch / Q&A
"¿Quieren verlo?": cada ataque del guion corre en vivo contra la demo y deja constancia en el zip de evidencia — esperado, observado y la entrada de bitácora que lo registró.

#### Pendiente
- Coordinar con Perea (#18): `evidence/export.py` aún no empqueta el reporte; dejé en #18 el fragmento de 3 líneas que los empqueta. El formato del JSON es estable (`version: 1`).
- La demo de revocación (variante c) se reproduce en proceso; el caso con el registro de la demo viva requiere refirmar la config (no se toca en vivo).
- La enumeración gasta la cuota del funcionario de la sesión: correrla al final (ya es la última) o reiniciar la demo para repetir.
- Sonda TLS con socket crudo en vez de httpx: el handshake fallido de TLS 1.3 dejaba en httpx una coroutine huérfana (RuntimeWarning) y no distinguía "rechazado" de "no hay listener".
- Falta de integración con #23: si la demo se corre en la laptop de repuesto, provisionar la cuenta del pentest ahí también.


## perea

### Bitácora firmada Ed25519 + verificador con conciliación y testigo externo

- **Persona:** Diego Perea (DS3)
- **Fecha:** 2026-11-27 17:45
- **Issue / PR:** #17 / #47
- **Archivos:** `common/audit.py`, `verify.py`, `tests/test_audit_verify.py`

#### Qué cambió
- `common/audit.py`: cada nodo genera/carga su par Ed25519 (`audit_ed25519.key` con permisos `0600` en POSIX y `audit_ed25519.pub`) y firma cada entrada (`sk.sign(bytes.fromhex(digest)).hex()`) manteniendo la interfaz pública de `AuditLog`. Cada decisión `deny` emite automáticamente un checkpoint firmado en `testigo/checkpoints.jsonl` (C21, C25) y expone `checkpoint()` para emisión bajo demanda.
- `verify.py`: CLI (`python verify.py [--data-dir PATH] [--json]`) y librería importable que verifica (1) cadena SHA-256 + firma Ed25519 por nodo (`OK` / `BREAK at seq N`), (2) conciliación cruzada por `tx_id` + `req_hash` + decisión entre solicitante y custodio (C4, C8), y (3) checkpoints firmados contra el testigo externo (C21).
- `tests/test_audit_verify.py`: 9 pruebas unitarias y de integración (flujo completo, alteración de cuerpo, firma inválida / llave equivocada, borrado con hueco de secuencia, conciliación con faltantes o `req_hash` distinto, reescritura completa de ambos nodos detectada por testigo, checkpoint adulterado, DB vacía + lectura WAL concurrente, y códigos de salida CLI).

#### Decisiones
- Par Ed25519 dedicado en `data/<node>/audit_ed25519.key` (`*.key` ignorado en git) para no acoplar la bitácora al ciclo de llaves de transporte.
- Checkpoints escritos en `data/testigo/checkpoints.jsonl` al ocurrir cada `deny` y bajo demanda antes de verificar/exportar, evitando un daemon de 30 s (C18, C25).
- `common/schemas.py` intacto; nunca se registran CURPs ni valores booleanos de resultado.

#### Cómo se probó
```bash
ruff check --select E9,F63,F7,F82,F401,F811 .
pytest -q
```
`All checks passed!` y `122 passed, 1 skipped` (después de integrar `origin/main` y usar el fixture compartido `arco` de `tests/conftest.py`).

#### Evidencia ISO / ley
- **ISO/IEC 27001:2022 A.8.15 (Logging)** y **A.8.24 (Use of cryptography)**: bitácora encadenada y firmada por nodo, verificable sin blockchain.
- **LPDPPSO Querétaro (Arts. 29–30, 33)**: trazabilidad auditable sin almacenar PII ni resultados en claro.

#### Para el pitch / Q&A
- "No necesitamos blockchain: cada nodo encadena y firma su bitácora con Ed25519, la conciliación por `tx_id` detecta si una dependencia borra registros y el testigo externo detecta incluso si un administrador reescribe ambos lados."

#### Pendiente
- *(Completado)* Conectado `verify.py` con `evidence/export.py` (Issue #18 / PR #48) y superficie de verificación integrada en `web/src/app/panel/integridad/` y `/auditoria/`.

### Evidencia ISO/LPDPPSO, analítica/pitch y auditoría documental pre-entrega

- **Persona:** Diego Perea (DS3)
- **Fecha:** 2026-11-27 22:55
- **Issues / PRs:** #18 (PR #48), #19 (PRs #46, #53, #54, #59, #65), auditoría documental (`docs/audit-pre-entrega`)
- **Archivos:** `evidence/export.py`, `doc/pitch.md`, `doc/pitch-analytics.md`, `WORKPLAN.md`, `web/STACK.md`, `BLUEPRINT.md`, `CONTRIBUTING.md`, `doc/registry.md`, `doc/rate-limit.md`, `doc/qa/red-team-perea-*.md`, `doc/mentoria_2026-11-27_150057.md`, `doc/design/veredicto/*.md`, `doc/brand/final/README.md`

#### Qué cambió
- **Exportador de evidencia (`#18`, PR #48 + actualización SoA):** `evidence/export.py` genera `evidencia.zip` determinista con `soa_extract.html`, `incidentes.json` (Art. 33 LPDPPSO Qro), `verify_report.json`, `audit_logs/`, `testigo/checkpoints.jsonl`, `pentest_report.*` (integrado vía PR #61) y `manifest.json` SHA-256. En la auditoría pre-entrega se actualizó `SOA_CONTROLS` para reflejar como `Implementado` los controles ya activos en `main` (`A.5.3`, `A.5.14`, `A.5.15`, `A.5.17/A.8.5`, `A.8.16`, `A.8.20/A.8.22`, `A.8.24`, `A.8.26`).
- **Pitch y analítica (`#19`, PRs #46, #53, #59, #65):** Guion esqueleto en `doc/pitch.md` (v4.0) y cifras verificadas en `doc/pitch-analytics.md`; agregado recordatorio en `doc/pitch.md` para recortar a ≤395 palabras y consolidar con la presentación `/pitch` de Felipe.
- **Auditoría documental pre-entrega:** Sincronizados `WORKPLAN.md`, `web/STACK.md`, `BLUEPRINT.md` (layout real, `run_all.py`, llaves locales demo honestas), `CONTRIBUTING.md`, `doc/registry.md`, `doc/rate-limit.md` y `doc/brand/final/README.md`. Movidos `red-team-perea-*.md` de raíz a `doc/qa/` y sanitizadas rutas locales/notas internas en `doc/mentoria_2026-11-27_150057.md` y `doc/design/veredicto/`.

#### Cómo se probó
```bash
python doc/team/combinar.py
pytest -q tests/test_evidence.py
```

#### Pendiente
- Auditoría Legal & Compliance (actualizar `doc/qa/politica-legal-seudonimos.md`, verificar Arts. 12/19/33 y Anexo A).
- Consolidar y recortar `doc/pitch.md` junto con Felipe para alinear con `/pitch`.


## santiago

### Esqueleto funcional, plan de trabajo e issues asignados

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 16:00
- **Issue / PR:** #11–#26 / #27, #28
- **Archivos:** `common/`, `node/`, `hub/app.py`, `config/`, `data/seed.py`, `run_all.py`, `tests/`, `WORKPLAN.md`

#### Qué cambió
El flujo completo corre con `python run_all.py`: SEJUVE → Registro Civil / CEA / Finanzas → hub (SSE) → UI. El cifrado, las firmas, el mTLS y el registro firmado quedaron como stubs con su firma final de función, para que cada persona reemplace su pieza sin bloquear a nadie. Se crearon 16 issues con dueño (#11–#26). El hub pasó al puerto 8787, porque 8080 lo ocupa Open WebUI en el escritorio de Santiago.

#### Decisiones
- Contratos congelados en `common/schemas.py` con `extra="forbid"` y patrones estrictos (C30).
- "No encontrado" responde el mismo `false` que un predicado falso: no hay oráculo de existencia (C29).
- `req_hash` se calcula sobre el sobre, nunca sobre el texto en claro (C8); `subject_commit` amarra la respuesta al ciudadano (C20).
- Eventos al hub sin esperar respuesta: si el hub se cae, la verificación sigue (C7).
- `run_all.py` revisa los 9 puertos antes de arrancar.

#### Cómo se probó
```
pytest -q
python run_all.py
```
12 tests en verde. Con sockets reales: elegible → permitido, fuera de rango → `false`, ataque a Finanzas → `POLICY_NO_PURPOSE` registrado en las dos bitácoras, inyección en el CURP → 422, y 18 eventos SSE recibidos.

#### Evidencia ISO / ley
A.8.28 (validación de entradas), A.8.3 (BD de solo lectura), A.8.15 (bitácora encadenada), A.8.33 (datos sintéticos, CURPs `XX…`). Art. 19 LPDPPSO Qro: cada custodio recibe solo los campos de su predicado (`SUBJECT_FIELDS_NOT_ALLOWED`).

#### Para el pitch / Q&A
"Si preguntan por un CURP que no existe, el sistema responde lo mismo que si la persona no cumple: no se puede usar para averiguar quién está registrado."

#### Pendiente
Reemplazar los stubs: crypto (#11, #29), JWS (#12), registro firmado (#13), mTLS (#20).

### Compuerta Rust: PyO3 compila e importa en Windows

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 16:50
- **Issue / PR:** #29 / #30, #32
- **Archivos:** `WORKPLAN.md`, `BLUEPRINT.md` (C35, fila 21 de Q&A)

#### Qué cambió
Se decidió mover a Rust solo el núcleo criptográfico (`arco_core`), con la implementación en Python como referencia y respaldo. La compuerta de las 18:00 pasó a las 16:50.

#### Decisiones
- Solo el núcleo va en Rust: el código que toca llaves y texto en claro. Nodos, hub, UI y almacenamiento siguen en Python/JS; reescribirlos con ~15 h restantes era el riesgo más grande.
- Rust se compila en el escritorio de Santiago (acceso por Parsec) y la wheel `abi3` se distribuye por GitHub Release, así ninguna laptop necesita Rust ni Visual Studio.
- El pitch menciona Rust solo si llega a la demo (mismo criterio que lo post-cuántico, C6).

#### Cómo se probó
```
maturin build --release        # crate PyO3 0.23 con abi3-py312
pip install target/wheels/arco_gate-0.1.0-cp312-abi3-win_amd64.whl
python -I -c "import arco_gate; print(arco_gate.hello())"
```
Compiló en 12 s e importó en un venv limpio. Toolchain: rustup 1.29.3, rustc 1.100.1 (stable MSVC), maturin 1.16.

#### Evidencia ISO / ley
A.8.24 (uso de criptografía), A.8.28 (seguridad de memoria en el código que toca llaves).

#### Para el pitch / Q&A
"El código que toca las llaves está en Rust; lo demás, en Python. Las dos implementaciones comparten el mismo formato y se prueban una contra la otra."

#### Pendiente
Implementar `arco_core` (#29) después de la versión en Python (#11, #12). Compuerta de interoperabilidad a la 01:00.

### Cifrado real del sobre: X25519 + ML-KEM-768 + HKDF + AES-256-GCM

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 17:05
- **Issue / PR:** #11 / #38
- **Archivos:** `common/crypto.py`, `common/keys.py` (nuevo), `data/keys.py` (nuevo), `common/config.py`, `registry/app.py`, `registry/sign_config.py`, `registry/demo.py`, `registry/trust.py`, `node/app.py`, `node/client.py`, `run_all.py`, `requirements.txt`, `.gitignore`, `doc/registry.md`, `tests/test_crypto.py` (nuevo), `tests/conftest.py`, `tests/test_flow.py`, `tests/test_registry.py`

#### Qué cambió
El sobre entre nodos ya va cifrado. `seal` combina X25519 efímero y ML-KEM-768 (concatenación de los dos secretos), deriva la llave con HKDF-SHA256 y cifra con AES-256-GCM. El header (`v, alg, from, to, epk, kem_ct`) es el AAD y también va en el `info` de HKDF. Mismas firmas que el stub y mismos campos del `Envelope` congelado.
Cada nodo carga sus llaves privadas de `data/<nodo>/` y toma las públicas del otro nodo solo del registro firmado de Alondra (`config.snapshot()["nodes"]`). `python -m data.keys` genera las llaves y un registro firmado 2-de-3 para ellas en `data/authority/`; `run_all.py` lo corre si faltan.

#### Decisiones
- Go de ML-KEM a las 17:03. La prueba de orden de §2.Q4 da `key-first` con kyber-py 1.2.0 (ek 1184 B, dk 2400 B, ct 1088 B). Se fija `kyber-py==1.2.0` porque el orden de `encaps` cambió entre versiones (C5), y un test lo vuelve a comprobar.
- Llaves en bytes crudos (32 B, 32 B, 2400 B), no objetos de `cryptography`, para que la versión en Rust (#29) reciba exactamente lo mismo.
- Un solo tipo de error (`EnvelopeError`, subclase de `ValueError` como el stub) para cualquier fallo al abrir, así quien llama no puede distinguir qué revisión falló.
- Las llaves privadas del `config/global_config.yaml` incluido no están en Git (y su `kem_ek` era `null`), así que cada máquina genera su propia autoridad local en `data/authority/` con `demo_bundle` de Alondra. Las llaves privadas nunca salen de la máquina. Si esa carpeta existe, `common/config.py` y `registry/app.py` la usan en vez de `config/`. Se descartan las llaves de los firmantes; para renovar se corre `--force`.
- `demo_bundle` ahora genera las tres llaves de nodo (incluye `kem_ek`) y `registry.demo` las guarda con el formato de `data/<nodo>/`. `verify_document` rechaza un `kem_ek` que no mida 1184 B.
- El nodo revisa al arrancar que sus llaves coinciden con las publicadas en el registro y se detiene con un mensaje claro si no. Es mejor que fallar en la primera consulta de la demo.
- Llaves de nodo sin cifrar en disco, igual que `hmac.key` y `pki/out/`. En producción irían en un HSM.
- No se toca `jws.py` (va en #12) ni `common/schemas.py`.

#### Cómo se probó
```
python -m pytest -q
ruff check --select E9,F63,F7,F82,F401,F811 .
python run_all.py
curl -X POST http://127.0.0.1:8001/api/verify -H "Content-Type: application/json" -d '{"folio":"SEJ-2026-3f9a1c7e5b2d","curp":"XXAA050312HQTXXXA1","cuenta_cea":"100200300"}'
curl -X POST http://127.0.0.1:8001/api/demo/unauthorized -H "Content-Type: application/json" -d '{"folio":"SEJ-2026-3f9a1c7e5b2d","curp":"XXAA050312HQTXXXA1"}'
```
58 tests pasan y Ruff no marca nada. `tests/test_crypto.py` cubre ida y vuelta, ciphertext y nonce alterados, destinatario equivocado (otras llaves, otro `me`, `to` reescrito), cada campo del header alterado, solo la mitad X25519 o solo la mitad ML-KEM, sobres mal formados, `epk` de orden bajo y llaves de destinatario con largo incorrecto.
Con `run_all.py` (se detuvo antes el ARCO que ya corría en los puertos): las dos verificaciones dan 200 con `allow` de Registro Civil y CEA sobre mTLS, Finanzas niega con `POLICY_NO_PURPOSE` y ningún nodo registra incidentes del registro.

#### Evidencia ISO / ley
A.8.24 (uso de criptografía): `common/crypto.py` y `tests/test_crypto.py`. A.5.14 (transferencia de información): el CURP solo viaja dentro del sobre, el test revisa que no aparezca en el sobre.

#### Para el pitch / Q&A
"Cada consulta va cifrada de extremo a extremo con un esquema híbrido, X25519 más ML-KEM-768 (el estándar post-cuántico FIPS 203). Para leerla habría que romper los dos." Si preguntan: kyber-py es Python puro y no es de tiempo constante; por eso el núcleo pasa a Rust (#29).

#### Pendiente
- #12: firmas EdDSA reales (`jws.sign`/`verify` siguen en stub).
- #29: `arco_core` en Rust con las mismas funciones.
- Laptops: `pip install -r requirements.txt` para instalar `kyber-py` mientras haya Wi-Fi.
- Alondra: avisarle que `demo_bundle`, `registry.demo`, `config.py` y las fixtures de tests cambiaron (solo para cargar llaves de nodo).

### Firmas EdDSA reales en los JWS

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 17:12
- **Issue / PR:** #12 / #39
- **Archivos:** `common/jws.py`, `node/app.py`, `node/client.py`, `tests/test_jws.py` (nuevo), `tests/test_flow.py`

#### Qué cambió
`jws.sign`/`verify` ya firman con Ed25519 (JWS compacto, `alg: EdDSA`). La solicitud la firma el solicitante con su llave de `data/<nodo>/ed25519.key` y el custodio la verifica con la llave pública del remitente del sobre, tomada del registro firmado. La respuesta (allow o deny) va al revés. `check_request` y `subject_commit` no cambiaron.

#### Decisiones
- JWS escrito a mano con `cryptography` en vez de PyJWT. El header es fijo (`{"alg":"EdDSA","typ":"JWT"}`) y el payload es `canon(claims)`, así que el token sale idéntico byte por byte cada vez (Ed25519 es determinista). Eso permite que la versión en Rust (#29) se pruebe comparando strings. Un test comprueba que PyJWT acepta los tokens, para no salirse del estándar.
- `verify` solo acepta ese header exacto. Se descartan `alg: none`, HS256 con la llave pública como secreto y llaves o `kid` dentro del token. La llave siempre la elige quien verifica, por el `from` del sobre.
- El custodio revisa primero que el `from` del sobre exista en el registro (`UNKNOWN_NODE`), luego abre y verifica la firma con la llave de ese nodo (`BAD_SIGNATURE`), y luego que `iss == from`. Antes de este cambio un `from` desconocido caía como `BAD_SIGNATURE`.
- Se mantiene la firma `sign(claims, sk=None)` del stub, pero sin llave lanza error en lugar de producir un token sin firma.

#### Cómo se probó
```
python -m pytest -q
ruff check --select E9,F63,F7,F82,F401,F811 .
python run_all.py   # luego /api/verify y /api/demo/unauthorized con curl
```
76 tests pasan y Ruff no marca nada. `tests/test_jws.py` cubre ida y vuelta, determinismo, compatibilidad con PyJWT, payload alterado, llave equivocada, headers distintos (`none`, `HS256`, con `kid`, con otro orden), tokens mal formados (incluido el viejo `STUB-UNSIGNED.`), payload que no es objeto, una solicitud de SEJUVE firmada con la llave de CEA (el custodio responde 400 `BAD_SIGNATURE` y lo registra como incidente) y un nodo que no arranca si sus llaves no están en el registro.
En vivo: las aserciones de Registro Civil y CEA llegan como `eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9...`, Finanzas niega con `POLICY_NO_PURPOSE` y no hay incidentes en ningún nodo.

#### Evidencia ISO / ley
A.8.24 (uso de criptografía) y A.5.14 (transferencia de información): cada solicitud y cada respuesta llevan la firma del nodo que la emite. `tests/test_jws.py`.

#### Para el pitch / Q&A
"Cada respuesta va firmada por la dependencia que la emite. SEJUVE guarda esa firma en el expediente y cualquiera puede comprobar después que el 'sí' vino de Registro Civil, sin tener que preguntarle otra vez."

#### Pendiente
- #29: `arco_core` en Rust con `sign`/`verify` que produzcan el mismo token.
- Perea (#17): la bitácora puede firmar con la misma llave `data/<nodo>/ed25519.key` (`Node.keys.ed25519`) y verificar con `ed25519_vk` del registro.

### arco_core: núcleo criptográfico en Rust, interoperable con Python

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 17:16
- **Issue / PR:** #29 / #40
- **Archivos:** `arco_core/` (nuevo: `Cargo.toml`, `Cargo.lock`, `pyproject.toml`, `src/core.rs`, `src/python.rs`, `src/lib.rs`, `tests/interop.rs`, `tests/make_vectors.py`, `tests/vectors.json`, `README.md`), `common/native.py` (nuevo), `common/crypto.py`, `common/jws.py`, `run_all.py`, `.github/workflows/ci.yml`, `.gitignore`, `tests/test_arco_core.py` (nuevo)

#### Qué cambió
`seal`, `open_`, `sign`, `verify`, `envelope_hash`, `subject_commit` y la generación de llaves existen ahora en Rust (`arco_core`, PyO3). `common/native.py` intenta `import arco_core` y, si no está, `crypto.py` y `jws.py` siguen con la versión en Python, que queda como referencia (`_seal_py`, `_open_py`, `_sign_py`, `_verify_py`). Nadie más cambia código: las firmas de función son las mismas. `run_all.py` imprime qué núcleo usa.

#### Decisiones
- Crates de RustCrypto/dalek: `x25519-dalek` 2, `ed25519-dalek` 2, `ml-kem` 0.2.3, `hkdf`, `hmac`, `sha2`, `aes-gcm` 0.10. `ml-kem` usa el mismo formato de llaves que kyber-py (ek 1184 B, dk 2400 B), así que las llaves de `data/<nodo>/` sirven para los dos.
- El JSON canónico de claims y sujetos se queda en Python (`canon`); Rust recibe bytes. Replicar `json.dumps` de Python para cualquier dict era el riesgo más grande de que los dos lados difirieran. El único JSON que arma Rust es el header del sobre (seis campos, `serde_json` con llaves ordenadas), y un test con nombres no ASCII (`querétaro`, `nodo-ñ`) comprueba que da los mismos bytes.
- PyO3 solo con el feature `python`, que activa maturin. Así `cargo test` corre sin Python y el CI lo usa tal cual.
- Python genera `vectors.json` (llaves de prueba desechables, ningún nodo las usa) y `cargo test` los abre y verifica. Es la dirección Python → Rust sin Python instalado; la otra dirección y ambas en vivo van en `tests/test_arco_core.py`.
- `open_` en Rust rechaza `v=True`: en Python `True == 1`, pero `canon(True)` da `true` y el AAD no coincide, así que tampoco abre.
- Se libera el GIL mientras se cifra y se hace el encapsulamiento.
- `verify_strict` de ed25519-dalek: más estricto que OpenSSL con llaves y firmas no canónicas; con tokens honestos da lo mismo.
- `ARCO_PURE_PYTHON=1` fuerza Python, para comparar y como respaldo en la demo.
- El primer CI falló: sin la wheel, `import arco_core` encuentra la carpeta `arco_core/` del repo y la importa como paquete vacío (namespace), así que el respaldo nunca se activaba. En el escritorio no se veía porque la wheel instalada tiene prioridad. `common/native.py` y `tests/test_arco_core.py` ahora revisan que el módulo tenga `seal`. Probado desinstalando la wheel: backend `python`, 76 pasan y la interop se salta; con la wheel, 105 pasan.

#### Cómo se probó
```
cd arco_core; cargo test                       # 6 pasan (vectores de Python, alteraciones, ida y vuelta)
maturin build --release                        # 12 s, arco_core-0.1.0-cp312-abi3-win_amd64.whl
pip install --force-reinstall target/wheels/arco_core-0.1.0-cp312-abi3-win_amd64.whl
python -m pytest -q                            # 105 pasan con Rust
$env:ARCO_PURE_PYTHON=1; python -m pytest -q   # 105 pasan (el flujo usa Python; las de interop llaman a arco_core directo)
python run_all.py                              # /api/verify y /api/demo/unauthorized con curl
```
`tests/test_arco_core.py` (29): Rust sella y Python abre, Python sella y Rust abre (con llaves de los dos lados), tokens idénticos byte por byte, los dos verificadores rechazan los mismos tokens alterados, los dos rechazan las mismas alteraciones del sobre, hashes iguales.
En vivo con Rust: Registro Civil y CEA responden `allow`, Finanzas niega con `POLICY_NO_PURPOSE`, sin incidentes.
Velocidad (50 repeticiones, seal + open de 300 B): Python 6.09 ms, Rust 0.14 ms.

#### Evidencia ISO / ley
A.8.24 (uso de criptografía) y A.8.28 (codificación segura): el código que toca llaves y texto en claro está en Rust, con implementaciones de RustCrypto y comparado contra la versión en Python en cada CI.

#### Para el pitch / Q&A
"El núcleo criptográfico está en Rust: seguridad de memoria e implementaciones de tiempo constante. La versión en Python sigue como referencia y en cada cambio se prueban una contra la otra." Solo decirlo si la wheel está instalada en la laptop de la demo (`run_all.py` lo imprime).

#### Pendiente
- Wheel publicada en el [Release `arco_core-v0.1.0`](https://github.com/LEIA-qro/hackaton-cripto-2026/releases/tag/arco_core-v0.1.0), compilada desde el commit fusionado `69c351e` (SHA-256 `5eacfb11…78f2e`). Falta instalarla en las laptops y copiarla a la USB.
- Compuerta de la 01:00: la interoperabilidad ya pasa (17:18). Falta comprobar la wheel en la laptop de presentación.
- *Should:* `verify_chain` de la bitácora en Rust, cuando Perea cierre el formato (#17).

### La web compilada llega a las laptops sin Node

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 17:25
- **Issue / PR:** — / (este PR)
- **Archivos:** `.github/workflows/ci.yml`, `run_all.py`, `WORKPLAN.md`

#### Qué cambió
En cada merge a `main`, el CI compila `web/` (Next.js, `output: "export"`) y publica `web/out/` en la rama `web-build`. Si `web/out/` no existe, `run_all.py` la baja con `git fetch` + `git archive`. `python run_all.py --web` fuerza la actualización.

#### Decisiones
- Rama `web-build` y no un artifact de Actions ni un Release: el repo es privado y las laptops ya tienen credenciales de git; así no hace falta `gh` ni un token.
- `git archive` a zip y se extrae con Python, sin `--work-tree checkout`, para no ensuciar el índice del repo.
- Si `web/out/` ya existe, no se toca, así Felipe sigue usando su build local.

#### Cómo se probó
```
pytest -q
ruff check --select E9,F63,F7,F82,F401,F811 .
```
24 tests en verde, YAML del CI válido. Sin red o sin la rama, `run_all.py` avisa y arranca igual. La descarga real se prueba en cuanto el CI cree la rama.

#### Evidencia ISO / ley
A.8.32 gestión de cambios: la web que se presenta sale de un build del CI sobre `main`, no de la máquina de alguien.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
Que la laptop de presentación corra `python run_all.py --web` con red antes del freeze, para quedarse con la última versión.

### Versiones fijas iguales al CI + entorno .venv

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 17:45
- **Issue / PR:** — / (este PR)
- **Archivos:** `requirements.txt`, `WORKPLAN.md`, `AGENTS.md`

#### Qué cambió
`requirements.txt` fija las versiones exactas que instala y prueba el CI (fastapi 0.165.0, starlette 1.10.0, uvicorn 0.54.0, httpx 0.29.0, pydantic 2.14.4, cryptography 50.0.2, pyjwt 2.15.1, kyber-py 1.2.0, PyYAML 6.0.4, pytest 9.2.0). Se instala en un `.venv` del repo, no en el Python global.

#### Decisiones
- Con solo versiones mínimas, cada laptop instalaba algo distinto. En el escritorio, con versiones viejas (fastapi 0.135, starlette 1.2.1, httpx 0.28.1), fallaba `test_proxy_keeps_decoded_reserved_characters_inside_the_path`: un `?` decodificado en la ruta se escapaba a la query del upstream.
- `.venv` en vez del Python global: instalar las versiones fijas en global rompió los requisitos de Open WebUI en el escritorio. Se restauraron sus versiones y `pip check` quedó limpio.

#### Cómo se probó
```
.venv\Scripts\python -m pip install -r requirements.txt arco_core-0.1.0-cp312-abi3-win_amd64.whl
.venv\Scripts\python -m pytest -q
pip check
```
133 tests en verde en el `.venv` (antes: 1 falla con las versiones viejas). `pip check` global: "No broken requirements found".

#### Evidencia ISO / ley
A.8.32 gestión de cambios y A.8.9 gestión de la configuración: lo que corre en la demo es exactamente lo que probó el CI.

#### Para el pitch / Q&A
No aplica.

#### Pendiente
Cada laptop: crear el `.venv` e instalar (WORKPLAN, "Arrancar"). Las sesiones de agente en el escritorio deben usar `.venv\Scripts\python`.

### Prueba integral con todo mergeado + `run_all.py --reset`

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 18:30
- **Issue / PR:** — / (este PR)
- **Archivos:** `run_all.py`, `tests/test_run_all_reset.py`, `WORKPLAN.md`

#### Qué cambió
`python run_all.py --reset` borra todo lo generado en `data/` (llaves, bitácoras, testigo, registro firmado, BDs sintéticas, zips de evidencia) y `pki/out/`. Nunca borra el código que git rastrea en `data/` (`seed.py`, `keys.py`, `__init__.py`). Corre después del chequeo de puertos, así nada de ARCO tiene archivos abiertos.

#### Decisiones
- En la prueba integral, el verificador marcó `BREAK at seq 1 (MISSING_SIGNATURE)` en los 4 nodos por bitácoras viejas, de antes de que existiera la bitácora firmada. Con datos limpios, todo OK. Cualquier laptop que haya corrido ARCO antes tiene el mismo problema, de ahí el flag.
- Los nombres que se protegen salen de `git ls-files`, no de una lista fija, para que no se borre código nuevo que se agregue a `data/`.

#### Cómo se probó
```
.venv\Scripts\python -m pytest -q          # 157 passed
.venv\Scripts\python run_all.py --reset
.venv\Scripts\python verify.py
```
Prueba integral (18:15): flujo elegible permitido con cripto híbrida real; un cliente sin certificado no conecta a los peer (mTLS); cabeceras CSP/nosniff/DENY/no-referrer; Finanzas → `POLICY_NO_PURPOSE`; al alterar una fila de `finanzas/audit.db`, el verificador da `HASH_MISMATCH` + conciliación FAIL + checkpoint FAIL; `evidencia.zip` se genera. Después de `--reset`, el verificador da todo OK.

#### Evidencia ISO / ley
A.8.15 (la bitácora detecta la alteración), A.8.29 (prueba integral documentada).

#### Para el pitch / Q&A
"Alteramos una fila de la bitácora de Finanzas para cambiar 'rechazado' por 'permitido', y el verificador lo detectó tres veces: el hash, la bitácora de SEJUVE y el testigo."

#### Pendiente
`pentest_report` (#22, Pasaye) todavía no entra al zip de evidencia.

### Revisión de #60 (ataques) + `pentest_report` dentro de `evidencia.zip`

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 19:15
- **Issue / PR:** #22 / #60 (Pasaye), (este PR)
- **Archivos:** `evidence/export.py`, `tests/test_evidence.py`

#### Qué cambió
Revisé y corrí los ataques de Pasaye (#60) sobre datos limpios. `evidencia.zip` ahora incluye `pentest_report.json` y `.html` cuando existen, con su SHA-256 en el manifiesto. En el SoA, A.8.29 pasa de "Planificado" a "Implementado".

#### Decisiones
- El docstring de `attacks/run.py` decía que `export.py` empacaba el reporte, pero no lo hacía; sin esto, la pregunta del mentor ("¿dónde están las evidencias?") se quedaba sin el reporte de ataques.
- Si no hay reporte, el zip se genera igual (test incluido).

#### Cómo se probó
```
.venv\Scripts\python run_all.py --reset
.venv\Scripts\python -m attacks.run --user pentest      # cuenta de prueba con TOTP
.venv\Scripts\python -m evidence.export
.venv\Scripts\python -m pytest -q                        # 186 passed
```
5/5 ataques con el resultado esperado: Finanzas `POLICY_NO_PURPOSE` en las dos bitácoras; replay → `REPLAY`; alteración de bitácora → `HASH_MISMATCH` / `INVALID_SIGNATURE`; sin cert / autofirmado cortados en TLS, revocado → `CONFIG_NODE_REVOKED` / `UNKNOWN_NODE`; enumeración uniforme y luego `429 RATE_LIMIT`. El reporte no tiene ningún CURP.

#### Evidencia ISO / ley
A.8.29 (pruebas de seguridad), A.5.28 (recolección de evidencia), art. 33 LPDPPSO Qro.

#### Para el pitch / Q&A
"¿Dónde están las evidencias de que lo probaron?" → abrir `pentest_report.html` dentro de `evidencia.zip`: cinco ataques, cada uno con lo esperado, lo observado y la entrada de bitácora que lo registró.

#### Pendiente
Correr los ataques con una cuenta aparte (`pentest`), no con la del funcionario de la demo: la enumeración agota su cuota durante ~1 h.

### Prueba de login inestable en CI

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-27 21:35, Querétaro.
- **Issue / PR:** sin issue; CI de main en rojo tras #73.
- **Archivos:** `tests/test_auth.py`

#### Qué cambió
`test_real_sessions_enforce_roles_and_identity` congela el reloj de `Auth` y genera el TOTP con `.at(t)`.

#### Decisiones
- El CI de main falló en un PR que solo tocaba la web (#73): `KeyError: 'access_token'` en un caso de esa prueba.
- La prueba usaba el reloj real: generaba el código TOTP, hacía dos logins con Argon2 y luego el bueno. Si en medio caía un cambio de ventana de 30 s, el código ya no valía.
- Se arregla la prueba, no `node/auth.py`. Aceptar una ventana de tolerancia (`valid_window=1`) es decisión de Alondra.

#### Cómo se probó
`.venv\Scripts\python -m pytest -q tests/test_auth.py` 5 veces: 9 pasan siempre. Suite completa: 221 pasan.

#### Pendiente
- Proponer a Alondra `valid_window=1` en el login: en el escenario, un código tecleado al final de su ventana falla.

### Revisión de calidad del protocolo (#13–#16): 4 fallos confirmados y arreglados

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-28 02:05
- **Issue / PR:** Refs #13 #14 #15 #16 / rama `protocol/revision-13-16`
- **Archivos:** `node/expedientes.py`, `node/app.py`, `registry/trust.py`, `tests/test_revision_13_16.py`

#### Qué cambió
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

#### Sospechas (no confirmadas con prueba o fuera de alcance; no se tocaron)
| # | Dónde | Qué | Gravedad |
|---|---|---|---|
| S1 | `node/app.py` `/api/demo/unauthorized` | Existe aunque `ARCO_DEMO_MODE` esté apagado. No da permisos de más (exige `operador_tramite` y el custodio niega), pero en producción no debería existir. Ponerle una compuerta rompería la demo y attacks/. | baja |
| S2 | `node/auth.py` tabla `attempts` | Se agrega una fila por cada usuario inexistente y nunca se borra (solo al entrar bien). Crece sin límite. | baja |
| S3 | `node/app.py` consulta del par | `policy_id` y `officer_ref` de un nodo par autenticado entran crudos a la bitácora; un nodo malicioso con llave firmada podría meter una CURP ahí. | baja |
| S4 | `node/client.py` | Si el custodio responde mal (sin `status`, firma inválida, 400), la API local da 500 sin registrar incidente. No filtra detalles: Starlette responde "Internal Server Error". | baja |
| S5 | `common/util.py` `ub64` | Acepta base64 no canónico (ignora caracteres fuera del alfabeto). No afecta al quórum. | baja |
| S6 | API local `/docs`, `/openapi.json` | Sin sesión. Solo en 127.0.0.1 y el hub no los reenvía. | baja |

#### Revisado sin hallazgo
- #13: cuenta firmantes distintos y solo de `trust_roots`; firma y verifica `DOMAIN + canon(config)`; rechaza versión menor (`CONFIG_ROLLBACK`) y misma versión distinta (`CONFIG_EQUIVOCATION`); la caché se verifica al arrancar y cada `snapshot()`; un registro vencido o inválido da 503.
- #14: el límite usa `actor["officer_ref"]` de la sesión (el `officer_ref` del cuerpo se ignora); ventana móvil exacta y Retry-After correcto; candado en `consume`; las alertas no llevan CURP ni seudónimo.
- #15: `BEGIN IMMEDIATE` serializa la primera liga; folio cerrado → `FOLIO_MISSING`; aserciones solo con `INSERT` (PK `tx_id`); un error de SQLite da 503.
- #16: los 7 endpoints de `/api/*` piden sesión (prueba que enumera las rutas), con el rol correcto; el bloqueo aplica a usuarios inexistentes; el TOTP no se reusa (`last_step`); las sesiones vencen a los 1800 s y el logout revoca; el token solo se guarda como SHA-256; `ARCO_DEMO_MODE` solo pone la etiqueta; el hub manda Authorization solo a `local_url('sejuve')`.

#### Cómo se probó
```
.venv\Scripts\python -m pytest -q tests/test_revision_13_16.py   # con node/app.py y trust.py de main
```
4 fallos antes (H1, H2 ×2, H4); H3 falló antes de tocar `trust.py` ("DID NOT RAISE ConfigError").
```
.venv\Scripts\python -m pytest -q
.venv\Scripts\python -m ruff check --select E9,F63,F7,F82,F401,F811 .
```
166 passed, 1 skipped. Ruff: All checks passed!

#### Evidencia ISO / ley
A.8.3 y C15 (folio = un ciudadano, H1); A.8.15 y A.8.16 (bitácora y alertas sin datos personales, H2); A.5.15 (quórum 2-de-3, H3); A.8.5 (login sin repetir credenciales, H4). LPDPPSO-Qro art. 19 (minimización).

#### Para el pitch / Q&A
"Un folio queda ligado a la persona y a su cuenta de agua: no sirve para ir probando otras cuentas."

#### Pendiente
- Sospechas S1–S6, si da tiempo después del feature freeze. S1 le toca a quien maneje la demo; S3 y S4 a protocolo (Alondra).
- Felipe (PR #62): el 422 ya no trae `input`; si la UI lo mostraba, que use `loc` y `msg`.
