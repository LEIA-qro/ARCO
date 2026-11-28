# Acceso (login) de ARCO: diseño

> **Nota (27-nov):** las referencias a "zoom al 150 %" de este documento parten de una línea del blueprint que no tiene sustento (nadie midió la sala ni el proyector). No es un requisito. Lo que sí lo es: que se lea desde el fondo de la sala a 1920×1080 y a 1366×768. Cualquier breakpoint o tamaño justificado con el 150 % queda pendiente de revisar.

Ronda de ideación, 27-nov-2026. Superficie: la pantalla de acceso del panel (`/acceso`).
Base: `doc/design/BRIEF.md`, `doc/design/referencia-orchestrator.md` §B (solo composición y mecánica),
`BLUEPRINT.md` §1 fila 19, §2.Q5, §2.Q7, C18, C29 y C32, issue #16, `common/schemas.py`, `common/audit.py`,
`config/policies.json`, `hub/app.py`.

Lo que se toma de la referencia: la rejilla de dos columnas (display que ocupa lo que sobra, formulario en una
columna de hasta 30 rem), la anatomía del formulario (etiqueta, input de 44 px, alerta en región `aria-live`, botón
a todo el ancho con estado de carga, ojo de contraseña accesible), la lista permitida de mensajes de error, la
simulación acotada con un solo estado, `aria-hidden` + `inert` en el display y el apagado con movimiento reducido.
Lo que no se toma: el contenido de la escena (una consola de producto inclinada), el fondo aurora, el cursor falso,
textos, marca y lógica de autenticación.

---

## 0. Qué tiene que lograr esta pantalla

Es la primera pantalla que ve el jurado si alguien abre el panel, y la única donde nadie está operando: hay medio
monitor libre. Tiene tres trabajos, en este orden:

1. **Dejar entrar al funcionario correcto** con contraseña + TOTP, con bloqueo tras 5 intentos y sin revelar si un
   usuario existe (C29). Para el auditor ISO esto es A.5.17 (información de autenticación) y A.8.5 (autenticación
   segura); lo va a probar.
2. **En escenario, no estorbar:** entrar a cualquier rol en un clic, con la etiqueta "Modo demo" imposible de pasar
   por alto (C18: nadie teclea ni enrola un QR en vivo).
3. **Explicar ARCO en 10 segundos** a quien todavía no ha entrado, con algo que salga del sistema: la idea de
   *verificar sin copiar*.

Una restricción que manda sobre el display: **antes de iniciar sesión no se puede mostrar el stream real.**
`/events` lleva metadatos (quién consultó a quién, cuándo, con qué propósito, qué se negó), y eso, aunque no traiga
CURP, es información operativa. Mostrarla a cualquiera que abra `/acceso` es justo el tipo de fuga que un hacker ético
del jurado señalaría. Por eso el display de acceso corre con un **bucle sintético** etiquetado, y el stream real solo
entra cuando hay una sesión de Modo demo activa (ver §2.6). De paso: hoy `/events` no pide sesión en `hub/app.py`; eso
hay que cerrarlo en el hub, no aquí (ver §4).

---

## 1. Conceptos del display

Los tres comparten la rejilla y el formulario. Cambia lo que vive en la columna izquierda.

### Concepto A: "La red, en reposo"

