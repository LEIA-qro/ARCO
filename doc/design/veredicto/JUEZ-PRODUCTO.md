# Juez de producto, seguridad y cumplimiento: ¿qué panel va como base?

**Fecha:** 2026-11-27, noche anterior a la presentación.
**Alcance:** solo lectura de los tres árboles (`arco-wt/e1-panel` = **A**, `e2-panel` = **B**, `e3-panel` = **C**; todo bajo `web/src/components/panel/**` y `web/src/app/panel/**`), del backend en `origin/main` (incluye el PR #58 ya mergeado, `3a68af0`), de `BLUEPRINT.md`, `WORKPLAN.md`, `doc/design/panel/DISENO.md`, los issues #11–#29 y la matriz de roles de Diego Pasaye (`docs-arco-matriz-permisos-roles.md`).
**Límite del método:** no pude sacar capturas. `foto.sh` falló en los tres puertos (Firefox headless no generó el archivo), así que todo lo que digo sobre la pantalla sale del código y del HTML servido con `curl`. Las rutas de archivo son relativas a `web/src/components/panel/` de cada versión, salvo que diga otra cosa.

---

## 0. Lo que el backend hace hoy (la vara para medir)

Después del #58 (`node/auth.py`, `node/app.py` en `origin/main`):

| Cosa | Estado real |
|---|---|
| Login | **Real.** Argon2 + TOTP; 5 fallos → bloqueo de 300 s que persiste; código TOTP de un solo uso; sesión bearer de 30 min; logout. `POST /api/auth/login`, `GET /api/auth/session`, `POST /api/auth/logout`. |
| Modelo de usuario | Una tabla `users` **por nodo** (`data/<nodo>/auth.db`): `name`, **un** `role` de los cuatro (`operador_tramite`, `supervisor_area`, `dpo`, `admin_nodo`), **lista** de `purposes` y un `officer_ref` aleatorio (`f"{node}:op:{id}"`, con `:op:` incluso para un DPO). No hay equipo ni área, ni más de un rol por usuario. |
| `POST /api/verify` | Solo `operador_tramite`, y solo con un `purpose_code` que el usuario tenga en su lista y que la política permita a ese rol. |
| `POST /api/demo/unauthorized` (ataque a Finanzas) | Pasa por `charge_query`, así que **también exige `operador_tramite`**. La CURP **sí viaja** a Finanzas dentro del sobre (`subject={"curp": body.curp}`) y Finanzas la niega. |
| `GET /api/audit` | `dpo` **y** `supervisor_area`. Devuelve la bitácora **completa del nodo**, sin filtrar por equipo. El admin no la lee. |
| `POST /api/registry/refresh` | Solo `admin_nodo`. Es la única acción real del admin. |
| Cuota | Real: 30 por funcionario por hora, 429 + `Retry-After` + `X-ARCO-Tx-Id`. **No hay endpoint para leer cuánto llevas.** |
| Custodio sin respuesta | `node/client.py` no maneja el timeout: la verificación entera falla. No existe un "CEA no respondió, Registro Civil sí". |
| Bitácora | Cadena SHA-256 **y firma Ed25519 por entrada**; `verify.py` hace la conciliación y revisa el testigo. Es **CLI**: no hay endpoint HTTP para verificar ni para alterar en vivo (`POST /api/demo/tamper` no existe y #22 sigue abierto, sin carpeta `attacks/`). |
| Evidencia | `evidence/export.py` es **CLI** y arma `manifest.json`, `verify_report.json`, `audit_logs/<nodo>.json` + `.pub`, `testigo/checkpoints.jsonl`, `incidentes.json`, `soa_extract.html`. **No** son los 9 archivos del BLUEPRINT §4 que muestran los tres paneles. |
| Firmas de la config | `registry/sign_config.py:39`: la demo firma **STI + DPO SEJUVE**. Ningún DPO custodio firma. |
| Rastreador ciudadano (#26) | No existe. |
| Panel ↔ login | `lib/arco/client.ts` (es el mismo archivo en las tres, md5 idéntico) **no manda `Authorization`**. Desde el #58, con `?fuente=hub` las tres versiones reciben `401 AUTH_REQUIRED` en `verify`, `demo/unauthorized` y `audit`. **Ninguna corre hoy contra el hub real.** Hay que arreglarlo sea cual sea la base. |

---

## 1. Matrices rol × vista × acción (lo que hace el panel, no lo que promete)

Las tres siguen el mapa de DISENO §2.3 al pie de la letra. El menú por rol es casi idéntico en las tres (`lib/model.ts:38` en A, `lib/roles.ts:40` en B, `lib/roles.ts:38` en C). Las diferencias importantes están en cómo hacen cumplir los roles y en lo que queda abierto a todos.

Leyenda: ✓ ve/hace · ✗ no aparece · **⚠** violación de la separación de funciones (BLUEPRINT §2.Q7, matriz de Pasaye).

### A (e1)

| Rol | Vistas en su menú | Acciones | Además, alcanzable por cualquier rol |
|---|---|---|---|
| Operadora | Verificar, Mis trámites | Verificar con folio, marcar revisión documental, reintentar | **⚠** "Escenario" y "Red en vivo" siempre en el menú (`shell.tsx:355`; no hay forma de apagar el modo demo). **⚠** `?escena=sin-fundamento` cambia su botón a "Consultar predial a Finanzas" (`views/verify.tsx:82,471-480`) |
| Supervisor | Equipo, Alertas | Cerrar alerta con nota | Lo mismo |
| DPO | Bitácora, Integridad, Incidentes, Evidencia, Políticas, **Solicitudes ARCO** | Verificar cadena de los 4 nodos, alterar (en demo), generar manifiesto, **capturar la CURP de un ciudadano y juntar las bitácoras de todos los nodos** (`views/requests.tsx:20-46`) | **⚠** la DPO de SEJUVE captura la CURP (O1, prohibido para R4) y ve lo que pasó en otros nodos |
| Admin | Nodo, Incidentes técnicos | Ninguna (no hay "refrescar configuración") | — |
| **Cómo se hace cumplir** | **⚠ No se hace.** `shell.tsx:313-317`: abrir la URL de otro rol **cambia la sesión en silencio** a ese rol. El rol vive en `?rol=` o `sessionStorage`. | | |

### B (e2)

| Rol | Vistas en su menú | Acciones | Además, alcanzable por cualquier rol |
|---|---|---|---|
| Operadora | Verificar, Mis trámites | Verificar, revisión documental, reintentar | **⚠** con el modo demo encendido (es el valor inicial, `lib/panel-state.ts:86 demo: true`) ve "Escenario" y "Red en vivo". En el HTML servido aparece al mismo tiempo "Red en vivo" y la leyenda "No ve la bitácora, a otras personas **ni la red**." |
| Supervisora | Equipo, Alertas | Atender alerta | Lo mismo |
| DPO | Bitácora, Integridad, Incidentes, Evidencia, Políticas (+ Alertas, `roles.ts:107`) | Verificar cadena, generar y **descargar un zip** | — |
| Admin | Nodo, Incidentes técnicos | Ninguna | — |
| **Cómo se hace cumplir** | **✓ Guarda explícita** (`shell/role-guard.tsx`): si llegas por URL a una vista que no es tuya, ves "Separación de funciones · A.5.3 — Esta vista es de X. Estás como Y. {lo que no ves}". Solo en modo demo ofrece cambiar de rol. Las rutas de demo se bloquean con el modo demo apagado. | | |

### C (e3)

| Rol | Vistas en su menú | Acciones | Además, alcanzable por cualquier rol |
|---|---|---|---|
| Operadora | Verificar, Mis trámites | Verificar, revisión documental | **⚠** "Escenario" y "La frontera" siempre en el menú (`roles.ts:60`, "las de demo las abre cualquiera"). **⚠** La paleta ⌘K de cualquier rol corre "Escena: consulta sin fundamento a Finanzas" (`shell.tsx:416-418`) |
| Supervisora | Equipo (sale de `officer_ref` en `/api/audit`, `views/team.tsx:24-42`), Alertas | Cerrar alerta | Lo mismo |
| DPO | Bitácora, Integridad, Incidentes, Paquete de Evidencia, Políticas | Verificar cadena, generar y descargar un zip ("armado en este navegador") | — |
| Admin | Nodo, Incidentes técnicos (solo `CONFIG_*`, `UNKNOWN_NODE`, `BAD_SIGNATURE` sin `tx_id`, `views/node.tsx:31`) | Ninguna | — |
| **Cómo se hace cumplir** | **⚠ Como A**: el rol se deduce de la ruta (`lib/state.tsx:101-106`); abrir `/panel/bitacora/` te vuelve DPO. | | |

**Lo común a las tres:** el operador no ve la bitácora en su menú, el DPO no tiene formulario de consulta y el admin no ve consultas ni seudónimos. Con eso el menú cumple Q7. El problema es lo que queda alrededor del menú: en A y C la separación se pierde con cambiar la URL, y en las tres el ataque y la alteración de bitácora están al alcance de todos los roles por el escenario o la paleta.

---

## 2. Contra la matriz de roles (Pasaye)

### 2.1 Violaciones por versión (el panel deja algo que la matriz prohíbe)

| Celda de la matriz | A | B | C |
|---|---|---|---|
| `POST /api/demo/unauthorized` solo R6 (§5) | **Viola**: lo lanza la operadora (por la URL `?escena=`), el escenario o la paleta | **Viola**: escenario (`demo/demo-stage.tsx:370`) con cualquier rol, si el demo está encendido | **Viola**: escenario y paleta ⌘K con cualquier rol |
| R2 ✗ O4 (bitácora) | Cumple en el menú; **viola por URL** (cambio de rol silencioso) | **Cumple** (guarda) | Cumple en el menú; **viola por URL** |
| R3 ◐10: auditoría **de su equipo** | Muestra la tabla local de trámites y personas inventadas ("Ana Morales", `views/team.tsx:43`) | Toda la actividad del nodo; dice que los funcionarios son sintéticos (`roles/oversight-views.tsx:95`) | **Todo el nodo** desde `/api/audit` (igual que el backend) |
| R4 ✗ O1 (dato crudo) | **Viola**: "Solicitudes ARCO" pide la CURP a la DPO | Cumple | Cumple |
| R4 por dependencia (bitácora **de su nodo**) | **Viola**: Integridad recorre los 4 nodos y Solicitudes junta todos | **Viola** en simulador (4 nodos); en hub lo dice: "Desde la web solo se llega a la bitácora de SEJUVE" (`integridad/integrity.tsx:177`) | **Viola** en simulador; en hub lo dice (`integrity-check.tsx:155`) |
| R5: no ve resultados, finalidades ni seudónimos | Cumple en sus vistas; **viola** por "Red en vivo" (propósitos y decisiones) | Cumple con el demo apagado | Viola por "La frontera", siempre visible |
| R5 ✓ `registry/refresh` | **Falta** | **Falta** | **Falta** |
| R2 ✓ O6 (feed en vivo) | Lo da (demo) | Lo da solo en demo | Lo da (demo) |

### 2.2 Ausencias (la matriz los pide y no existen en ninguna versión)

- **R1 Ciudadano:** no existe. A tiene la semilla: `views/requests.tsx` ya redacta en segunda persona ("alguien en SEJUVE intentó consultar tu…") y nunca muestra ni el valor ni al funcionario. Está puesta en el rol equivocado: es la DPO quien captura la CURP. Hay que pasarla a una superficie R1 aparte.
- **R6 Cibersec:** no existe como rol. Las tres lo disfrazan de "Cliente alterado · SEJUVE", que es una persona de escena y no un rol del sistema (B lo modela así de forma explícita: `persona: "rol" | "cliente_alterado"`, `lib/panel-state.ts:63`).
- **R7 Firmantes:** nadie firma desde la UI (bien: BLUEPRINT C18 lo saca del alcance). La que mejor lo deja ver es C: `views/policies.tsx:52-68` muestra el quórum por custodio con "pendiente" para el DPO que no firmó, igual que `registry/trust.py`. A también es exacta (`lib/model.ts:132-154`). **B lo inventa**: "firmantes: STI · DPO SEJUVE · DPO RC" (`roles/admin-views.tsx:41`) y `signers: [sti, dpo_sejuve, dpo_registro_civil]` dentro del zip (`evidencia/evidence.tsx:46`). El DPO de Registro Civil **no firmó**.
- **R8 Auditor/testigo:** ninguna vista. Las tres hablan del testigo dentro de Integridad.
- **R9/R10:** no son personas y está bien que no tengan vista.

### 2.3 Qué tan cerca está cada una y cuánto cuesta adaptarla

- **Más cerca en la arquitectura de permisos: B.** Es la única con guarda, la única con `rolesForPath()` que devuelve **varios** roles por ruta (`roles.ts:102-109`), que es justo lo que pide una matriz con accesos ◐ compartidos (por ejemplo, Alertas para supervisor y DPO). También declara por rol qué **no** ve (`noVe`). Pero fija el nodo en el tipo (`nodo: "sejuve"` como literal, `roles.ts:33`).
- **Más cerca en los datos que alimentan la matriz: C.** Sus políticas traen `roles: ["operador_tramite"]` y los quórums por custodio (`lib/policies.ts:18-66`), con la misma forma que `global_config.yaml`. El supervisor ya cuenta por `officer_ref` desde la bitácora real, que es lo que el backend le permite.
- **Menos reescritura para llegar a la matriz: C con la guarda de B.** La guarda de B es un archivo de 45 líneas que depende solo de `rolesForPath` y de un estado con `role`. A C le falta exactamente eso. A necesitaría además quitar el cambio de rol silencioso, separar `persona` de `role` (`ROLE_INFO` mezcla nombre de persona, `officer` y rol) y mover Solicitudes fuera del DPO.

### 2.4 Lo que la matriz misma deja ambiguo o desfasado (y que choca con el backend del #58)

1. **Está desfasada respecto al #58.** B1 (sin sesiones) y B3 (refresh sin autorización) ya se cerraron. B2 quedó a medias: `/api/audit` ahora exige `dpo` o `supervisor_area`. B6 (firma por entrada pendiente) también está resuelto: hay Ed25519 por entrada. Y §8 marca "ataques ✅ código (#22)" cuando #22 está abierto y no existe `attacks/`.
2. **"Botón de ataque solo R6" contra el backend:** el endpoint exige `operador_tramite`. El ataque del pitch es "un funcionario curioso", o sea un operador con cliente alterado. Hay que decidir si R6 es un rol con sesión propia o el humano que corre el script con credenciales de operador de prueba.
3. **R3 "de su equipo" no tiene dónde vivir:** la tabla `users` no tiene equipo, área ni jefe, y `/api/audit` devuelve todo el nodo. Mientras eso no cambie, cualquier panel que diga "tu equipo" está prometiendo algo que no existe.
4. **R5 con O6 ✓ y R5 con O4 ◐11** chocan con BLUEPRINT Q7 ("no ve resultados") y con DISENO §2.2 ("no ve consultas, finalidades ni seudónimos"). Un evento del hub trae `purpose_code` y `decision`. Y el backend no le da `/api/audit` al admin, cuando la matriz sí le da una lectura parcial.
5. **R2 con O6 ✓ (feed en vivo)** contradice DISENO §2.2 ("no ve la red") y la leyenda de B. Hay que elegir una.
6. **"R4 y R7 son los mismos humanos en distintos actos":** el backend modela un usuario con **un solo** rol. Si la DPO también firma, ¿son dos cuentas, o un rol con una capacidad extra de firmar fuera de línea? Para la pantalla basta con que Políticas diga "tu firma: pendiente/puesta". La firma en sí sigue fuera de línea.
7. **Los ◐ con condición** (◐3, ◐9, ◐10, ◐13) no se pueden pintar como permiso/no permiso: necesitan una vista filtrada (por equipo, por seudónimo propio, por investigación formal). Cada ◐ es una vista distinta o un filtro del servidor. No es un botón deshabilitado.
8. **Varias finalidades por usuario:** el backend ya lo soporta (`purposes` es una lista). Ningún panel tiene selector: las tres usan una constante `PURPOSE`. DISENO §4.1 pide un `select` cuando hay más de una.
9. **Roles por nodo:** el backend ya los tiene, porque `auth.db` vive en cada nodo y la DPO de SEJUVE es otra cuenta en otro archivo que la de Registro Civil. Pero la UI solo habla con la API local de SEJUVE vía el hub, así que **hoy un DPO de Registro Civil no tiene cómo entrar al panel**. Haría falta un proxy del hub por nodo.

---

## 3. Verdad frente al backend (eje 3)

| Lo que muestra | A | B | C |
|---|---|---|---|
| Sesión | "MODO DEMO · sesiones preautenticadas" fijo. No usa `/api/auth` | Igual; el menú enlaza a `/acceso` (otra superficie), sin token | Igual |
| Cuota | Del simulador. En hub dice "El nodo todavía no expone la cuota (falta GET /api/officer/quota)" (`views/verify.tsx:618`) | **Inventada**: arranca en `quotaUsed: 3` (`lib/panel-state.ts:90`) y se muestra "Consultas esta hora: 3 de 30" también con el hub, sin aviso | "el nodo aún no publica cuántas llevas" (`verify-workbench.tsx:319`) |
| Custodio sin respuesta | "X no respondió en 5 s" (`views/verify.tsx:832`). Lo marca como diseño solo en un comentario (`lib/sim.ts:40`), no en pantalla | "X no respondió en 5 s" (`verify-view.tsx:306`), sin aviso | Lo dice en pantalla: "Hoy, si una dependencia no responde, el nodo corta toda la verificación" (`verify-workbench.tsx:412`) |
| Alteración de bitácora | Simulada en el navegador (`provider.tsx` `doTamper`). En hub solo revisa `prev→hash` de SEJUVE y lo dice (`views/integrity.tsx:195-197`) | Simulada (borrado). En hub: "Falta el proxy del hub a las demás" | Simulada (cambia un rechazo por "permitida"). En hub: "En el hub real falta POST /api/demo/tamper: se verifica la cadena tal como está" (`views/demo.tsx:159`) |
| Conciliación | `reconciliation.json` = `{node, checked: N}` (`views/evidence.tsx:97`): **no concilia nada** pero se llama así | Calculada en el simulador | Calculada en el simulador |
| Paquete de evidencia | Solo un manifiesto con SHA-256 reales del contenido. Dice "el zip lo genera el backend (#18)". **Etiqueta** `chain_verification.json` como "Resultado firmado" y no lo firma | Zip real armado en el navegador con **firma falsa**: `sig: "ed25519:" + sha256(...).slice(0,86)` (`evidencia/evidence.tsx:43`) y firmantes equivocados | Zip armado en el navegador, con la estampa "armado en este navegador · el paquete firmado por el nodo es #18" (`evidence-panel.tsx:119`) |
| Archivos del paquete | Los 9 del BLUEPRINT, no los del `export.py` real | Igual | Igual |
| Estado del nodo (admin) | Dice que falta `GET /api/node/status` | **Inventa** "vence en {90 − i·7} días" y "Alcanzable: sí"; el aviso "Datos de la simulación" sale solo en simulador (`roles/admin-views.tsx:66-77`) | Último evento por nodo, sacado de los eventos (verificable) |
| "Evidencias ISO: N" | Suma de etiquetas `iso[]` de todos los eventos (`map/kpi-strip.tsx:52`) | Igual (`red/kpi-strip.tsx:41`) | Igual (`views/demo.tsx:113`) |

**De dónde sale el N de "Evidencias ISO":** en las tres es `Σ e.iso.length` sobre los eventos del hub. Cuenta etiquetas, no evidencias, y cada consulta se cuenta dos veces porque los dos nodos emiten. Una consulta permitida suma 4 o más. Si un auditor pregunta "¿cuáles son esas 47 evidencias?", la respuesta honesta es "etiquetas de control en eventos". Hay que cambiar la etiqueta (por ejemplo "Eventos con control ISO" o "Controles con evidencia: 6") o contar controles distintos.

**"Documentos copiados: 0"** es un `0` fijo en el código de las tres. Es cierto por diseño, pero no se mide nada. Conviene decir "por diseño" o medir algo real, como "documentos pedidos al solicitante: 0".

**Notas eje 3:** A 4 · B 2 · C 4. B es la única que fabrica artefactos con apariencia criptográfica: una firma Ed25519 que no lo es y una lista de firmantes que no coincide con la firmada. Ante un hacker ético es lo más fácil de tumbar de las tres versiones.

---

## 4. Afirmaciones peligrosas (eje 4), frase exacta

**En las tres (vienen del BLUEPRINT o de DISENO; corregir sea cual sea la base):**
- **"Datos personales recibidos por SEJUVE: 0"** (A `map/kpi-strip.tsx:68`, B `red/kpi-strip.tsx:44`, C `views/demo.tsx:264`). El propio BLUEPRINT §2.Q5 dice que *"Age in range: true" is personal data*, y la matriz clasifica O2 como "dato personal derivado". SEJUVE sí recibe un dato personal: el booleano. Decir en cambio "Campos de las bases de otras dependencias recibidos: 0" o "Documentos recibidos: 0 · respuestas sí/no: N".
- **"predial"**: "Un funcionario curioso pregunta por el predial", "¿Debe predial?", "Padrón de predial / registros de predial: 500" (A `lib/model.ts:172`, B `partitura/partitura.tsx:24`, C `lib/sim.ts:77`). El predial es municipal. Ante la Secretaría de Finanzas del estado, decir que Finanzas guarda un padrón de predial es un error que van a notar en un segundo. El ejemplo tiene que ser una contribución estatal (por ejemplo derechos de control vehicular o impuesto sobre nómina). Hay que cambiar el texto también en el BLUEPRINT y en el pitch, y el nombre del predicado `adeudo_predial` en `common/schemas.py` si se puede tocar.
- **"Evidencias ISO: N"** (ver §3).
- **Lista de archivos del paquete** que no coincide con lo que genera `evidence/export.py`. Si alguien abre el zip real, la lista de la pantalla no cuadra.
- **La quinta columna "Alteraciones detectadas"** cuenta una alteración que hizo el mismo panel en el navegador. En simulador está bien, pero hay que decirlo en voz alta: "simulamos que alguien edita la base".

**Solo en A:**
- `app/panel/layout.tsx:8` (meta description): "el dato se queda con su dueño; **solo cruza la respuesta firmada**". La pregunta con la CURP también cruza, sellada.
- `views/verify.tsx:665`: "Bloqueado por política: **no se consultó ningún dato**." Se puede defender (Finanzas no evaluó nada), pero conviene "Finanzas no respondió nada".
- A cambio, A es la única que dice la verdad incómoda antes del ataque: "Finanzas recibiría la CURP y la pregunta ¿debe predial?" (`views/verify.tsx:574`). Eso hay que conservarlo.

**Solo en B:**
- "No se leyó ningún dato personal: la consulta se detuvo antes. **Seudónimos afectados: ninguno.**" (`roles/oversight-views.tsx:246`). Es falso: Finanzas abrió el sobre con la CURP para negar, y las dos bitácoras guardan el seudónimo.
- "firmantes: STI · DPO SEJUVE · DPO RC" (`roles/admin-views.tsx:41`) y `sig: ed25519:…` falsa (`evidencia/evidence.tsx:43`).
- "Tu supervisora fue notificada" (`verify-view.tsx:377`): solo hay un evento `RATE_LIMIT` en el hub, nadie recibe una notificación.
- "No ve la bitácora, a otras personas ni la red." al lado de "Red en vivo" en el mismo menú.

**Solo en C:**
- "Bloqueado en la garita de Finanzas. **No salió ningún dato.**" (`verify-workbench.tsx:453`) y "Ningún dato salió" (`alerts-table.tsx:129`). Salió la CURP, sellada, hacia Finanzas. Poner "Finanzas no respondió nada; la CURP iba sellada".
- "**Registros que cruzaron: 0**" (`frontier.tsx:568-572`; `views/demo.tsx:43`). Se sostiene con su letra chica ("el evento no tiene campo para un dato"), pero en voz alta suena a "no cruzó nada". Mejor "Registros de las bases que cruzaron: 0".
- A favor de C: es la única que escribe la regla del pitch en pantalla: "No decimos 'inalterable': decimos que cualquier alteración se detecta" (`integrity-check.tsx:201`).

**Ninguna** promete derechos ARCO completos, dice "cumple ISO 27001" ni dice "post-cuántico" en el panel. Bien.

**Riesgo fuera del panel, para el pitch:** BLUEPRINT C27 y §1 fila 18 dicen que el custodio "co-firma la política". En la demo **ningún DPO custodio firmó** (STI + DPO SEJUVE). A y C lo muestran bien ("DPO Registro Civil · pendiente"), y eso deja expuesta esa línea del pitch. O se firma la config demo con un DPO custodio, o se ajusta la frase.

---

## 5. Privacidad en la interfaz (eje 5)

| | A | B | C |
|---|---|---|---|
| Datos personales en la URL | No. Solo `?rol`, `?fuente`, `?escena`, `?estado`. La CURP de Solicitudes va "en el cuerpo, nunca en la URL" | No (`?rol`, `?demo`, `?fuente`) | No (`?rol`, `?hub`, `?paso`) |
| `sessionStorage` | `arco.rol`, `arco.fuente` | `arco.panel.sesion` = rol + **trámites (folio + CURP enmascarada + resumen)** + cuota (`lib/panel-state.ts:128`) | `arco.rol`, `arco.hub` |
| `document.title` | Fijo | Fijo | Fijo |
| La CURP después de consultar | Se borra; queda enmascarada | Se borra (`use-verify.ts:139`) | Se borra; el placeholder muestra la enmascarada |
| Máscara | `XXAA05····A1` | Igual | Igual |
| Lo que queda a la vista en demo | CURP sintética en el placeholder (`placeholder={MOCK_APPLICANTS.elegible.curp}` en Solicitudes) | — | — |

**Común a las tres:** la máscara deja ver los 6 primeros caracteres, que son las iniciales y el año de nacimiento. Con datos sintéticos no pasa nada, pero en producción y proyectada hay que dejar solo los 2 últimos o un seudónimo corto. Cuando el panel use el token bearer del #58, el token va **en memoria**, nunca en `sessionStorage`. Hoy ninguna lo guarda porque ninguna lo usa.

Notas: A 4 · B 3 · C 4.

---

## 6. La demo de 3 minutos (eje 6)

Las tres tienen un escenario con guion (elegible → ataque a Finanzas → alteración y detección → evidencia → cierre), con pausa, adelantar y reinicio. Con el #58, **ninguna puede correr el escenario contra el hub real sin integrar el login** (401). Mañana se corre en simulador o alguien conecta el token.

- **A:** control por clicker (→, espacio, AvPág; `views/demo.tsx:214`), avance automático con pausa, cuenta "desde las HH:MM". Su mapa de recintos es el concepto que recomienda DISENO.
- **B:** un guion declarativo que oprime los mismos controles de las vistas (bueno para ensayar). La "partitura" es la metáfora más abstracta para gente de finanzas. La cuota que arranca en 3 y el zip con firma falsa la hacen la más frágil si después de la demo piden "abran el zip".
- **C:** el escenario bloquea el scroll y apaga el tráfico de fondo (`views/demo.tsx:91-104`), y no arranca sin conexión ("la demo no puede empezar"). `?paso=N` permite retomar a la mitad. La metáfora "garita / Manifiesto de cruce / Registros que cruzaron: 0" es la más fácil de leer para gente no técnica, aunque hay que corregir la frase (§4). Es la versión con menos sorpresas.

Notas: A 4 · B 3 · C 4. Esto es solo por código; sin capturas no evalué la legibilidad al 150 %.

---

## 7. Notas por eje

| Eje | A | B | C |
|---|:-:|:-:|:-:|
| 1. Fidelidad a los roles | 3 | **4** | 3 |
| 2. Preparada para la matriz que viene | 2 | 3 | 3 |
| 3. Verdad frente al backend | 4 | 2 | **4** |
| 4. Afirmaciones peligrosas | 4 | 2 | 3 |
| 5. Privacidad en la UI | 4 | 3 | 4 |
| 6. Demo de 3 minutos | 4 | 3 | 4 |
| **Total** | 21 | 17 | 21 |

Eje 2, detalle: **ninguna** separa usuario, nodo, rol y finalidad. A mezcla persona, `officer` y rol en `ROLE_INFO`. B pone `nodo: "sejuve"` en el tipo. C tiene `NODE_HOME` y `ROLES[r].officer` fijos. Las tres usan una sola constante `PURPOSE`. El backend ya tiene la forma correcta: `actor = {officer_ref, role, purpose_codes, demo_label}` por nodo. La base tiene que dejar de declarar roles y empezar a **leer** `GET /api/auth/session`.

---

## 8. Correcciones obligatorias sea cual sea la base

1. Mandar `Authorization: Bearer` desde `lib/arco/client.ts`, con el token en memoria, y leer rol, finalidades y `demo_label` de `/api/auth/session`. Sin esto no hay demo con el hub.
2. Cambiar "Datos personales recibidos por SEJUVE: 0" por algo verdadero.
3. Cambiar "Evidencias ISO: N" (o contar controles distintos).
4. Quitar "predial" (es municipal): pantalla, BLUEPRINT §2.Q3, pitch §5 y la Q&A.
5. Lista de archivos del paquete igual a la de `evidence/export.py`, o decir "previsualización; el paquete real lo arma `export.py`".
6. Ningún "no salió ningún dato" en el ataque a Finanzas: la CURP viaja sellada.
7. El ataque y la alteración, solo dentro del escenario con modo demo encendido, nunca desde la URL del operador ni desde la paleta de cualquier rol.
8. Guarda de rol en lugar del cambio silencioso por URL.
9. Admin: botón "Refrescar configuración" contra `POST /api/registry/refresh`, que es su única acción real.
10. Selector de finalidad cuando `purpose_codes.length > 1`.
11. Máscara de CURP con menos caracteres a la vista.

---

## 9. Veredicto

**Base: C (e3).**
1. Es la más honesta frente al backend: dice en pantalla lo que falta (tamper, custodio caído, paquete armado en el navegador) en vez de fingirlo, y eso es lo que más pesa ante auditores ISO y hackers éticos.
2. Sus datos ya tienen la forma del backend y de la matriz: políticas con `roles`, quórums por custodio con firmantes pendientes, y un supervisor que cuenta desde `officer_ref` de `/api/audit`.
3. Es la demo con menos riesgo en vivo (scroll bloqueado, sin tráfico de fondo, no arranca sin conexión, `?paso=N`) y su metáfora de "garita" es la más clara para gente de Finanzas.
4. Su punto débil, que el rol depende de la URL, se arregla trayendo la guarda de B, que es un archivo de 45 líneas.
5. B tiene la mejor separación de funciones, pero fabrica una firma Ed25519, firmantes y una cuota. Eso no se puede llevar a ese jurado.

**Qué traer de las otras dos:**
- De **B**: `shell/role-guard.tsx` + `rolesForPath()` con varios roles por ruta + `noVe` por rol + el interruptor de modo demo apagable (y que las rutas de demo se bloqueen con el demo apagado).
- De **A**: `views/requests.tsx`, pasada a una superficie **R1 ciudadano** (no DPO) como base del rastreador #26; el texto "Finanzas recibiría la CURP…" (`OutboundPreview`) antes del ataque; el control por clicker (→/espacio/AvPág); `QuotaLine` con su aviso de endpoint faltante; y las firmas por política, que ya son exactas.
- **No traer de B:** la firma falsa, `quotaUsed: 3`, los firmantes inventados ni el vencimiento inventado de certificados.

**Confianza: media-alta** en el orden (C ≈ A > B) y **media** entre C y A, que empatan en puntos: lo que inclina a C es la honestidad en pantalla y la forma de sus datos. Bajaría si las capturas mostraran que C no se lee al 150 % en el proyector. No pude verlas, y no leí las ~7.700 líneas de cada versión, solo los puntos que importan para roles, verdad y demo.

---

## 10. Preguntas para cerrar la matriz de roles y usuarios

1. **R6 y el ataque:** ¿R6 es un rol con cuenta propia en `auth.db` (hay que agregarlo a `ROLES` y permitirle `/api/demo/unauthorized`), o el ataque se lanza con una cuenta de operador de prueba y R6 es solo el humano que corre `attacks/`? Hoy el backend exige `operador_tramite`.
2. **Supervisor "de su equipo":** ¿se agrega `team`/`area` (o `supervisor_of`) a `users` y `/api/audit` filtra en el servidor, o la matriz acepta que el supervisor vea todo el nodo (como el backend hoy) y se quita "de su equipo"?
3. **Admin y la bitácora:** ¿el admin tiene lectura operativa (◐11) por un endpoint aparte que solo dé códigos y latencias, o ninguna, como hoy?
4. **Operador y el feed en vivo:** ¿R2 ve O6 (matriz) o no ve la red (DISENO, Q7)? Se resuelve con una línea, pero hay que elegir.
5. **DPO que también firma (R4 = R7):** ¿una cuenta con rol `dpo` más una llave de firma fuera de línea (recomendado), o dos cuentas? ¿La pantalla de Políticas muestra "tu firma: pendiente"?
6. **Roles por nodo:** ¿quién y cómo entra el DPO de Registro Civil al panel? Hoy el hub solo proxifica la API local de SEJUVE. ¿`/api/officer/<nodo>/*`, o un panel por nodo?
7. **Un usuario con varias finalidades:** ¿el operador elige la finalidad por trámite (select) o la determina el folio? ¿Un folio puede tener más de una finalidad?
8. **Un usuario con varios roles:** ¿se prohíbe (A.5.3: una cuenta, un rol) y se documenta como control, o se permite con cambio de rol auditado?
9. **R1 ciudadano:** ¿el rastreador #26 entra en el alcance de mañana? Si entra, ¿la consulta la hace el ciudadano (superficie pública, con CAPTCHA en producción) o una DPO en ventanilla (y entonces la DPO sí toca O1 y hay que escribirlo en la matriz)?
10. **R8 auditor/testigo:** ¿tiene vista en el panel o se queda en `verify.py` + el zip? Si se queda fuera, que la matriz lo diga para que nadie lo prometa.
11. **`officer_ref`:** el backend genera `"{nodo}:op:{id}"` también para DPO y admin. ¿Se cambia a un prefijo por rol, o la UI deja de mostrar `sejuve:dpo:demo`, que nunca va a existir?
12. **Firmas de la config demo:** ¿se firma con un DPO custodio para que "el custodio co-firma" (C27) sea verdad en la demo, o se ajusta el pitch?
