# Plan de trabajo: ARCO

Viernes 27 nov, 16:00 → freeze sábado 08:00. Cada tarea es un issue con dueño. Diseño completo en [BLUEPRINT.md](BLUEPRINT.md).

## Arrancar

Clonar (Santiago lo tiene en `D:\Github`; cada quien puede usar su propia carpeta):
```powershell
New-Item -ItemType Directory -Force D:\Github; cd D:\Github
```
```powershell
git clone https://github.com/LEIA-qro/hackaton-cripto-2026.git; cd hackaton-cripto-2026
```
```powershell
git config core.hooksPath .githooks
```
Instalar en un entorno virtual (`.venv`, ya está en `.gitignore`). `requirements.txt` fija las versiones exactas que prueba el CI; en un entorno propio no chocan con otros programas de Python que tengas (por ejemplo Open WebUI):
Necesita **Python 3.12** (con 3.10 o 3.11 falla; `run_all.py` lo revisa al arrancar). Si no lo tienes: `winget install Python.Python.3.12`.
```powershell
py -3.12 -m venv .venv
```
```powershell
.venv\Scripts\python -m pip install -r requirements.txt
```
Opcional, el núcleo en Rust: bajar `arco_core-0.1.0-cp312-abi3-win_amd64.whl` del [release `arco_core-v0.1.0`](https://github.com/LEIA-qro/hackaton-cripto-2026/releases/tag/arco_core-v0.1.0) e instalarlo igual (`.venv\Scripts\python -m pip install <archivo>.whl`). Sin él, todo usa la versión en Python.

Correr:
```powershell
.venv\Scripts\python run_all.py
```
Abre http://127.0.0.1:8787. La interfaz (`web/out/`) la compila el CI en cada merge a `main` y `run_all.py` la baja sola de la rama `web-build` si no la tienes; no hace falta Node. Para bajar la versión más nueva: `.venv\Scripts\python run_all.py --web`. Felipe, que compila localmente, no se ve afectado: si `web/out/` existe, se usa la suya.

**Antes de cada demo y de cada ensayo:** `.venv\Scripts\python run_all.py --reset --cuentas`. Borra lo generado (llaves, bitácoras, testigo, registro firmado, CA, datos sintéticos, cuentas) y arranca limpio. Las bitácoras de versiones anteriores no verifican (`MISSING_SIGNATURE`) y el verificador mostraría BREAK frente a los jueces. `--cuentas` crea una cuenta de prueba por rol (`operador`, `supervisor`, `dpo`, `admin`, más `pentest` para los ataques) en cada nodo, con contraseña y TOTP aleatorios en `data/<nodo>/credenciales-demo.json`. Las de SEJUVE son las del hub. Para el TOTP, agrega `totp_secret` a una app de autenticación o calcúlalo con `pyotp`. Un mismo código no entra dos veces en su ventana de 30 s. Los solicitantes de la demo, uno por resultado, están en [doc/demo-personas.md](doc/demo-personas.md).

**CAPTCHA (#91):** el login de `/acceso` y la identificación de `/mis-datos` piden un CAPTCHA del propio nodo, sin internet. Los scripts que inician sesión solos (`python -m attacks.run --user …`) no lo resuelven: para correrlos, arranca la demo con la exención local solo para ese comando: `cmd /c "set ARCO_CAPTCHA_AUTOMATION=1&& .venv\Scripts\python run_all.py"` (en macOS/Linux, `ARCO_CAPTCHA_AUTOMATION=1 python run_all.py`). **No la dejes puesta en la terminal**: con `$env:ARCO_CAPTCHA_AUTOMATION=1` se queda hasta cerrarla y el siguiente `run_all.py` arranca exento (si te pasó: `Remove-Item Env:ARCO_CAPTCHA_AUTOMATION`). `run_all.py` avisa cuando está prendida. La web sigue pidiendo CAPTCHA aunque la exención esté prendida. El CAPTCHA es fricción contra bots baratos: un OCR lee la imagen, un bot responde la pregunta de texto y cinco CAPTCHA resueltos bastan para bloquear 5 min la cuenta de otra persona. En el servidor, el contenedor necesita `ARCO_TRUSTED_PROXIES=127.0.0.1` para contar a cada visitante por su IP (ver `doc/qa/captcha-modelo-amenaza.md`). Prueba de punta a punta: `node tests/e2e/captcha/run.mjs` (ver su README).

Tests:
```powershell
.venv\Scripts\python -m pytest -q
```

El esqueleto ya corre el flujo completo: SEJUVE → Registro Civil / CEA / Finanzas → hub → UI. Cada quien reemplaza su pieza sin bloquear a los demás. **No cambien las firmas de las funciones stub ni `common/schemas.py` sin avisar.**

## Rust: solo el núcleo criptográfico

**Sí va Rust, pero solo donde suma:** el núcleo criptográfico (`arco_core`, [#29](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/29)). Ahí da seguridad de memoria e implementaciones de tiempo constante; `kyber-py` es Python puro y no lo es. Python lo llama con PyO3 y las **mismas firmas de función**, así que nadie más tiene que cambiar su código.

| En Rust (`arco_core/`) | Sigue en Python / JS |
|---|---|
| `seal` / `open_`: X25519 + ML-KEM-768 + HKDF + AES-256-GCM | Nodos, predicados, políticas, rechazos |
| `sign` / `verify`: JWS EdDSA | Hub, SSE, proxy |
| `subject_commit`, `envelope_hash` | UI |
| *Should:* `verify_chain` de la bitácora | Bitácora en SQLite, `verify.py`, evidencia |

**Por qué no todo en Rust:** quedan unas 15 horas hasta el freeze, el equipo es más fuerte en Python y el esqueleto en Python ya funciona. Reescribir los servidores web en Rust (axum + rustls + serde) duplicaría la lógica y es la forma más segura de llegar sin demo. Además `cargo` baja dependencias de crates.io y el Wi-Fi del recinto no es confiable.

**Reglas:**
1. **Python primero.** #11 y #12 (≈1 h con `cryptography`) se hacen antes que Rust: son la referencia de los tests de interoperabilidad y el respaldo.
2. **Compuerta a las 18:00: ✅ pasada (16:50).** En el escritorio de Santiago, una wheel PyO3 `abi3` (Python ≥ 3.12, Windows) compiló en 12 s y se importó en un entorno limpio.
3. **Compuerta a la 01:00 (M2):** si los tests de interoperabilidad Rust ↔ Python no pasan, la demo usa Python.
4. `common/crypto.py` y `common/jws.py` intentan `import arco_core` y, si no está, usan Python. Por eso solo Santiago necesita instalar Rust: los demás pueden instalar la wheel o usar el respaldo.
6. **Rust se compila en el escritorio de Santiago, no en las laptops.** Santiago programa en su escritorio por Parsec, que depende del Wi-Fi del recinto. La wheel (`maturin build --release`, `cp312-abi3-win_amd64`) se sube como asset de un GitHub Release y las laptops la instalan desde ahí. Ninguna laptop necesita Rust ni Visual Studio.
5. **El pitch dice "núcleo criptográfico en Rust" solo si llega a la demo**, igual que lo post-cuántico (C6).

## Qué es real y qué es stub

| Pieza | Archivo | Estado | Dueño |
|---|---|---|---|
| Contratos (schemas, validación estricta) | `common/schemas.py` | ✅ real, **congelado** | Alondra |
| Cifrado del sobre | `common/crypto.py` | ✅ X25519 + ML-KEM-768 + HKDF + AES-256-GCM (#11); en Rust si está la wheel (#29) | Santiago |
| Firmas JWS | `common/jws.py` `sign`/`verify` | ✅ EdDSA (#12); en Rust si está la wheel (#29) | Santiago |
| Chequeos de claims + `subject_commit` | `common/jws.py` | ✅ real (C13, C20) | Santiago |
| `req_hash` sobre el sobre | `common/crypto.py` | ✅ real (C8) | Santiago |
| Registro y políticas | `registry/`, `config/global_config.yaml` | ✅ firma 2-de-3 y caché verificada (#13) | Alondra |
| Límite por funcionario + alertas | `node/ratelimit.py`, `node/alerts.py` | ✅ 30/h en demo; identidad obtenida de la sesión; alertas deterministas (#14, #16) | Alondra |
| Expedientes y aserciones | `node/expedientes.py`, `node/client.py` | ✅ folio ligado a ciudadano y cuenta CEA; archivo de aserción + salt; validación de vigencia y propósito (#15, #64, #70) | Alondra |
| Login MFA y permisos | `node/auth.py`, `node/app.py` | ✅ contraseña + TOTP, roles y bloqueo de 5 min tras 5 fallos; incidentes de login exportables (#16, #68) | Alondra |
| CAPTCHA autoalojado | `node/captcha.py`, `web/src/components/captcha/` | ✅ en `/acceso` y en `/mis-datos`, validado en el nodo, sin servicios externos; reto de imágenes (cuadrícula de 3 × 3, "Selecciona todas las imágenes con …", 2 a 4 correctas, sin tolerancia: 1/246 a ciegas) con casillas PNG dibujadas en el nodo para cada desafío; desafíos de 2 min y de un solo uso; límites y pendientes por cliente; alternativa de texto con límite más estricto. Es fricción, no un control fuerte: un modelo de visión reconoce los objetos y no impide bloquear la cuenta de otro. El control principal sigue siendo MFA + bloqueo. El pase del rastreador no lo consume nadie hasta #26 (#91) | Felipe |
| Predicados sobre BD de solo lectura | `node/predicates.py` | ✅ real, sin oráculo de existencia | Alondra |
| Rechazos, anti-replay | `node/app.py` | ✅ real | Alondra |
| Bitácora encadenada + verificador + evidencia | `common/audit.py`, `verify.py`, `evidence/export.py` | ✅ cadena + firma Ed25519 + conciliación + `evidencia.zip` (#17, #18) | Perea |
| Transporte entre nodos | `pki/`, `node/peers.py`, `node/main.py` | ✅ mTLS con CA local (#20) | Diego Pasaye |
| Cabeceras de seguridad | `common/headers.py` | ✅ middleware activo (#21) | Diego Pasaye |
| Hub (SSE + proxy) | `hub/app.py` | ✅ real | Felipe |
| UI | `web/` (ver `web/STACK.md`; compilar con `npm run build`) | ✅ pantallas integradas (`/`, `/acceso`, `/panel/*`, `/mis-datos`, `/auditoria`); `/pitch` en preparación | Felipe |
| Datos sintéticos | `data/seed.py` | ✅ real (CURPs `XX…`) | todos |

## Tareas

### Antes del freeze (08:00 del sábado)
Estado revisado el 28 nov a las 00:50 contra `main` @ c8de4de. Cada issue abierto tiene un comentario con lo que le falta.
- [ ] [#113](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/113) KEY-01 (llaves 0600) y UNS-02 (comprobante con la aserción firmada y sus horas reales) ya están en `main` ([#123](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/123)). Falta:
  - El PR de la suite de Pasaye (`rob/crypto-bypass-113`). Antes hay que invertir sus dos pruebas que dan KEY-01 y UNS-02 por vulnerables.
  - Abrir "Ver comprobante" en la web y mirarlo en pantalla.
  - En `/pitch`, el "· vence" del comprobante (`expiresAt` en `siFirmado`).
- [ ] [#102](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/102) Recortar `doc/pitch.md` a ≤395 palabras (hoy ~540) y elegir la versión final de `/pitch`
- [ ] [#23](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/23) Video de respaldo después del último merge de la web, laptop de repuesto probada y USB con wheelhouse y web compilada
- [ ] Pulidos menores que quedan: [#93](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/93) (filas por folio en Mis trámites, folio parcial en ⌘K), [#94](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/94) (menú de la portada a 375 px) y [#95](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/95) (`__` en el fundamento de las políticas firmadas)
- [ ] Último paso, antes de entregar: `python doc/team/combinar.py` para regenerar `doc/COMPILADO.md`
- [ ] Antes de cada ensayo: `.venv\Scripts\python run_all.py --reset --cuentas`

### Santiago, DS1 (crypto)
- [x] `rustup` 1.29.3, `rustc` 1.100.1 (stable MSVC) y `maturin` 1.16 instalados en el escritorio
- [x] Repo clonado en la laptop (`D:\Github`) con `.venv` y `requirements.txt`
- [x] Datos sintéticos con la forma del Censo 2020, CURP con las reglas de SEGOB y cuentas de prueba por rol ([#92](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/92), [#105](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/105))
- [x] **17:00 go/no-go ML-KEM: go (17:03).** [#11](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/11) Cifrado real del sobre en Python
- [x] [#12](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/12) Firmas EdDSA reales en Python
- [x] **Compuerta Rust de las 18:00: pasada.**
- [x] [#29](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/29) `arco_core` en Rust con PyO3, interoperable con Python. Compuerta de la 01:00 pasada a las 17:18; wheel en el [Release](https://github.com/LEIA-qro/hackaton-cripto-2026/releases/tag/arco_core-v0.1.0)

### Alondra, protocolo (ITC)
- [x] [#13](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/13) Registro + `global_config` firmado 2-de-3
- [x] [#14](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/14) Rate limit por funcionario + alertas
- [x] *Should:* [#15](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/15) `expedientes_activos`, folio ligado a ciudadano/cuenta CEA y archivo de aserciones; validación reforzada en [#70](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/70).
- [x] *Should:* [#16](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/16) Login TOTP, roles y bloqueo; incidentes de login exportables en [#68](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/68).

### Diego Perea, DS3 (auditoría, cumplimiento y pitch)
- [x] [#17](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/17) Bitácora firmada + `verify.py` con conciliación
- [x] [#18](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/18) `evidencia.zip`
- [ ] [#19](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/19) Pitch cronometrado y ensayos (guion v2 en `doc/pitch.md`; ensayos pendientes)
- [x] Analítica y cifras con las que abre el pitch (con fuente, `doc/pitch-analytics.md`). La presentación en sí la arma Felipe dentro de la web

### Diego Pasaye, robótica / sistemas
- [x] [#20](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/20) PKI + mTLS
- [x] [#21](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/21) Cabeceras de seguridad
- [x] [#22](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/22) Scripts de ataque + `pentest_report` (`attacks/`, integrado en `evidencia.zip` vía PR #61)
- [x] [#97](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/97) Pentest del despliegue: `/events` con sesión y CSP sin `'unsafe-inline'` ([#110](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/110)); suite pública y autenticada local ([#120](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/120))
- [ ] [#113](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/113) Pentest de llaves, canales sin firma y bypass de cifrado: los 2 hallazgos están arreglados ([#123](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/123)); falta el PR de la suite
- [ ] *Should:* [#23](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/23) Video de respaldo + laptop de repuesto

### Felipe, UI
- [ ] Página de inicio (✅ integrada en `/`) y **presentación del pitch dentro de la web** (`/pitch` abre el laboratorio de escenas, [#115](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/115); falta la versión final, [#102](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/102)). Las cifras y el análisis con que abre el pitch los entrega Diego Perea; ver `web/STACK.md`
- [x] [#24](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/24) Visualizador de red (`/panel/red` y portada)
- [x] [#25](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/25) Pantalla del funcionario + Modo demo (`/panel/verificar`, `/panel/ataques`, `/panel/demo`)
- [x] [#91](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/91) CAPTCHA autoalojado en `/acceso` y `/mis-datos` ([#114](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/114), [#125](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/125))

### Después de la entrega (etiqueta `post-entrega`)
Quedan documentados; en el pitch se dicen como "en producción".
- [#26](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/26) Backend del rastreador ciudadano. La UI `/mis-datos` ya existe en simulación
- [#76](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/76) Qué ve cada rol de "qué datos se consultaron". La parte del titular quedó en [#86](https://github.com/LEIA-qro/hackaton-cripto-2026/pull/86)
- Firma del manifiesto de `evidencia.zip` con un ancla externa (#113, EVD-02 / EVD-03)
- Límite de consultas también en el custodio (`/v1/query`; discrepancia D14 de `doc/qa/politica-legal-seudonimos.md`)
- Nodo de la JAPAM para San Juan del Río (C24), IdP estatal en lugar de las cuentas locales, HSM / almacén de llaves del sistema

## Horario

| Hora | Meta |
|---|---|
| **17:00** | Go/no-go de ML-KEM (Santiago). Cada quien con su primer PR abierto |
| **18:00** | ~~Compuerta Rust~~ ✅ pasada a las 16:50 en el escritorio de Santiago |
| **21:00** | **M1:** cifrado + firmas reales **en Python**, mTLS, bitácora firmada, UI v1 con el mapa |
| **01:00** | **M2:** todo el Must: 2-de-3, rate limit, verify + conciliación, evidencia.zip, ataques, cabeceras. La demo de 3 minutos corre dos veces seguidas sin fallar. `arco_core` en Rust pasa interoperabilidad, o la demo queda en Python |
| 01:00–05:00 | Turnos de sueño (3–4 h cada quien; Perea duerme 5 h por el pitch). Should solo si M2 está verde |
| 05:00–08:00 | Pulir, grabar el video de respaldo |
| **08:00** | **Feature freeze.** Solo ramas `fix/` |
| 08:00–12:00 | Ensayos del pitch (10+), Q&A, prueba en la laptop de presentación |

## Parsec: la demo corre en las laptops, no en el escritorio

Santiago programa en su escritorio de casa por Parsec. Eso está bien para trabajar, pero **depende del Wi-Fi del recinto**: si se cae la red, se pierde el acceso al escritorio y a todo lo que solo esté ahí.

- Todo se sube a GitHub en cuanto funciona. Nada importante vive solo en el escritorio.
- La laptop de presentación y la de repuesto tienen su propio clon, Python 3.12 y `requirements.txt`, y `python run_all.py` corre en ellas **sin Parsec y sin internet**. Probarlo antes de M2.
- La wheel de `arco_core` se baja a las laptops desde el [GitHub Release](https://github.com/LEIA-qro/hackaton-cripto-2026/releases/tag/arco_core-v0.1.0) y también a una USB: `pip install arco_core-0.1.0-cp312-abi3-win_amd64.whl`. Sin ella todo sigue en Python. `python run_all.py` imprime qué núcleo usa.

## Documentación
Cada quien documenta mientras trabaja: su agente (Claude Code, Codex, Cursor…) deja una nota por tarea en `doc/team/<persona>/`, siguiendo [AGENTS.md](AGENTS.md). Claude Code lo lee solo (por `CLAUDE.md`); con otro agente, díganle que lea `AGENTS.md`. Al final, `python doc/team/combinar.py` junta todo en `doc/COMPILADO.md`.

## Reglas
- Una rama por issue: `<rol>/<tema>`, y en el PR pon `Closes #N`.
- Merge en cuanto el CI esté en verde ([CONTRIBUTING.md](CONTRIBUTING.md)).
- Si tu cambio toca el área de otra persona, avísale en el chat.