**La idea:** el mismo mapa de red del panel (#24), inclinado con la técnica afín, corriendo una simulación tranquila
de consultas entre las cuatro dependencias y el directorio.

- **Qué se ve:** los 5 nodos (SEJUVE, Registro Civil, CEA, Finanzas y el directorio arriba), aristas tenues, y debajo
  del mapa una sola línea de texto que traduce el último evento: *"SEJUVE preguntó a Registro Civil si una persona
  tiene entre 18 y 29 años. Respuesta firmada: sí."*
- **Qué se mueve:** un paquete cada 2.8 s (el ritmo de demo de la referencia). Ida en azul medio, regreso con un
  pequeño sello en verde; las consultas a Finanzas sin política se detienen en la puerta del nodo, rebotan y el nodo
  destella en rojo. La inclinación sigue al cursor con `spring.soft` y umbral de reposo.
- **Datos:** bucle sintético que emite objetos con la forma exacta de `HubEvent`. En Modo demo, el stream real.
- **Sin conexión:** no le afecta (es sintético). **Movimiento reducido:** mapa plano sin inclinación, las últimas 5
  aristas encendidas y la línea de texto cambiando cada 6 s con un fundido.
- **Por qué es de ARCO:** es literalmente la topología del sistema: sin nodo central en el camino del dato (C34).
- **En contra:** el jurado ve el mapa en el pitch y en el panel; en el login sería la tercera vez y la menos legible
  (nodos chicos, sin explicación). Explica *que hay una red*, no *qué la hace distinta*.

### Concepto B: "La cadena"

**La idea:** la bitácora encadenada escribiéndose sola, y cada cierto tiempo alguien intenta alterarla y la cadena lo
delata.

- **Qué se ve:** una columna de entradas en Geist Mono, como líneas de un libro de registro:
  `0418 · 14:02:11 · SEJUVE → Registro Civil · SEJUVE-JUVENTUDES-2026 · permitido`, y a la derecha de cada una
  `prev 3f9a…c1` y `hash 8b07…e2`. Los primeros 4 caracteres del `hash` de una entrada y del `prev` de la siguiente se
  resaltan igual y los une una línea fina: se ve cómo cada entrada "agarra" a la anterior.
- **Qué se mueve:** cada 3.5 s entra una entrada nueva desde abajo (`fadeUp`) y se traza su enlace (0.35 s, `ease.out`).
  Cada ~40 s, un *beat* de manipulación: el texto de una entrada vieja cambia de `denegado` a `permitido` letra por
  letra, su hash se recalcula a la vista, el enlace con la siguiente se pone rojo y se corta, y aparece al pie:
  *"Cadena rota en la entrada 0412. Detectado por el verificador."* A los 4 s se restaura (*"Restaurada desde el
  último punto de control"*) y sigue.
- **Datos:** sintético, con SHA-256 real calculado en el navegador sobre la misma forma de cuerpo que
  `common/audit.py` (`ts, node, …, seq, prev`). Ojo: `crypto.subtle` solo existe en contexto seguro; en
  `127.0.0.1` sí, pero si alguien abre el panel por la IP de la LAN con `http`, no. Hay que llevar una
  implementación de SHA-256 en JS como respaldo (son ~100 líneas) o precalcular la cadena. El stream real no sirve
  aquí: `HubEvent` no trae hashes; los hashes viven en `/api/audit`, que es del DPO.
- **Sin conexión:** no le afecta. **Movimiento reducido:** lista fija de 8 entradas con sus enlaces dibujados y la
  entrada rota ya marcada, con el texto del verificador visible.
- **Por qué es de ARCO:** responde la pregunta 6 del blueprint (*"una cadena de hashes no sirve si root la
  reescribe"*) antes de que la hagan.
- **En contra:** explica integridad, no minimización. Un juez de finanzas ve hexadecimales y se pierde. Es el mejor
  material para la vista del DPO, no para la puerta.

### Concepto C: "Lo que cruza" (recomendado)

**La idea:** la anatomía de una consulta, en cámara lenta: los datos personales se quedan quietos en su lugar y lo
único que viaja es un sobre sellado de ida y un "sí" o "no" firmado de regreso.

- **Qué se ve:** tres zonas en horizontal, con mucho aire y tipografía grande (se lee desde el fondo de la sala):
  1. **Izquierda, "Expediente en SEJUVE":** la ficha del trámite con los nombres de los campos y valores tapados
     (`CURP  ••••••••••••••••••`, `Cuenta CEA  ••••••••`, `Folio  SEJ-2026-…`). Debajo, en pequeño: *"Se queda aquí."*
  2. **Centro, el carril:** una línea horizontal con dos puertas (una por nodo). Por ella viaja el **sobre**: un
     rectángulo con esquina doblada que lleva escrito afuera solo lo que es metadato (`para: Registro Civil`,
     `propósito: SEJUVE-JUVENTUDES-2026`, `política: POL-SEJUVE-RC-001`) y adentro un relleno de bytes que cambian
     (`kem_ct`, `ct`) en Geist Mono a baja opacidad. Es la forma visual de `Envelope`.
  3. **Derecha, "Registro Civil":** la base del dueño del dato, que tampoco se mueve, y la **respuesta firmada**
     que sale de ella: `edad_en_rango → sí`, `firmado por registro_civil`, `dato al 27-nov-2026`. Es la forma visual
     de `Assertion`.
- **Al pie, dos contadores** en Geist Mono tabular: `Consultas respondidas 1 284` (sube con `CountUp` en cada ciclo) y
  `Datos personales que cruzaron 0`. **El cero nunca se mueve.** Ese contraste es el remate y es el mismo KPI del
  panel (#24), así que la puerta y el panel cuentan lo mismo.
- **Qué se mueve, por escenas** (cada escena dura ~7 s con *beats* separados por `ACTION_GAP` = 0.7 s; el ciclo
  completo, ~30 s):
  1. **Edad, permitido.** El sobre se cierra en el expediente (los campos se atenúan un instante: *"la CURP va
     cifrada, solo para Registro Civil"*), cruza el carril (1.1 s, `ease.inOut`), entra por la puerta, y de la
     derecha sale el "sí" firmado que hace el viaje de regreso. Al llegar, un sello pequeño (el glifo J1 en trazo) se
     estampa con `spring.snappy`. Texto de escena: *"SEJUVE no recibe la fecha de nacimiento. Recibe un sí firmado."*
  2. **Domicilio, permitido.** Igual contra CEA con `cuenta_activa_en_municipio → sí`. Texto: *"CEA confirma que la
     cuenta está activa en Querétaro. La dirección no sale."*
  3. **Fuera de rango.** Contra Registro Civil, la respuesta es `edad_en_rango → no`, también firmada. Texto:
     *"Un no también va firmado, y no dice por qué."* (Es la regla de C29 de no ser oráculo de existencia, dicha sin
     tecnicismos.)
  4. **Pregunta sin fundamento.** SEJUVE manda un sobre a Finanzas pidiendo `adeudo_predial`. El sobre llega a la
     puerta y no entra: se detiene, retrocede 12 px con `spring.snappy` y la puerta se marca en rojo con el código
     `POLICY_NO_PURPOSE` en mono. Texto: *"Finanzas no responde: no hay una finalidad legal registrada. Queda en las
     dos bitácoras."*
  El contador de "Datos personales que cruzaron" se mantiene en 0 en las cuatro, incluida la denegada.
- **Datos:** un bucle sintético de cuatro escenas construido con los contratos reales: los nombres de campo salen de
  `subject_fields`, los predicados y `policy_id` de `config/policies.json`, los códigos de rechazo de `DenyCode`. Ningún
  valor personal se dibuja nunca, ni ficticio: los valores van tapados con puntos. Así no hay una CURP falsa que
  alguien fotografíe y crea real.
  En **Modo demo con sesión activa**, si llega un evento real por `/events`, interrumpe el bucle al terminar la
  escena actual y se dibuja con sus metadatos reales (`node`, `peer`, `purpose_code`, `decision`, `reason`, `iso`):
  una chapa pequeña en la esquina pasa de `Simulación` a `En vivo`. Con eso, si el presentador vuelve a la pantalla
  de acceso a mitad del pitch, la consulta que acaba de hacer aparece ahí.
- **Sin conexión:** el bucle es local y sigue igual. En Modo demo, si el stream se cae, la chapa vuelve a
  `Simulación` y no se muestra ningún error en el display (el error, si importa, va en el formulario; ver §2.5).
- **Movimiento reducido:** nada viaja. Se muestra el cuadro final de la escena 1 (sobre en la puerta de Registro
  Civil, "sí" firmado ya en el expediente) y debajo, como texto estático, las cuatro frases de escena en una lista.
  Se lee completo sin animación. Las escenas no rotan solas (un cambio automático de contenido también es movimiento).
- **Por qué es de ARCO:** el producto es exactamente esto: el dato se queda con su dueño, viaja un sobre que solo el
  destinatario puede abrir, regresa una afirmación firmada y lo indebido se rechaza y se registra. Ningún otro sistema
  tiene este dibujo. Y lo entiende la gente de finanzas: no hay hexadecimal hasta que uno se acerca.

### Recomendación: C, "Lo que cruza"

- Es el único de los tres que explica **qué hace distinto a ARCO** (minimización) y no solo que existe una red (A) o
  que la bitácora es íntegra (B).
- Es lo que más se nota en un proyector: tres zonas grandes, un objeto en movimiento, frases cortas. A tiene nodos
  chicos; B, texto mono denso.
- Lo que en su quietud es el mensaje (los campos no se mueven, el contador se queda en 0) es difícil de lograr con
  decoración.
- Las piezas que crea (sobre, sello, chapa "Simulación / En vivo", simulador de escenas) sirven después en el panel
  (detalle de una consulta) y en el pitch (la escena de "qué viaja"). A no se pierde: el mapa sigue siendo el centro del
  panel y del pitch. B se queda para la vista del DPO.

---

## 2. Cómo funciona

### 2.1 Para quién

| Rol | Ejemplo en la demo | Puede | No puede | Aterriza en |
|---|---|---|---|---|
| Operador de trámite | `sejuve.op01` (SEJUVE) | Consultar con folio para sus propósitos asignados | Ver bitácoras, cambiar políticas | `/panel/tramite`: pantalla del funcionario (#25), foco en el campo Folio |
| Supervisor de área | `sejuve.sup01` (SEJUVE) | Revisar la actividad de su equipo y sus alertas (rate limit, #14) | Consultar fuera de su propósito | `/panel/actividad`: actividad del equipo, alertas abiertas arriba |
| Oficial de Protección de Datos (DPO) | `sejuve.dpo` (ver decisión 5) | Leer bitácoras, verificar la cadena, exportar el paquete de evidencia (#18), cofirmar políticas | Consultar | `/panel/bitacora`: bitácora y verificación de cadena, con el botón "Paquete de evidencia" |
| Admin de nodo | `rc.admin` (Registro Civil) | Rotar certificados, configurar el nodo | Consultar o ver resultados | `/panel/nodo`: estado del nodo, certificados y su vigencia |

Los nombres de ruta son una propuesta: el diseñador del panel decide la estructura; esta pantalla solo necesita saber
la ruta de aterrizaje por rol (una tabla en `lib/roles.ts`, ver §3). Si llega con `?volver=/panel/...` y el rol tiene
acceso a esa ruta, va ahí; si no, a la de su rol. `volver` solo acepta rutas internas que empiecen con `/panel/`
(evita redirecciones abiertas).

Usuario, no correo: los funcionarios del estado no siempre tienen correo institucional único, y un correo en pantalla
es un dato personal más.

### 2.2 Composición

- `min-h-dvh`; desde `md` (768 px), `grid-cols-[1fr_minmax(0,28rem)]`; desde `xl`, `minmax(0,30rem)`. **El
  display a la izquierda, el formulario a la derecha.**
- El corte en `md` y no en `lg` es a propósito: una laptop de 1366 px con zoom al 150 % deja ~910 px de ancho CSS. Con
  el corte de la referencia (`lg`, 1024) el display desaparecería justo en la demo. Entre `md` y `lg` el display
  reduce las tres zonas a dos líneas (expediente arriba, carril y dueño abajo) y oculta las frases de escena; el
  contador se queda.
- Por debajo de `md`: banda superior de 96 px con el glifo y una frase fija (*"Verificar sin copiar."*) y el
  formulario debajo. Sin animación.
- Columna del formulario: `flex flex-col justify-center`, contenido en `max-w-sm`. Arriba el lockup de ARCO (mínimo
  24 px de alto, según `doc/brand/final/README.md`). Abajo, pegado al pie de la columna, el **indicador del hub** (§2.5) y la versión del build en
  mono (`web 3f9a1c2 · 27-nov`), útil para el equipo cuando algo falla.
- Nada centrado en la página: el display está alineado arriba-izquierda con su propio margen, el formulario centrado
  solo verticalmente en su columna.

### 2.3 Camino real: contraseña + TOTP

La pantalla tiene dos pestañas arriba del formulario, **Acceso** y **Modo demo**. La segunda solo existe si el hub
arrancó con la bandera de demo (`GET /api/auth/config → { demo: true }`). Sin la bandera, no hay pestaña ni ruta: un
despliegue normal no puede entrar en Modo demo.

**Paso 1, credenciales.**
1. Título: **Entrar a ARCO**. Debajo, en `text-muted-foreground`: *"Acceso para personal autorizado de las
   dependencias."*
2. Campo **Usuario** (`autocomplete="username"`, `autocapitalize="none"`, `spellcheck=false`), campo
   **Contraseña** (`autocomplete="current-password"`) con botón de mostrar/ocultar dentro del input
   (`aria-pressed`, `aria-label` "Mostrar contraseña" / "Ocultar contraseña").
3. Si Bloq Mayús está activo con el foco en la contraseña: aviso en línea *"Bloq Mayús está activado."*
4. Botón **Continuar**, a todo el ancho, `size="lg"`.
5. Sin enlace de "¿Olvidaste tu contraseña?": en el estado la reposición la hace el área de TI, no una pantalla
   pública. En su lugar, texto pequeño fijo: *"¿Sin acceso? Pide a la administración de tu dependencia que restablezca
   tu cuenta."*

**Paso 2, código.**
1. El formulario cambia en su lugar (no hay navegación): el usuario aparece arriba en una fila con un botón
   **Cambiar** que regresa al paso 1 sin borrar el usuario.
2. Título: **Código de verificación**. Texto: *"Escribe los 6 dígitos que muestra tu aplicación de autenticación."*
3. `InputOTP` de 6 casillas en dos grupos de 3, `inputMode="numeric"`, `autocomplete="one-time-code"`, acepta pegar.
   Al completar el sexto dígito se envía solo; el botón **Entrar** queda para quien prefiera hacer clic.
4. Al entrar: fundido de salida del formulario (`dur.base`, `ease.in`) y `router.replace` a la ruta del rol.

**Cómo valida el servidor** (decisión 2, recomendación): el paso 1 **no llama al servidor**; solo comprueba que los
campos no estén vacíos y guarda usuario y contraseña en memoria del componente. El paso 2 envía los tres datos juntos
en una sola petición. Ventaja: la pantalla no puede revelar si la contraseña era correcta (un TOTP incorrecto y una
contraseña incorrecta producen la misma respuesta), así que una contraseña robada no se puede "probar" sin el
segundo factor. Es la variante que un auditor espera ver. La desventaja es que alguien con la contraseña mal escrita se
entera hasta después del código; se compensa con el texto del error, que ofrece volver.

La alternativa convencional (el paso 1 valida la contraseña y el paso 2 el código) permite distinguir "TOTP
incorrecto" como estado propio. Los textos de ambas variantes están en §2.5.

**Reglas del servidor que la pantalla da por hechas** (#16, C29): 5 intentos fallidos → bloqueo de 5 min, registrado
en la bitácora con `iso: ["A.5.17", "A.8.5"]`. El contador cuenta igual para un usuario que no existe (si no, el
bloqueo mismo revela qué usuarios existen). Un TOTP fallido cuenta como intento. Ventana de TOTP de ±1 periodo (30 s)
por el reloj de las laptops. La sesión es una cookie `HttpOnly; SameSite=Strict`; `officer_ref` sale de ella y deja de
venir en el body (#16).

### 2.4 Camino de escenario: Modo demo

1. Pestaña **Modo demo**, con una chapa ámbar al lado del nombre. Al abrirla, el título cambia a **Entrar como** y el
   texto a: *"Sesiones preparadas para la presentación, con datos ficticios. No se usan contraseñas ni códigos."*
2. Selector de **4 filas** (no tarjetas), una por rol. Cada fila: el nombre del rol en grande, la dependencia en mono
   (`SEJUVE`, `Registro Civil`) y una línea con lo que puede y lo que no, tomada de §2.Q7:
   - **Operador de trámite** · SEJUVE · *"Consulta con folio. No ve bitácoras."*
   - **Supervisor de área** · SEJUVE · *"Revisa la actividad del equipo. No consulta fuera de su propósito."*
   - **Oficial de Protección de Datos** · SEJUVE · *"Lee la bitácora y exporta evidencia. No consulta."*
   - **Admin de nodo** · Registro Civil · *"Configura el nodo. No consulta ni ve resultados."*
   Ver el "no puede" de cada rol en la misma pantalla es, de paso, la demostración de mínimo privilegio (A.5.15,
   A.8.2) antes de entrar.
3. Atajos para el presentador: `1`–`4` seleccionan y `Enter` entra (se anuncian con `Kbd` al lado de cada fila).
   Clic en una fila también entra directo.
4. Al entrar: misma salida que el camino real y aterrizaje según la tabla de §2.1.
5. En el panel, una franja ámbar fija arriba: **Modo demo · Operador de trámite · SEJUVE**, con un menú **Cambiar
   rol** que abre el mismo selector sin volver a esta pantalla. Esa franja es responsabilidad del panel, pero el
   componente es el mismo (`RoleSwitcher`).
6. El servidor emite un evento en la bitácora por cada entrada en Modo demo (`reason: "demo_session"`): que la
   demo deje rastro como cualquier acceso.

**Por qué ámbar.** Es el único uso del acento en esta pantalla y tiene una función: marcar *"esto es una demostración"*
sin que se confunda con permitido (verde) ni bloqueado (rojo), y sin pelear con el marino de la marca. Si el ámbar no se
aprueba como acento, la franja debe seguir siendo inconfundible por forma (franja completa con texto), no solo por
color.

**Entrada directa desde el pitch:** `/acceso?demo=operador` selecciona la fila del operador y deja el foco en
**Entrar**, pero no entra sola (decisión 4). Si el hub no tiene la bandera de demo, el parámetro se ignora.

### 2.5 Estados y textos exactos

Todos los errores del formulario aparecen en una región `aria-live="assertive"` arriba del botón, como `Alert`
destructivo con `role="alert"`, que entra con `card-in` (0.25 s). Los inputs afectados llevan `aria-invalid` y el foco
regresa al primero que hay que corregir. Los avisos que no son error del usuario (sesión vencida, hub) van como
`role="status"` en tono neutro. Solo los códigos de esta lista tienen texto propio; **cualquier otra respuesta del
servidor muestra el error genérico**.

| Estado | Dónde | Texto exacto |
|---|---|---|
| Vacío (usuario) | Bajo el campo | *Escribe tu usuario.* |
| Vacío (contraseña) | Bajo el campo | *Escribe tu contraseña.* |
| Vacío / incompleto (código) | Bajo las casillas | *Escribe los 6 dígitos del código.* |
| Validando | Botón deshabilitado, `aria-busy`, `Spinner` | Paso 1: *Continuar* (no hay espera). Paso 2: *Verificando…* · Modo demo: *Entrando…* |
| Credenciales incorrectas (variante recomendada, una sola petición) | Alerta, se queda en el paso 2 con el código borrado | Título: *No pudimos verificar tu acceso.* Cuerpo: *El usuario, la contraseña o el código no coinciden. Revisa el código o vuelve a escribir tu contraseña.* Acción: botón de texto *Volver a escribir la contraseña* |
| Credenciales incorrectas (variante de dos peticiones) | Alerta en el paso 1 | Título: *No pudimos verificar tu acceso.* Cuerpo: *El usuario o la contraseña no coinciden.* |
| TOTP incorrecto (solo variante de dos peticiones) | Alerta en el paso 2, casillas vacías | Título: *El código no coincide.* Cuerpo: *Espera a que tu aplicación muestre un código nuevo y escríbelo.* |
| Cuenta bloqueada | Alerta, campos deshabilitados hasta que pase el tiempo | Título: *Acceso pausado por seguridad.* Cuerpo: *Hubo demasiados intentos fallidos. Espera 5 minutos y vuelve a intentarlo.* (Se muestra igual exista o no el usuario. Sin contador de intentos restantes: un "te quedan 2" revelaría que la cuenta existe. Sin cuenta regresiva exacta por la misma razón.) |
| Hub sin conexión (al enviar) | Alerta, no destructiva | Título: *No hay conexión con ARCO.* Cuerpo: *No pudimos contactar al servidor. Revisa la red o avisa al equipo de soporte y vuelve a intentarlo.* Acción: *Reintentar* |
| Hub sin conexión (antes de enviar) | Indicador al pie | Punto gris + *Sin conexión con el servidor* y en mono `127.0.0.1:8787` (el botón sigue activo; si se envía, se ve la alerta anterior) |
| Hub conectado | Indicador al pie | Punto verde + *Servidor disponible* |
| Modo demo no disponible (bandera apagada o se cayó) | La pestaña no aparece; si estaba abierta | *El Modo demo no está activo en este servidor.* |
| Sesión vencida (llega con `?motivo=expirada`) | Aviso `role="status"` arriba del título | *Tu sesión terminó. Vuelve a entrar para continuar.* |
| Sesión cerrada (`?motivo=salida`) | Aviso `role="status"` | *Cerraste sesión.* |
| Error genérico (cualquier otro código) | Alerta | Título: *No pudimos completar el acceso.* Cuerpo: *Inténtalo de nuevo en un momento.* |

El indicador del hub hace `GET /api/health` al montar y cada 10 s mientras la pestaña está visible
(`visibilitychange`), con un tiempo límite de 2 s por petición.

### 2.6 El display según el estado

| Situación | Display |
|---|---|
| Sin sesión (siempre en el camino real) | Bucle sintético, chapa `Simulación` |
| Pestaña Modo demo abierta, sin sesión | Bucle sintético (todavía no hay sesión para abrir `/events`) |
| Vuelve a `/acceso` con sesión de Modo demo activa | Bucle sintético interrumpible por eventos reales, chapa `En vivo` cuando llega uno |
| Error en el formulario | Sin cambio. El display no reacciona a errores del usuario (no se vuelve un espectáculo de fallo) |
| Entrando | El sobre en vuelo termina su viaje; luego el display se desvanece con el formulario |
| Movimiento reducido | Cuadro fijo y lista de frases (§1, concepto C) |
| Pestaña en segundo plano | Simulación en pausa (`document.hidden`); no acumula escenas |

---

## 3. Cómo se construye con el stack real

### 3.1 Componentes de shadcn

Ya instalados y usados aquí: `button`, `input`, `tabs` (Acceso / Modo demo), `badge` (chapa `Simulación` /
`En vivo`, chapa ámbar de Modo demo), `separator`, `tooltip` (atajos del selector).

A agregar con `npx shadcn@4.23.1 add …`:

| Componente | Para qué |
|---|---|
| `label` | Etiquetas de los campos |
| `field` | Agrupa etiqueta, input, descripción y error con los `aria-describedby` correctos |
| `input-otp` | Las 6 casillas del código. Trae la dependencia `input-otp` (se empaqueta; funciona sin red) |
| `alert` | Errores y avisos de la región `aria-live` |
| `radio-group` | El selector de rol del Modo demo (semántica de opción única, flechas para moverse) |
| `spinner` | Estado validando dentro del botón |
| `kbd` | Mostrar `1`–`4` y `Enter` en el selector |

Hay que confirmar que `field`, `spinner` y `kbd` existen en el registro de `base-nova` 4.23 antes de agregarlos
(`npx shadcn@4.23.1 view <nombre>`). Si alguno no está, se arma con `label` + `div` o con `Loader2` de lucide. Base UI usa
`render` donde Radix usaba `asChild`.

### 3.2 A medida

| Pieza | Archivo propuesto | Qué es |
|---|---|---|
| `AccessShell` | `components/access/access-shell.tsx` | La rejilla de dos columnas, la banda móvil y el pie con indicador y versión |
| `LoginForm` | `components/access/login-form.tsx` | Máquina de estados del formulario: `credenciales → codigo → enviando → error / bloqueado / sin_conexion → listo` (un `useReducer`, sin librería) |
| `PasswordInput` | `components/access/password-input.tsx` | `Input` con el botón de ojo y la detección de Bloq Mayús (`getModifierState("CapsLock")`) |
| `RoleSwitcher` | `components/access/role-switcher.tsx` | El selector de 4 filas sobre `RadioGroup`; lo reutiliza la franja de Modo demo del panel |
| `HubStatus` | `components/access/hub-status.tsx` | El indicador del pie, con el sondeo a `/api/health` |
| `ConsultaDisplay` | `components/arco/consulta-display.tsx` | El display del concepto C: tres zonas en un `<svg>` con `viewBox` fijo (1200 × 720) para el carril y el sobre, y HTML para los textos grandes (se leen mejor y respetan el zoom del navegador) |
| `Sobre`, `Sello`, `RespuestaFirmada` | `components/arco/` | Las tres piezas visuales, reutilizables en el panel y el pitch |
| `useConsultaSim` | `lib/sim/consultas.ts` | Simulador acotado: un estado `{escena, beat, contadores}`, un solo timer, se pausa con `document.hidden`. Emite objetos con forma `HubEvent` para que el mismo simulador alimente el mapa en Modo demo |
| `lib/roles.ts` | | Los 4 roles: id, nombre, dependencia, puede / no puede (textos de §2.4) y ruta de aterrizaje |
| `lib/eventos.ts` | | Traducción de `kind`, `reason`, `DenyCode` y nodos al español de las frases. La comparten este display, el feed del panel y el pitch, para que los tres digan lo mismo con las mismas palabras |

El display lleva `aria-hidden="true"` e `inert` en la raíz (nada adentro es interactivo), y fuera de él un párrafo
`sr-only`: *"ARCO verifica requisitos sin copiar datos: la dependencia que pregunta recibe solo un sí o un no firmado, y
el dato se queda con su dueño."*

### 3.3 Movimiento (`web/src/lib/motion.ts`)

- `dur.scene` (1.1 s) + `ease.inOut` para el viaje del sobre por el carril; se anima un `progress` 0→1 con
  `animate()` y se calcula la posición sobre el `path` del carril con `getPointAtLength` (técnica de la referencia
  §A.9).
- `ACTION_GAP` (0.7 s) entre *beats* de cada escena.
- `spring.snappy` para el sello que se estampa y para el rebote del sobre en la puerta de Finanzas.
- `fadeUp` + `stagger()` para la entrada de la página (lockup, título, campos) una sola vez al montar.
- `dur.base` + `ease.in` para la salida al entrar; `dur.fast` para foco y hover.
- `CountUp` (ya en `components/motion/`) para "Consultas respondidas". "Datos personales que cruzaron" es texto fijo.
- `useReducedMotion()` decide entre la escena animada y el cuadro fijo. Los keyframes nuevos (`card-in` para la alerta)
  van con `motion-safe:`.
- Nada infinito sin pausa: el único bucle es el del simulador y se detiene con la pestaña oculta y con movimiento
  reducido.

### 3.4 Qué comparte con las otras superficies

- **Con el panel:** `RoleSwitcher` (franja de Modo demo), `lib/roles.ts` (qué ve cada rol), `lib/eventos.ts`, el KPI
  "Datos personales que cruzaron: 0", `Sobre`/`Sello`/`RespuestaFirmada` para el detalle de una consulta, y
  `useConsultaSim` para que el mapa de red funcione en Modo demo sin backend.
- **Con el pitch:** la escena "qué viaja" puede ser este mismo `ConsultaDisplay` a 1920 × 1080 controlado por beats en vez
  de por timer (el componente debe aceptar `escena` y `beat` como props además de su modo automático). Así el jurado ve
  el sobre en el pitch y luego lo reconoce en la puerta del panel.
- **Con el inicio (`/`):** la frase *"Verificar sin copiar"* y, si el diseñador del inicio quiere, una versión reducida
  del display.

### 3.5 Datos y endpoints que faltan

Hoy el hub no tiene nada de autenticación. Lo que esta pantalla necesita (dueño: quien tome #16; propuesta de forma):

| Endpoint | Petición → respuesta |
|---|---|
| `GET /api/auth/config` | → `{ demo: boolean }`. Pública. Dice si se muestra la pestaña Modo demo |
| `POST /api/auth/login` | `{ usuario, contrasena, codigo }` → `200 { rol, dependencia, nombre_visible, aterrizaje }` + cookie, o `401 { error: "CREDENCIALES" }`, `423 { error: "BLOQUEADO" }`. (En la variante de dos pasos se parte en `/login` y `/totp` con un `desafio` de un solo uso.) |
| `POST /api/auth/demo` | `{ rol }` → igual que login. Solo existe con la bandera de demo |
| `GET /api/auth/session` | → la sesión actual o `401`. El panel lo llama al montar y manda a `/acceso?volver=…&motivo=expirada` si falla |
| `POST /api/auth/logout` | Borra la sesión → el panel manda a `/acceso?motivo=salida` |
| `GET /api/health` | → `{ ok: true }`. Pública, sin datos |

- **`/events` debe exigir sesión** (hoy es abierto). Si no, el cuidado de no mostrar el stream real en el acceso no sirve
  de nada: cualquiera abre `/events` directo.
- **Políticas para el simulador:** el display necesita `subject_fields`, predicados y `policy_id`. Lo más simple y
  offline es copiar `config/policies.json` a `web/src/data/` en el build (un paso en `npm run build` o en
  `scripts/pack_web.py`). No hace falta un endpoint.
- Como el sitio es estático, la protección del panel es del lado del cliente (llamar `/api/auth/session`), y la
  seguridad real está en que **cada endpoint del hub y del proxy `/api/officer/*` revise la sesión y el rol**. La
  pantalla de acceso no protege nada por sí misma.

---

## 4. Tema claro y oscuro

**Principal: claro.** Razones:

- El proyector. En una sala iluminada, un fondo claro conserva contraste; el negro se lava a gris y los colores de
  estado pierden fuerza.
- Es una pantalla institucional del estado: el marino `#242B57` como tinta sobre blanco es el color que se comparte con
  las webs del gobierno, y donde mejor se ve el lockup.
- Los textos largos del display (las frases de escena) se leen mejor en positivo a distancia.

**Superficie del display en claro:** gris `#F3F4F5` (`bg-muted`) con el carril y el sobre en marino, la respuesta firmada
en `text-ok` y el rechazo en `text-blocked`. Se consideró una plancha marino completa (como la banda de marca de la
referencia) y se descartó como recomendación: un bloque azul institucional de medio monitor es justo lo genérico que
pide evitar el brief, y en un proyector el marino satura. Queda como decisión 1.

**Oscuro:** sigue al sistema y `?tema=oscuro` lo fuerza. Fondo `#0A0A0B`, el display sobre `#131315`, el carril y el
sobre en azul claro `#5B95C5`, estado en `#4CC9A0` / `#FF8A80`. No se fuerza claro como hace la referencia: si el equipo
prepara la laptop de la demo en oscuro, el acceso no debe deslumbrar al cambiar de pantalla.

---

## 5. Decisiones para Felipe

1. **Superficie del display en tema claro:** gris neutro con tinta marino (recomendado) o plancha marino completa.
2. **Validación en una sola petición** (usuario + contraseña + código juntos, sin revelar cuál falló; recomendado) **o
   en dos** (estado "TOTP incorrecto" distinguible, más convencional). Cambia los textos de §2.5 y la forma de los
   endpoints; hay que acordarlo con quien tome #16 (asignado a lizlandin).
3. **Ámbar como marca exclusiva del Modo demo.** Es el único uso del acento en esta pantalla; si no se aprueba, se
   resuelve con una franja de texto.
4. **Entrada directa desde el pitch:** `?demo=<rol>` deja el rol seleccionado y espera `Enter` (recomendado), o entra
   sola. Entrar sola ahorra un segundo en escenario pero hace que un enlace sea una llave.
5. **De qué dependencia es el DPO de la demo:** SEJUVE (quien pregunta; recomendado por simplicidad, todo el flujo es de
   SEJUVE) o Registro Civil (el dueño del dato, que usa la bitácora como respaldo legal, C27; es el argumento más fuerte
   ante el jurado pero obliga a que el panel lea la bitácora de otro nodo).
6. **Nombres de las rutas del panel** (`/panel/tramite`, `/panel/actividad`, `/panel/bitacora`, `/panel/nodo`): hay
   que fijarlos con el diseñador del panel.
7. **Ruta del acceso:** `/acceso` (recomendado, en español como el resto) o `/login`.

## 6. Lo que no pude resolver

- **Dónde vive la sesión.** El proxy `/api/officer/*` del hub reenvía a la API local de SEJUVE. Si la sesión vive en el
  hub, el hub tiene que pasar `officer_ref` y rol a la API local (por ejemplo, en un encabezado que la API local solo
  acepte del hub); si vive en cada nodo, el login necesita saber a qué nodo pertenece el usuario. No es una decisión de
  diseño, pero cambia los endpoints de §3.5.
- **Que existan `field`, `spinner` y `kbd` en `base-nova` 4.23**: no lo verifiqué contra el registro.
- **Qué pasa con las sesiones de Modo demo al terminar:** duración, y si la bandera de demo debería además restringir el
  hub a `127.0.0.1` para que nadie en la red del evento entre con un clic.
- **Cifras del contador** "Consultas respondidas": en el bucle sintético arranca en un número inventado. Si se prefiere
  que no haya ninguna cifra inventada (la regla del pitch), debería arrancar en 0 y contar solo las escenas del ciclo, o
  leer el total real del hub cuando haya sesión.
- **El dibujo del sello:** usar el glifo J1 en trazo como sello de "firmado" mezcla marca con estado. Si el equipo de
  marca lo rechaza, hace falta un sello propio sencillo (círculo con check).
