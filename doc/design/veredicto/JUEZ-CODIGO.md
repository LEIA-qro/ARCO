# Juez de código: tres paneles de ARCO

Árboles evaluados (solo lectura):

- **A**: `arco-wt/e1-panel/web` (concepto Recintos, `239d73a`)
- **B**: `arco-wt/e2-panel/web` (concepto Partitura, `7382d25`)
- **C**: `arco-wt/e3-panel/web` (concepto Frontera, `32dc67b`)

Rutas relativas a `web/src/` de cada árbol salvo que se diga otra cosa.

Lo que comparten los tres: `src/lib/arco/` es idéntica byte por byte (`diff -rq` vacío), igual que `src/components/ui/` (40 componentes shadcn). El backend de estos árboles (`hub/app.py`, `node/app.py`) **no tiene autenticación ni roles**: solo `officer_ref` y cuota por funcionario. En `main` ya se fusionó PR 58, que agrega sesiones TOTP y permisos por rol en el servidor (ver "Distancia a la matriz"). Así que hoy todo el modelo de roles vive en el front, y la pregunta es cuál lo deja mejor preparado para cuando llegue la sesión del hub (#16).

---

## Hallazgo transversal (afecta a los tres)

**El acceso escribe la sesión y el panel no la lee.** Los tres `acceso` guardan `sessionStorage["arco.sesion"]` (A `components/acceso/acceso.tsx:58`, B `components/acceso/servicio.ts:202-206`, C `components/acceso/auth-sim.ts:176-178`). Ningún panel lee esa llave:

- A lee `arco.rol` (`components/panel/provider.tsx:159`).
- B lee `arco.panel.sesion` (`components/panel/lib/panel-state.ts:123,139`).
- C lee `arco.rol` (`components/panel/lib/state.tsx:54`).

En A y C el rol entra "por casualidad": la ruta de aterrizaje define el rol (ver eje 1). En B esto es un **fallo visible** (ver la sección (b)).

**Hay dos tablas de roles en cada árbol**, una en `acceso` y otra en `panel`, y no coinciden:

| | Tabla del acceso | Tabla del panel | Discrepancias |
|---|---|---|---|
| A | `components/acceso/auth/roles.ts` + `auth/types.ts:10` | `components/panel/lib/model.ts:10-92` | Id `admin_nodo` frente a `admin`. El panel define la persona y el `officer`, el acceso define el usuario. |
| B | `components/acceso/roles.ts:9-73` (con `rutas`) | `components/panel/lib/roles.ts:18-113` (con `nav`) | El acceso le da a DPO `/panel/solicitudes`, pero esa ruta no existe en el panel de B. El propio archivo dice "conviene moverla a `lib/`" (`acceso/roles.ts:5-6`). |
| C | `components/acceso/roles.ts:19-40` | `components/panel/lib/roles.ts:20-58` | `rutas` del acceso: el operador no tiene `/panel/tramites`, el supervisor sí tiene `/panel/verificar` (vista del operador) y DPO y admin tienen una sola ruta. Contradice el menú del panel. |

En los tres el admin de nodo aparece con dependencia "Registro Civil" en el acceso y con nodo "SEJUVE" en el panel.

---

## Eje 1. Modelo de roles y permisos

### A: 2/5
- **Dónde vive:** `panel/lib/model.ts` tiene `ROLES`, `ROLE_INFO` (home, persona, officer), `NAV` por rol, `VIEW_TITLES` y `routeOwner()` (`model.ts:10-92`). Es la tabla más completa de las tres: hasta los títulos de vista están centralizados.
- **No hay guarda; hay "la URL te cambia de rol".** `shell.tsx:313-317`: si la ruta tiene dueño y no es tu rol, `setRole(owner)`. Cualquier rol entra a cualquier vista escribiendo la URL. Funciona para el escenario, pero no es un modelo de permisos.
- **Una ruta solo puede ser de un rol.** `routeOwner` devuelve el primer dueño (`model.ts:84-88`). DISENO §2.3 dice que `/panel/alertas` es "compartida con DPO, filtrada". Si un DPO la abre en A, se vuelve supervisor. Para compartir una vista entre roles hay que rediseñar este mecanismo.
- **Condicionales sueltos:** `provider.tsx:269` (quién recibe toasts), `shell.tsx:280-282` (campana: quién la ve, qué filtra y a dónde lleva).
- **Agregar un rol:** `acceso/auth/types.ts`, `acceso/auth/roles.ts` (más alias en `parseRol`), `panel/lib/model.ts`, `panel/provider.tsx`, `panel/shell.tsx`, más las páginas. Son **5 archivos** más rutas.
- **Mover una vista:** editar `NAV` en `model.ts`, más la campana si es de alertas. Funciona, siempre que la vista no quede compartida.
- **Solo lectura:** no hay dónde expresarlo. Sería un flag nuevo que cada vista tendría que consultar.
- **Modo demo:** fijo en `demo: true` (`provider.tsx:294`). No hay forma de apagarlo.
- **Sesión:** la del acceso es la mejor de las tres: interfaz `AuthClient` con simulación y HTTP intercambiables (`acceso/auth/types.ts:71-84`, `auth/index.ts:12-16`, `auth/http.ts`). Pero el panel la ignora.

### B: 4/5
- **Dónde vive:** `panel/lib/roles.ts`. `ROLES[id]` trae `home`, `nav` y `noVe` (una línea de segregación A.5.3, que el shell y la guarda muestran). `ROLE_ORDER`, `DEMO_NAV` y `rolesForPath()` devuelven **una lista de roles** por ruta (`roles.ts:102-109`).
- **Guarda real:** `shell/role-guard.tsx:11-34`. Si llegas por URL a una vista ajena, muestra "Esta vista es de X" y, solo en modo demo, ofrece cambiar de sesión. Las vistas de demo se bloquean si `demo` está apagado. Es la única de las tres que cumple DISENO §2.1 ("lo que no te toca no aparece").
- **Modo demo como estado:** `panel-state.ts:65,149` (`?demo=0|1`, persistido). El shell oculta la navegación de demo y el letrero cuando está apagado (`panel-shell.tsx:96,108`).
- **Defectos del modelo:**
  - El parche `if (p === "/panel/alertas") out.push("dpo")` (`roles.ts:107`) debería ser un campo de datos, por ejemplo `rutasExtra` o `shared`.
  - `isRoleId` repite la unión a mano (`roles.ts:111-113`).
  - Condicionales sueltos: `lib/alerts.ts:63` (toasts por rol), `shell/panel-shell.tsx:121` (campana y destino), `roles/oversight-views.tsx:201` (título según rol), `demo/demo-stage.tsx:126-129`.
- **Agregar un rol:** `acceso/roles.ts`, `panel/lib/roles.ts`, `lib/alerts.ts`, `shell/panel-shell.tsx`, y opcionalmente `roles/oversight-views.tsx`, más páginas. Son **4 o 5 archivos** más rutas. Ya está preparado para que una ruta sea de varios roles.
- **Mover una vista:** cambiar `nav` en `roles.ts`. Compartirla es agregar la ruta a dos `nav` (hoy duplicaría la entrada en el menú, lo cual es aceptable) o agregar un campo extra.
- **Solo lectura:** no existe todavía, pero el punto de enganche es obvio. `RoleGuard` y `rolesForPath` pasarían a devolver `{ roles, modo: "rw" | "ro" }`.
- **Sesión:** `hydratePanelState()` (`panel-state.ts:135-156`) es **una sola función** que decide el rol. Cambiarla para leer `arco.sesion` hoy y `GET /api/auth/me` mañana es un cambio en un archivo.

### C: 2/5
- **Dónde vive:** `panel/lib/roles.ts` (`ROLES`, `NAV`, `DEMO_NAV`, `roleForPath`). Los títulos de vista están en el shell (`shell.tsx:59-71`).
- **Sin guarda:** el rol **se deriva de la ruta** (`lib/state.tsx:104-108`: `pathRole` gana sobre el guardado). El comportamiento es el mismo que en A, y tampoco se puede compartir una ruta entre roles.
- **Condicionales sueltos:**
  - `lib/state.tsx:53,55`: unión de roles escrita a mano dos veces.
  - `shell.tsx:274`: quién ve la campana.
  - `shell.tsx:306`: a dónde lleva.
  - `shell.tsx:347`: quién recibe toasts.
- **Agregar un rol:** `acceso/roles.ts`, `panel/lib/roles.ts`, `panel/lib/state.tsx`, `panel/shell.tsx` (3 lugares), más páginas. Son **4 archivos** más rutas, pero sin ninguna guarda que respetar.
- **Modo demo:** siempre encendido, sin flag.
- **Sesión:** no lee `arco.sesion`. `initialRole()` es el único punto de entrada, así que reemplazarlo es fácil, pero no protege nada.

---

## Eje 2. Arquitectura y límites

Ninguno reescribió `@/lib/arco`. Los tres construyen su simulador encima de las mismas piezas: `createEventBuffer`, `lazyLifecycle` y `EMPTY_EVENTS` de `events.ts`, y `scenarioEvents`, `seededRandom` y `MOCK_APPLICANTS` de `mock.ts`. Ninguno llama a `fetch` ni a `EventSource` desde el panel. Todos **duplican el comportamiento del nodo** en su simulador:

- A: `panel/lib/sim.ts`, 359 líneas.
- B: `lib/api.ts` y `lib/source.ts`, unas 370.
- C: `lib/sim.ts`, 466 líneas, más `hash.ts`, `chain.ts` y `ledger.ts`.

Esa duplicación es inevitable mientras el hub no exponga las escenas.

### A: 3/5
- **Estado:** un solo contexto, `PanelProvider` (`provider.tsx`, 331 líneas), con **34 campos**: fuente, store, rol, trámites, alertas, bitácora, alteración, cadena, escenario y otros. Es un "contexto dios": cualquier cambio rerenderiza todo el panel, y `value` no está memoizado (`provider.tsx:283`).
- **Cambio sim/hub:** ramas `if (sim)` dentro del provider (`provider.tsx:178-190`) y en vistas (`views/verify.tsx` usa `sim?.` en muchos lugares). La fuente se elige con `?fuente=hub`, `sessionStorage` o `NEXT_PUBLIC_ARCO_PANEL_FUENTE` (`provider.tsx:141-150`).
- **Bitácora del hub:** `chainOfHub` solo revisa los enlaces `prev` y no recalcula el hash (`provider.tsx:322-329`). En simulación usa "un resumen determinista, no SHA-256" (`lib/audit.ts:1-5`).
- **Archivos de más de 400 líneas:** `views/verify.tsx` (**989**), `map/recintos-map.tsx` (766), `acceso/login-form.tsx` (515), `acceso/display/consulta-display.tsx` (443), `shell.tsx` (400).

### B: 4/5
- **Estado:** store externo con `useSyncExternalStore` (`lib/panel-state.ts`), con funciones de acción con nombre (`setRole`, `addAlert`, `attendAlert`, `addTramite`, `setMock`, `resetDemoSession`). Es claro y se puede probar sin React. El costo es que es un singleton de módulo (`let state`, `panel-state.ts:96`) y el store de eventos también (`lib/source.ts:155-160`): no hay aislamiento entre pruebas ni entre dos paneles en la misma pestaña.
- **Cambio sim/hub:** `getPanelStore()` decide una vez y `api.ts` separa `mockVerify` y `hubVerify` (`api.ts:120-181`). La carpeta está bien organizada por dominio: `verificar/`, `bitacora/`, `integridad/`, `evidencia/`, `red/`, `roles/`, `shell/`.
- **Separación lógica y vista:** `verificar/use-verify.ts` (hook) frente a `verify-view.tsx` (presentación) y `verify-page.tsx` (escenas por URL). Es la mejor separación de las tres. La bitácora simulada usa una cadena SHA-256 real (`lib/ledger.ts`, `lib/sha256.ts`).
- **Archivos de más de 400 líneas:** `partitura/partitura.tsx` (569), `verificar/verify-view.tsx` (447), `demo/demo-stage.tsx` (431), `acceso/partitura/partitura.tsx` (425). Ninguno pasa de 600.

### C: 4/5
- **Adaptador de backend:** la interfaz `Backend` en `lib/backend.tsx:15-25` (`verify`, `attack`, `audit(node)`, `quota()`, `onAudit`) tiene dos implementaciones, `makeBackend("simulado" | "hub")`. Es **la costura sim/hub más limpia de las tres**: las vistas no preguntan de dónde vienen los datos, salvo para las escenas.
- **Estado:** dos contextos pequeños, `BackendProvider` y `PanelStateProvider` (`lib/state.tsx`, 9 campos, `value` memoizado).
- **Hash:** `lib/hash.ts` implementa SHA-256 síncrono más `canon()` alineado con `common/util.py`. Pero `components/acceso/sha256.ts` es otro SHA-256 duplicado, y `acceso/ledger-sim.ts` (264 líneas) es una segunda simulación de bitácora dentro del acceso.
- **Organización:** 11 componentes sueltos en la raíz de `components/panel/` (`frontier.tsx`, `verify-workbench.tsx`, `tx.tsx` y otros) más `views/`. La organización es menos clara que la de B.
- **Archivos de más de 400 líneas:** `verify-workbench.tsx` (631), `frontier.tsx` (582), `acceso/access-form.tsx` (491), `lib/sim.ts` (466), `shell.tsx` (448), `views/ledger.tsx` (400).
- `Run.startIndex` se guarda y nunca se lee (`verify-workbench.tsx:44,112`).

---

## Eje 3. Uso de shadcn y del sistema

Los tres usan `components/ui` de verdad: A importa 24 primitivas, B 20 y C 23. No reimplementan diálogos, hojas, tablas, menús ni comandos. Los `<button>` crudos que quedan son filas clicables o enlaces de texto. Los tres también tienen **cero hex sueltos de color** en el panel. Los únicos `#` son `url(#fade-…)` de SVG (B), un texto (C) y el script de depuración de C. Solo hay un `rgba(0,0,0,0)` como destino de animación (A `views/audit.tsx:176`, B `bitacora/bitacora-view.tsx:142`).

| | Tamaños `[Npx]` arbitrarios | Archivos que importan `@/lib/motion` / que usan motion | `duration` u `ease` en línea |
|---|---|---|---|
| A | 78 (48 son `text-[15px]`) | 7 / 7 | 8 |
| B | 83 (37 `text-[15px]`, 18 `text-[11px]`) | 6 / 7 | 15 (varios `0.35` o `0.55` que deberían ser `dur.base`) |
| C | **308** (75 `text-[12px]`, 62 `text-[13px]`, 38 `text-[14px]`) | **1 / 4** | 15 (`frontier.tsx:259-287` con 0.15, 0.4, 0.5 y 0.6) |

- **A: 4/5.** Usa bien los tokens y `lib/motion`. `text-[15px]` repetido pide una utilidad o un token de tamaño.
- **B: 4/5.** Igual que A. Algunas duraciones en línea copian el valor del token en lugar de importarlo.
- **C: 2/5.** La escala tipográfica está escrita a mano en 308 lugares y la animación casi no usa `lib/motion`.

---

## Eje 4. Calidad y salud

**Comandos ejecutados (2026-11-27):**

| | `npx tsc --noEmit` | `npm test` |
|---|---|---|
| A | sin errores | 3 archivos, **58/58** pasan |
| B | sin errores | 4 archivos, **64/64** pasan (los 58 de `lib/arco` más `acceso/servicio.test.ts`) |
| C | sin errores | 3 archivos, **58/58** pasan |

**Ningún árbol tiene una sola prueba del panel.** Todas las pruebas son de `lib/arco`, que es compartida, y B suma una del acceso.

| | `any` | `@ts-*` | `eslint-disable` | TODO | `catch {}` vacío | `aria-live`/`role=status` | Etiquetas de formulario |
|---|---|---|---|---|---|---|---|
| A | 0 | 0 | 5 (todos `exhaustive-deps`) | 0 | 0 | 5 archivos | 12 |
| B | 0 | 0 | 3 | 0 | 0 | 5 archivos (9 usos) | 3 |
| C | 0 | 0 | 3 | 0 | 2 (`lib/state.tsx:56,112`) | 4 archivos | 8 |

**Parámetros de URL de depuración en producción:**

- **A:**
  - Lectores de URL: `?fuente`, `?rol`, `?estado` (verificar, integridad, evidencia), `?escena`, `?paso` y `?tx`.
  - `?estado` y `?escena` disparan **llamadas reales** cuando la fuente es el hub (ver fallo 1).
- **B:**
  - Lectores de URL: `?fuente`, `?rol`, `?demo`, `?estado`, `?paso`, `?tx` y `?ventana`.
  - Las escenas de `?estado` solo corren con la fuente simulada (`verificar/verify-page.tsx:82`: `getPanelStore().source !== "mock"`).
- **C:**
  - Lectores de URL: `?hub=real|simulado`, `?rol`, `?estado`, `?escena`, `?paso`, `?seq` y `?tx`. Las escenas exigen `sim` (`views/verify.tsx:24`).
  - **Además** `app/panel/layout.tsx:7-12` inyecta en todas las páginas del panel un `<script dangerouslySetInnerHTML>`. Si `location.search` contiene la cadena "depurar" en cualquier parte, el script **reemplaza `console.error`** y vuelca errores y stack traces en un `<pre>` fijo sobre la página. Su alcance es todo `/panel/*` y todo el build estático. Hay que quitarlo.

**Accesibilidad básica:** los tres usan `aria-label` en los botones de icono (A 27, B 22, C 28), `Field`/`FieldError`/`FieldDescription` en el formulario de verificación, `useReducedMotion` y el `Sidebar` accesible de shadcn. B anuncia más en vivo (KPIs, red, verificación e integridad). No encontré trampas de foco.

**Estados vacíos y errores:** los tres modelan los desenlaces de DISENO §4.3: límite, vencida, sin conexión, forma y política local. Así lo hacen A en `views/verify.tsx:985`, B en `lib/api.ts:25-31,151-161` y C en `verify-workbench.tsx:128-140`. El tipo `VerifyFailure` de B es el más explícito. `<Empty>` aparece en 4 archivos de A, 2 de B y 2 de C.

**Notas:**
- **A: 3/5.** Escenas de URL contra el hub real, contexto dios, verify de 989 líneas.
- **B: 4/5.** Un fallo de traspaso desde el acceso, que se arregla en una hora.
- **C: 3/5.** Script de depuración en producción, `catch {}` vacíos, `rutas` incoherentes en el acceso.

---

## Eje 5. Tamaño y complejidad

| | Archivos y líneas en `components/panel` | `app/panel` | `components/acceso` | Rutas del panel |
|---|---|---|---|---|
| A | 24 / 5,657 | 16 / 99 | 14 / 2,086 | **15** (única con `/panel/solicitudes`) |
| B | 33 / 5,327 | 15 / 78 | 14 / 1,828 | 14 |
| C | 34 / 5,212 | 15 / 86 | 11 / 1,731 | 14 |

En los tres, las páginas de `app/panel/*` son envoltorios de 4 o 5 líneas que importan una vista. Eso está bien.

- **A: 3/5.** Pocas carpetas (`lib/`, `map/`, `views/`), pero toda vista depende de `usePanel()`, con 34 campos, así que para entender una vista hay que entender el provider entero.
- **B: 4/5.** Carpetas por dominio con nombres en español que coinciden con las rutas (`verificar/` corresponde a `/panel/verificar`). Las dependencias van de la vista a `lib/` y nunca entre dominios. `roles/{operator,oversight,admin}-views.tsx` agrupa las vistas por rol, lo que encaja con la tarea de matriz de roles. Es el más fácil de leer para alguien que llega hoy.
- **C: 3/5.** Mitad de los componentes sueltos en la raíz y mitad en `views/`. El adaptador `Backend` ayuda, pero la tipografía en línea hace los JSX densos.

---

## Eje 6. Costo de adopción (horas antes de usarlo como base)

| Tarea | A | B | C |
|---|---|---|---|
| Leer la sesión del acceso (`arco.sesion`) en el panel | 1 | 1 | 1 |
| Unificar las dos tablas de roles en `lib/roles` (acceso y panel) | 3 | 2 | 3 |
| Guarda real con rutas compartidas entre roles (en lugar de "la URL te cambia de rol") | 5 | 0.5 (quitar el parche de alertas) | 5 |
| Capacidades en datos (alertas por rol, destino de la campana, solo lectura) en lugar de `role ===` | 3 | 3 | 3 |
| Flag de modo demo | 2 | 0 | 2 |
| Bloquear las escenas de URL al simulador | 1 | 0 | 0 |
| Quitar el script `?depurar` | 0 | 0 | 0.2 |
| Partir el contexto dios / partir `verify.tsx` (989) | 6 | 0 | 2 (partir `verify-workbench`) |
| Tipografía arbitraria a tokens | 1 | 1 | 5 |
| Pruebas mínimas de roles y guarda | 2 | 2 | 2 |
| **Total aproximado** | **~24 h** | **~9.5 h** | **~23 h** |

---

## (a) Piezas que vale la pena trasplantar a la base (B)

**De A:**

1. **`components/acceso/auth/{types,index,http,sim}.ts`**: la interfaz `AuthClient` con implementación simulada y HTTP, y `getAuthClient()` con `NEXT_PUBLIC_ARCO_AUTH=hub`. Es el mejor contrato para que la sesión real del hub entre sin tocar pantallas. Su `Sesion` (rol, dependencia, nombre_visible, aterrizaje, modo) es lo que `hydratePanelState` de B debería consumir.
2. **`components/panel/views/requests.tsx`** (104 líneas) más su ruta `app/panel/solicitudes/page.tsx`: la única implementación de `/panel/solicitudes` (DISENO §2.3 y §8.1). B ya la anuncia en `acceso/roles.ts:60`.
3. **`VIEW_TITLES` dentro de la tabla de modelo** (`panel/lib/model.ts:66-81`): mover los títulos de `panel-shell.tsx:220-232` de B a `roles.ts`, para que una vista nueva se dé de alta en un solo lugar.
4. **`map/recintos-map.tsx` y `map/geometry.ts`**, solo si se elige el concepto Recintos (el que DISENO §3 recomienda) como pieza central. Se monta sobre `usePanelEvents()` de B con un adaptador pequeño.
5. **`lib/model.ts` `POLICIES` y `REGISTRY`**: los datos de firmas y cuórum de `config/global_config.yaml`, ya tipados, si la vista de políticas de B tiene menos detalle.

**De C:**

1. **`components/panel/lib/backend.tsx`**: la interfaz `Backend` (`verify`, `attack`, `audit(node)`, `quota()`, `onAudit`) para reemplazar las ramas `mockVerify` y `hubVerify` de `api.ts` y `ledger.ts` de B por un solo adaptador inyectable. También resuelve el singleton de módulo de B.
2. **`components/panel/lib/hash.ts`** (`canon()` más SHA-256 síncrono alineado con `common/util.py`) si el `sha256.ts` de B no canoniza igual. Hay que verificar el hash contra el backend antes de decidir.
3. **`useLiveEvents()`** (`lib/state.tsx:65-84`): un helper limpio para separar el historial reenviado de lo vivo, útil para toasts y animaciones.

---

## (b) Fallos reales encontrados

1. **A: las escenas por URL hacen llamadas reales al hub.** `views/verify.tsx:274-333` corre la escena cuando hay `?estado=` o `?escena=` **sin comprobar la fuente**. Con `fuente=hub`, `sim?.setFlags(...)` no hace nada y `play()` manda `verify()` reales con CURPs sintéticas, que gastan cuota y escriben en la bitácora real. Con `politica` o `sin-fundamento` manda `demoUnauthorized()`, que genera un incidente real. La paleta ⌘K ofrece esas escenas (`shell.tsx:214-222`). B y C sí las limitan al simulador.
2. **B: una sesión nueva que no sea de operador cae en "Esta vista no es tuya".** El acceso redirige a `/panel/equipo`, `/panel/bitacora` o `/panel/nodo` sin `?rol=` (`acceso/pantalla.tsx:74-78`). El panel arranca con `role: "operador"` (`panel-state.ts:82`) porque no lee `arco.sesion`, y `RoleGuard` bloquea la vista (`role-guard.tsx:24-33`). En modo demo ofrece el botón "Cambiar a…", pero el traspaso está roto. Se arregla en una línea dentro de `hydratePanelState`.
3. **A y C: no hay control de acceso, solo un cambio de rol automático.** Abrir cualquier ruta convierte la sesión en el rol dueño (A `shell.tsx:313-317`, C `lib/state.tsx:104-108`). Es aceptable como "sesiones preautenticadas" de demo, pero no hay modo no-demo que lo impida, y un DPO que abre `/panel/alertas` se vuelve supervisor, en contra de DISENO §2.3.
4. **C: script de depuración en producción** (`app/panel/layout.tsx:7-12`). Cualquier URL del panel con "depurar" en la query reemplaza `console.error` y pinta los stack traces sobre la interfaz.
5. **B: hora de las alertas.** `lib/alerts.ts:36` asigna `at: Date.now()` a las alertas con `tx_id`. Al recargar, el historial que reenvía el hub aparece en la bandeja con la hora de carga, no con `e.ts`. Las alertas sin `tx` sí usan `e.ts * 1000`.
6. **A: la integridad con el hub es parcial.** `chainOfHub` (`provider.tsx:322-329`) solo compara `prev` con `hash` de la fila anterior y no recalcula `sha256(canon(body))`, así que una fila modificada en su lugar pasa como íntegra.
7. **Los tres: la máscara de CURP muestra más de lo necesario.** `slice(0,6)…slice(-2)` (A `lib/model.ts:198-201`, B `lib/api.ts:207-210`, C `lib/format.ts:15`) deja ver las 4 letras iniciales (iniciales del nombre) y el año de nacimiento. B además persiste esos trámites (folio, CURP enmascarada, `txIds`) en `sessionStorage["arco.panel.sesion"]` (`panel-state.ts:128`). Es poco, pero es dato personal derivado. Sugiero `XXXX····XX` o solo los dos últimos caracteres.
8. **Ninguna fuga de CURP completa a la URL ni al almacenamiento.** En los tres, el campo se borra al tener resultado (C `verify-workbench.tsx:147-152`, A y B muestran la versión enmascarada). Lo único que viaja en la URL es `tx_id`, que es seudónimo.
9. **Condiciones de carrera en el stream:** no encontré ninguna grave. A avanza los pasos con `events.filter(e => e.ts >= submitAt - 1 && e.node === "sejuve")` (`views/verify.tsx:142-155`). Con tráfico real de otras operadoras hacia el mismo custodio en ese segundo, el indicador puede avanzar con eventos ajenos (es solo un detalle de la interfaz). B y C se protegen contra el doble envío con un ref (B `use-verify.ts:114`, C `verify-workbench.tsx:99`). A depende de `disabled={busy}`.

---

## Distancia a la matriz

Objetivo: `docs-arco-matriz-permisos-roles.md`, de Diego Pasaye. Define 10 roles (R1 a R10, de los cuales R9 hub y R10 nodo par no son personas), 12 recursos (O1 a O12), una matriz rol × recurso con niveles ✓, ◐ y ✗ y condiciones, y una matriz funcional rol × acción o endpoint. Los tres paneles modelan 4 roles (R2 a R5), y **ninguno** tiene recursos, niveles ni condiciones como datos. En los tres, el permiso es "esta ruta aparece en el menú de este rol".

### (a) Qué tan lejos está cada modelo de expresar la matriz como datos

La forma a la que hay que llegar es algo como `{ rol, recurso, nivel: "pleno" | "parcial" | "ninguno", condicion?, alcance: { nodo, dependencia?, equipo?, proposito? } }`, más las rutas y vistas que se derivan de esa tabla.

| | Qué tiene hoy | Qué le falta | Distancia |
|---|---|---|---|
| A | Una tabla de rol a lista de rutas: `NAV` en `panel/lib/model.ts:38-59`. `routeOwner()` asigna **un solo dueño** por ruta (`model.ts:84-88`), y en el shell la ruta decide el rol (`shell.tsx:313-317`). | No tiene recursos, niveles ni alcance. El mecanismo de dueño único impide que una vista pertenezca a varios roles, y la matriz lo exige en casi todas las columnas (por ejemplo, O4 bitácora es ✓ para R4, R6 y R8 y ◐ para R3 y R5). | Lejos: hay que **rehacer** el mecanismo, no solo extenderlo. |
| B | El rol es un registro (`panel/lib/roles.ts:28-38`) con `nodo`, `home`, `nav` y `noVe`. `rolesForPath()` devuelve **una lista de roles** por ruta (`roles.ts:102-109`), y hay una guarda (`shell/role-guard.tsx`) que decide en un solo punto. | No tiene recursos, niveles ni condiciones. El acceso parcial se resuelve con un parche de código (`roles.ts:107`, que agrega DPO a `/panel/alertas`). El campo `nodo` existe, pero tipado como el literal `"sejuve"` (`roles.ts:33`). | Media: el punto de decisión ya existe. Hay que cambiar lo que devuelve `rolesForPath` de una lista de roles a `{ nivel, condicion }` y alimentarlo desde una tabla de permisos. |
| C | Una tabla de rol a rutas (`panel/lib/roles.ts:38-58`) y `roleForPath()` con **un solo dueño** (`roles.ts:68-73`). El rol se deriva de la ruta (`lib/state.tsx:104-108`). | Lo mismo que A. | Lejos, igual que A. |

### (b) Qué hay que tocar para R6, R7, R8 y R1

Las vistas que la matriz pide para los roles nuevos ya existen en buena parte, pero como vistas exclusivas del DPO:

- **Integridad y verificación de cadena:** la necesitan R4, R6 y R8 (y R5 de forma parcial).
- **Políticas y firmas:** la necesitan R4 y R7.
- **Incidentes:** R4, R5, R6 y R8.
- **Evidencia:** R4 y R8 de forma plena, R3, R5 y R6 de forma parcial.

Así que **la clave es poder compartir rutas**, más que crear vistas nuevas.

- **A:**
  - Archivos de roles: `acceso/auth/types.ts`, `acceso/auth/roles.ts` (más alias), `panel/lib/model.ts`, `panel/provider.tsx:269` (toasts), `panel/shell.tsx:280-282` (campana). Son 5 archivos.
  - Además hay que **reemplazar `routeOwner` y el cambio de rol automático por una guarda**. Sin eso, un auditor que abre `/panel/integridad` se convierte en DPO.
  - Vistas nuevas: una consola de ataques para R6 (hoy el botón "Consultar predial a Finanzas" vive en la vista del operador, `views/verify.tsx:476-480`), una vista de checkpoints para R8 y una de quórum o firma para R7. `POLICIES[].firmas` (`model.ts:116,132-136`) ya tiene el estado de firma por firmante y es la mejor base para R7.
  - Unas 14 a 16 h.
- **B:**
  - Archivos de roles: `acceso/roles.ts`, `panel/lib/roles.ts` (unión, `ROLES`, `ROLE_ORDER`, `isRoleId`), `lib/alerts.ts:63`, `shell/panel-shell.tsx:121`. Son 4 archivos.
  - Compartir integridad, políticas, incidentes y evidencia es agregar la ruta al `nav` de cada rol. La guarda ya lo acepta.
  - Vistas nuevas: la consola de ataques de R6 (hoy `unauthorizedPredial` está en `lib/api.ts:187` y se usa desde la vista del operador y la demo), checkpoints para R8 y firmas para R7. `roles/` ya agrupa las vistas por rol (`admin-views.tsx`, `oversight-views.tsx`), y ahí caben `security-views.tsx` y `audit-views.tsx`.
  - Unas 8 a 10 h.
- **C:**
  - Archivos de roles: `acceso/roles.ts`, `panel/lib/roles.ts`, `lib/state.tsx:53,55`, `shell.tsx:274,306,347`. Son 4 archivos.
  - Igual que A, hay que reemplazar el rol derivado de la ruta por una guarda.
  - Mismas vistas nuevas que en A y B.
  - Unas 14 a 16 h.
- **R1, ciudadano (en los tres):**
  - Es una **superficie pública fuera de `/panel`** (por ejemplo `/rastreador`). No lleva shell de funcionario ni sesión del hub, y en producción lleva CAPTCHA (C32).
  - Ninguno la tiene. Lo más cercano es `views/requests.tsx` de A (`/panel/solicitudes`), que es el lado del DPO de una solicitud ARCO.
  - Es igual de cara en los tres: una ruta y una vista nuevas, más un endpoint que el backend todavía no tiene (brecha B4 de la matriz). Lo único que conviene de la base es que su tabla de roles pueda declarar "pública, sin sesión", y B, con `rolesForPath` devolviendo `null` o `"demo"`, ya tiene esa forma de excepción.

### (c) Cómo se expresarían los accesos parciales (◐)

Ejemplos de la matriz: "el supervisor ve la bitácora solo de su equipo" (nota 10), "el admin ve incidentes pero no decisiones" (nota 11), "el DPO ve aserciones solo para exportar" (nota 7).

- **A y C:** no hay dónde expresarlos. La única forma hoy son condicionales en la vista. A ya lo hace para la campana (`shell.tsx:281`: `role === "admin" ? a.tecnico : role === "supervisor" ? a.kind === "alerta" : true`), y C igual en `shell.tsx:347`. Cada ◐ nuevo agregaría otro `role ===` suelto, que es justo lo que hay que evitar.
- **B:** el patrón ya está a medias. `/panel/alertas` es compartida y filtrada: la guarda la abre a supervisor y DPO, y la vista ajusta su contenido (`roles/oversight-views.tsx:201`). Para pasarlo a datos:
  1. `rolesForPath(path)` pasa a devolver `{ rol → { nivel, filtro } }`, desde una tabla `PERMISOS[rol][recurso]`.
  2. Un hook `useAcceso(recurso)` devuelve `{ nivel, filtro }` y la vista aplica el filtro. Por ejemplo, `filtro: { officer_ref: equipo }` para el supervisor y `filtro: { campos: ["reason", "iso"] }` para el admin.
  3. `RoleGuard` sigue siendo el único lugar que decide si la vista se ve.

  Son unas 3 h sobre B.

### (d) Alcance por nodo

**Todo está fijo a SEJUVE en los tres:** 56 literales `"sejuve"` en el panel de A, 61 en B y 49 en C.

- A tiene `"SEJUVE"` escrito en el shell (`shell.tsx:349`) y en las personas.
- B tiene el campo `nodo: "sejuve"` en cada rol (`roles.ts:33,45,57,69`). Es el único que lo modela como dato, aunque con el tipo literal.
- C tiene la constante `NODE_HOME` (`roles.ts:65`), que el shell usa en un solo lugar (`shell.tsx:158,319`).

El backend ya es por nodo: PR 58 crea `Auth(node_id)` y la base `auth.db` por nodo, y el `officer_ref` sale como `{node}:op:…`. La matriz pide un DPO por dependencia (R4). Pasar a "nodo de la sesión" es más fácil en B, porque cambia el tipo de `nodo` a `NodeId` y lo llena desde la sesión, y en C, porque `NODE_HOME` pasa a venir de la sesión. En A está repartido.

Ninguno modela **equipo ni propósito**. PR 58 ya devuelve `purpose_codes` por sesión, pero en los tres el propósito es una constante: A `lib/model.ts:96`, B `lib/api.ts:14`, C `lib/sim.ts:23`.

### PR 58: "Acceso con TOTP, sesiones y permisos por rol" (lizlandin)

**Nota: el PR está MERGED, no abierto** (`gh pr view 58`: `state: MERGED`, rama `protocol/login-totp-roles`). Lo que define (`node/auth.py`, `node/app.py`, `hub/app.py`):

- `POST /api/officer/auth/login {username, password, totp}` en una sola petición. Devuelve `{access_token, token_type: "bearer", expires_in: 1800, officer_ref, role, purpose_codes, demo_label}`.
- `GET /api/officer/auth/session` y `POST /api/officer/auth/logout`. Todas las llamadas llevan `Authorization: Bearer …`, y la nota del PR pide **guardar el token solo en memoria**.
- Roles del backend: `operador_tramite`, `supervisor_area`, `dpo`, `admin_nodo`. Los tres paneles usan `operador`, `supervisor`, `dpo` y `admin`, así que hace falta una tabla de equivalencias en cualquier base.
- Permisos que impone el servidor:
  - `/api/verify` y `/api/demo/unauthorized` exigen `operador_tramite` y un propósito de la sesión.
  - `/api/audit` exige `dpo` o `supervisor_area`.
  - `/api/registry/refresh` exige `admin_nodo`.
  - Fallar el login responde `401 LOGIN_FAILED` o `429 LOGIN_LOCKED`. Una acción fuera del rol responde `403 ROLE_FORBIDDEN`.
- `ARCO_DEMO_MODE=1` **solo pone la etiqueta**: no hay `/api/auth/demo` ni sesiones preautenticadas.

Lo que esto implica para cada base:

1. **El selector de rol "Modo demo, sesiones preautenticadas" no funciona contra el hub real en ninguna de las tres.** Con el backend nuevo, cambiar de rol es volver a iniciar sesión.
   - B lo absorbe mejor: tiene el flag `demo` (`panel-state.ts:65`), oculta el selector y las vistas de demo cuando está apagado (`panel-shell.tsx:96,108`), y su guarda muestra "Esta vista es de X" en lugar de cambiar el rol.
   - En A y C, el cambio de rol automático por URL hace que la interfaz finja un rol que el servidor no tiene. La interfaz mostraría la bitácora a un operador y el servidor respondería 403.
2. **Token en las llamadas:** `@/lib/arco/client.ts` (que es compartida) no acepta encabezados (`client.ts:88-95,120`), pero sí acepta `opts.fetch`. Un `fetch` envuelto que agregue `Authorization` lo resuelve sin tocar la capa.
   - **C** es quien lo inyecta en menos lugares: un solo adaptador, `makeBackend("hub")` en `lib/backend.tsx:55-60`.
   - **B** lo inyecta en `hubVerify` y `unauthorizedPredial` (`lib/api.ts`) y en `useHubAudit` (`lib/ledger.ts:144`), que son 3 llamadas.
   - **A** lo inyecta en `provider.tsx:177-190,240-248`.
3. **Rol de la sesión en el panel:** en B es una función, `hydratePanelState` (`panel-state.ts:135`), que puede llamar a `GET /auth/session` y guardar el token en el store de memoria. El store es un singleton de módulo y no persiste el token, que es justo lo que pide el PR. En C es `initialRole()` más el `pathRole` que hay que quitar. En A es el `useEffect` de `provider.tsx:157-163` más quitar el cambio de rol automático del shell.
4. **Pantalla de acceso:** solo **A** tiene un cliente HTTP real (`acceso/auth/http.ts`). Apunta a rutas y campos que no existen (`/api/auth/login/` con `usuario`, `contrasena` y `codigo`, más `/api/auth/config/`, `/api/auth/demo/` y `/api/health`), pero ajustarlo es cambiar un archivo: rutas, nombres de campo, mapear `LOGIN_FAILED` a `CREDENCIALES` y `LOGIN_LOCKED` a `BLOQUEADO`, y quitar la variante de dos pasos y la de demo. B (`acceso/servicio.ts`) y C (`acceso/auth-sim.ts`) definen la interfaz, pero solo tienen la implementación simulada.
5. **Errores 403 `ROLE_FORBIDDEN`:** ninguno lo maneja como caso propio. B tiene `VerifyFailure.politica_local` para los 403 con código (`lib/api.ts:160`), que es lo más cercano.

**Con menos fricción se conecta B**, con estos trasplantes: el `acceso/auth/http.ts` de A ya ajustado y el patrón de `fetch` autenticado concentrado en un adaptador, como `lib/backend.tsx` de C. C gana en el punto 2 y A en el punto 4, pero los dos pierden en los puntos 1 y 3, que son los que cambian el comportamiento visible.

**Contradicción entre la matriz y PR 58, para que el equipo la resuelva:**
- La matriz (§5) da `POST /api/demo/unauthorized` **solo a R6** (cibersec). El PR lo exige a `operador_tramite` (`charge_query` dentro de `demo_unauthorized`), y no existe el rol R6 en `node/auth.py:ROLES`.
- La matriz da `/api/audit` a R6 y R8 de forma plena y a R5 de forma parcial. El PR solo lo abre a `dpo` y `supervisor_area`.

Si la base sigue la matriz, el backend tiene que agregar esos roles. Si sigue el PR, el botón de ataque se queda en la vista del operador.

### Costo extra para llegar a la matriz (sobre el eje 6)

| Tarea | A | B | C |
|---|---|---|---|
| Tabla `PERMISOS[rol][recurso] → { nivel, condicion, alcance }` y guarda alimentada por ella | 6 (sin guarda previa) | 3 | 6 |
| R6, R7 y R8 con vistas compartidas y nuevas | 10 | 7 | 10 |
| Alcance por nodo y propósito desde la sesión | 3 | 1.5 | 2 |
| Conectar con PR 58 (acceso, token en memoria, rol de sesión, 403) | 4 | 4 (con `http.ts` de A) | 5 |
| R1, superficie pública (igual en los tres) | 6 | 6 | 6 |
| **Subtotal matriz** | **~29 h** | **~21.5 h** | **~29 h** |
| **Total con el eje 6** | **~53 h** | **~31 h** | **~52 h** |

---

## Tabla de notas

| Eje | A (Recintos) | B (Partitura) | C (Frontera) |
|---|---|---|---|
| 1. Roles y permisos (hoy) | 2 | **4** | 2 |
| 1b. Distancia a la matriz y a PR 58 | 1 | **3** | 1 |
| 2. Arquitectura y límites | 3 | **4** | **4** |
| 3. shadcn y sistema | **4** | **4** | 2 |
| 4. Calidad y salud | 3 | **4** | 3 |
| 5. Tamaño y complejidad | 3 | **4** | 3 |
| 6. Costo de adopción | ~24 h | **~9.5 h** | ~23 h |
| 6b. Con la matriz y PR 58 | ~53 h | **~31 h** | ~52 h |
| **Promedio (ejes 1, 1b, 2-5)** | 2.7 | **3.8** | 2.5 |

## Veredicto

**Base: B (`e2-panel`).**

1. Es la única con una guarda de rutas de verdad (`RoleGuard`) y con rutas que pueden pertenecer a varios roles (`rolesForPath` devuelve una lista). La matriz de Diego lo exige en casi cada recurso: integridad para R4, R6 y R8, políticas para R4 y R7, incidentes para R4, R5, R6 y R8. A y C, con dueño único por ruta, tienen que rehacer ese mecanismo.
2. El rol entra por una sola función (`hydratePanelState`), y su flag de demo apagable es lo que necesita PR 58 (ya fusionado: sesiones Bearer y sin cuentas preautenticadas). En A y C, el cambio de rol automático por URL dejaría a la interfaz fingiendo roles que el servidor rechaza con 403.
3. Modo demo como estado (que se puede apagar), store con acciones con nombre y carpetas por dominio: es la más fácil de leer y de extender.
4. Ninguno expresa la matriz como datos (recursos, niveles ◐ y alcance por nodo). B es el que más se acerca: un punto de decisión, `nodo` como campo y un patrón de "vista compartida y filtrada". Son unas 31 h en total, frente a unas 52 h de A o C.
5. Trasplantes: `acceso/auth/http.ts` y `/panel/solicitudes` de A, el adaptador `Backend` de C (como punto único para el token) y `POLICIES[].firmas` de A como base para la vista de R7.

**Confianza:** media-alta (75 %) en lo que toca al código. La matriz y PR 58 refuerzan la elección: los dos castigan el modelo "la ruta decide el rol". No evalué el resultado visual ni corrí la app (no hubo build ni dev). Las notas de los ejes 3 y 5 se basan en métricas y lectura, no en pantalla.

**Qué me haría cambiar de opinión:**
- Si el equipo decide que la pieza central tiene que ser **Recintos** y que el mapa de A (`recintos-map.tsx`, 766 líneas) no se puede portar sin su provider. Aun así, preferiría portar el mapa a B antes que adoptar el modelo de roles de A.
- Si la sesión real va a ser una cookie HttpOnly que exija lógica de servidor o middleware. Con `output: "export"` ninguno lo resuelve, y la ventaja de B se reduce a la guarda en el cliente.
- Si el equipo decide que los permisos se resuelven **solo en el servidor** (PR 58 más extensiones) y el panel únicamente pinta lo que el servidor permite (por ejemplo, un `GET /auth/session` que devuelva la lista de vistas). Entonces la tabla de permisos del cliente pierde peso y C, con su adaptador `Backend`, quedaría casi empatado con B.
- Si el singleton de módulo de B (`panel-state.ts`, `source.ts`) da problemas reales con pruebas o con varias pestañas. Entonces el adaptador `Backend` de C pasaría de "trasplante" a "requisito", y C subiría en el eje 2.
