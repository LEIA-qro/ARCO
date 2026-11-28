# Página de inicio (`/`) — diseño, ronda de ideación

> **Nota (27-nov):** las referencias a "zoom al 150 %" de este documento parten de una línea del blueprint que no tiene sustento (nadie midió la sala ni el proyector). No es un requisito. Lo que sí lo es: que se lea desde el fondo de la sala a 1920×1080 y a 1366×768. Cualquier breakpoint o tamaño justificado con el 150 % queda pendiente de revisar.

Superficie: la puerta de entrada de ARCO. Trabajo: que alguien entienda en segundos qué es y por qué importa, y
mandarlo a uno de dos lugares, la presentación (`/pitch`) o el panel (`/panel`, que pasa por el acceso).

Fuentes leídas: `doc/design/BRIEF.md`, `BLUEPRINT.md` (§0, §1, §2.Q5–Q7, §4, §5), `common/schemas.py`,
`config/nodes.json`, `config/policies.json`, `hub/app.py`, `web/STACK.md`, `web/src/lib/motion.ts`,
`web/src/components/motion/*`, `web/src/components/brand/logo.tsx`, `web/src/app/globals.css`, `web/next.config.*`,
`doc/brand/final/README.md`, `doc/pitch-research.md`, `doc/design/referencia-orchestrator.md` (solo la técnica).
Siguiendo el brief, no se tomó como referencia ninguna pantalla existente del repo.

---

## 1. Conceptos

Los tres llevan UNA idea de principio a fin. Difieren en el material: uno es arquitectura (dibujo), otro es
tipografía, otro es el registro mismo.

### Concepto A — «El alzado» (recomendado)

**Idea en una frase.** La página es el alzado de un acueducto: abajo, cada dependencia guarda sus datos en su propia
base; arriba, cada consulta traza un arco directo de una dependencia a otra y lo único que cruza es un «sí» firmado.

**Al cargar, sin scroll.** Fondo blanco. Arriba a la izquierda, el titular enorme *Verificar sin copiar.* alineado a
la izquierda, con la frase de apoyo y las dos salidas debajo. Desde la mitad inferior de la pantalla y de orilla a
orilla, el dibujo lineal de una arcada (unos 9 arcos visibles en escritorio, 4 en celular) en trazo marino fino,
como un plano de arquitecto, no una ilustración. Sobre la arcada, cuatro «cajas de agua» (los registros que tenía el
acueducto real) con el nombre de cada dependencia en letra chica: SEJUVE, Registro Civil, CEA, Finanzas. Dentro de
cada caja, al pie, un pequeño bloque relleno: el dato, que se queda ahí.

**El momento orquestado (unos 3.5 s, una sola vez).**
1. 0–0.9 s: los arcos se dibujan del centro hacia afuera (`pathLength` de 0 a 1, escalonado).
2. 0.4 s: el titular entra palabra por palabra.
3. 1.3 s: desde la caja de SEJUVE sale una pregunta (círculo hueco azul) que sube y traza un arco grande y limpio
   por encima de la arcada hasta Registro Civil. El arco queda dibujado detrás de ella.
4. 2.3 s: de Registro Civil regresa por el mismo arco una píldora verde rellena con la palabra «sí» y el glifo de
   ARCO como sello; al llegar a SEJUVE el sello «estampa» (escala con `spring.snappy`).
5. 3.0 s: el arco se desvanece a una línea tenue que se queda como rastro. El bloque de datos de Registro Civil nunca
   se movió: esa quietud es el mensaje.

Después, en reposo, la escena sigue viva despacio: cada 6–8 s cruza otra consulta permitida entre otro par
(SEJUVE→CEA), sacada del mismo generador acotado que usa el panel en modo demo. Se pausa fuera de pantalla y con la
pestaña oculta.

**Scroll.** Cada sección siguiente es la misma escena en otro estado; el scroll la mueve, no la reemplaza. Hoy (sin
arcos: el expediente viaja a mano y deja copias en cada caja), con ARCO (las copias vuelven a casa y solo cruza el
«sí»), el bloqueo (la consulta a Finanzas choca contra una compuerta cerrada y regresa roja), y la bitácora (las
claves de los arcos son los eslabones de la cadena: si quitas una piedra, se nota).

**Cursor.** Al pasar sobre una caja, se ilumina su base y aparece la etiqueta de qué guarda («Actas de nacimiento»,
«Cuentas de agua», «Predial»), con el texto «Se queda aquí». Sobre la clave de un arco, en la sección de bitácora,
aparece su registro (número, hora, hash corto, hash anterior). Sin efectos de cursor decorativos.

**Por qué es de ARCO y de Querétaro.** Los Arcos son el símbolo de la ciudad y el glifo ya tiene tres arcos: la marca,
la página y el nombre dicen lo mismo. Un acueducto lleva algo valioso de un lugar a otro sin derramarlo; aquí la
trayectoria de cada consulta es literalmente un arco. Y es honesto con el diseño técnico: cada arco va directo de
dependencia a dependencia, sin pasar por las de en medio ni por un centro (C34: no hay nodo central en el camino del
dato). El directorio aparece como una placa encima de la arcada, fuera de las trayectorias: «publica llaves y
políticas; no ve datos».

### Concepto B — «Una palabra»

**Idea en una frase.** Pura tipografía: la página empieza llena de copias escritas y termina con una sola palabra,
«sí».

**Al cargar.** Un muro de texto chico y gris que llena la pantalla, repetido en filas como fotocopias: *INE · CURP ·
COMPROBANTE DE DOMICILIO · INE · CURP ·*… Encima, en grande: *¿Cuántas copias de tu INE tiene el gobierno?* Debajo,
en mono: *Nadie lo sabe.*

**Momento orquestado.** Al primer scroll (o a los 2 s), el muro se compacta hacia el centro, fila por fila, hasta
convertirse en una sola palabra de 40 vw de ancho: **sí.**, con el sello y un hash corto debajo. Titular nuevo:
*Verificar sin copiar.*

**Scroll y cursor.** Con el cursor, una lente circular sobre el muro deja ver lo que expone cada copia (nombre,
domicilio, firma, foto). Al bajar, cada sección vuelve a escribir una frase y la reduce a lo único que cruza
(«18 a 29 años: sí», «Vive en Querétaro: sí», «¿Debe predial?: bloqueado»).

**Por qué es de ARCO.** Lleva «verificar sin copiar» al extremo: todo lo que sobra es texto que desaparece. Lo de
Querétaro queda en las dependencias nombradas y el sello; es el concepto con menos lugar propio y el que más se
parece a lo que dirá el pitch en su gancho, por eso no lo recomiendo.

### Concepto C — «La bitácora»

**Idea en una frase.** La página es la bitácora: cada sección es un registro encadenado al anterior, y el visitante
puede intentar alterarla.

**Al cargar.** A la izquierda, el titular. A la derecha, una columna en Geist Mono que se escribe sola, línea por
línea: *14:02:11 · SEJUVE → Registro Civil · Verificación de edad · Permitido · A.5.14 A.8.15*, cada una unida a la
anterior por una línea vertical con su hash corto. Si el hub está corriendo, son los eventos reales de `/events`; si
no, el generador de demostración, marcado como tal.

**Momento orquestado.** El scroll avanza la cadena: cada sección de la página (qué es, el bloqueo, la evidencia) es
una entrada más, con su número de secuencia y el hash de la anterior en el margen.

**Interacción.** Al final: *Intenta borrar un registro.* El visitante hace clic en una línea, se tacha, y todo lo que
viene después se marca en rojo con «la cadena se rompe en el registro 14»; la bitácora de la otra dependencia no
coincide. Botón «Restaurar».

**Por qué es de ARCO.** Es lo que más le gusta a un auditor ISO 27001 y lo más difícil de falsificar con una
plantilla. Pero empieza por el mecanismo y no por el problema: alguien de finanzas no entiende en cinco segundos por
qué le importa. Mejor como sección dentro de A (ya lo es) y como escena del pitch.

### Recomendación: A, «El alzado»

- **Explica en una imagen.** Datos quietos abajo, un «sí» que cruza arriba. Se entiende sin leer y sin saber de
  criptografía; el titular hace el resto.
- **Es propia.** Nadie más puede tener esta página: el acueducto, el glifo de tres arcos y el nombre se refuerzan.
- **Cabe todo sin collage.** El contraste hoy/ARCO, el bloqueo y la bitácora son estados de la misma escena, no
  secciones con ilustraciones distintas.
- **Es correcta técnicamente.** Arcos directos par a par (C34), el directorio fuera del camino, la palabra
  «inalterable» no aparece.
- **Se reutiliza.** Es el mismo motor de escena que el mapa del panel (alzado aquí, planta allá) y el pitch lo puede
  usar en su escena de solución con el progreso del beat.
- **Se lee sin animación.** Cada estado final es un dibujo de plano completo con su texto al lado.

---

## 2. Cómo funciona

### A quién sirve y qué hace cada uno

| Quién | Llega por | Necesita en segundos | Sale a |
|---|---|---|---|
| Jurado de finanzas (no técnico) | La laptop del equipo, antes o después del pitch | Qué es y por qué baja el riesgo legal | `/pitch` |
| Auditor ISO 27001 / hacker ético | La misma laptop, o su celular por QR | Que hay evidencia real y que el bloqueo existe | `/panel` |
| Equipo en el escenario | `http://127.0.0.1:8787/` | Un punto de partida limpio para el pitch | `/pitch` (tecla o clic) |
| Cualquiera con el QR después | Celular | Entender y quedarse con el nombre | `/pitch` o nada |

### Flujo

1. Abre `/`. Ve el alzado, el titular y las dos salidas sin hacer scroll. Con eso ya puede irse.
2. Si baja: Hoy → Con ARCO → Lo que no tiene fundamento no pasa → Cada arco es un registro → Para quién → Cierre.
3. En cualquier punto tiene las dos salidas en la barra superior (fija, que se compacta al bajar).
4. «Ver la presentación» lleva a `/pitch` (escena 1). «Entrar al panel» lleva a `/panel`; el panel decide si manda a
   su acceso (TOTP + rol) o, en modo demo, a la sesión preautenticada (ver decisiones).

### Estructura: secciones, trabajo y longitud

Longitud total en escritorio: unas 7 pantallas. El hero solo debe bastar; lo demás es para quien quiere más.

| # | Sección | Trabajo | Longitud (scroll) | Salidas |
|---|---|---|---|---|
| 0 | Barra superior | Marca y las dos salidas siempre a mano | fija, 64 px → 52 px al bajar | **Presentación · Entrar al panel** |
| 1 | Hero | Qué es, en una imagen y una frase | 100 svh | **Ver la presentación** (primaria) · **Entrar al panel** |
| 2 | Hoy | El problema: copias que viajan y se quedan | escena fija de 150 svh | — |
| 3 | Con ARCO | La solución: el dato se queda, cruza un «sí» | escena fija de 200 svh (dos consultas) | — |
| 4 | El bloqueo | Lo que no tiene fundamento no pasa, y queda registrado | escena fija de 100 svh | — |
| 5 | La bitácora | Cada consulta deja un eslabón; tocarlo se nota | 100 svh, interactiva | — |
| 6 | Para quién | Una frase por público (finanzas, auditoría, TI, ciudadano) | ~80 svh, flujo normal | — |
| 7 | Cierre | El acueducto completo y la decisión | 100 svh | **Ver la presentación** · **Entrar al panel** |
| — | Pie | Equipo, contexto, avisos de demo | corto | — |

«Escena fija» = un contenedor `sticky` de 100 svh dentro de una sección más alta; el scroll de esa sección mueve la
escena. Con movimiento reducido, las escenas dejan de estar fijas y se muestran en su estado final, en flujo normal.

### Cada vista y cada estado

**Hero.**
- *Cargando*: no hay estado de carga visible. El HTML del export ya trae el dibujo y el texto (ver §3, «sin JS»). El
  momento orquestado corre al hidratar.
- *Reposo*: consulta permitida cada 6–8 s, en bucle acotado (máximo 1 en vuelo).
- *Movimiento reducido*: dibujo completo, un arco SEJUVE→Registro Civil ya trazado con la píldora «sí» quieta a la
  mitad. Nada se mueve.

**Hoy (sección 2), tres pasos de scroll.**
1. La arcada está, pero no hay arcos de consulta. Un expediente (rectángulo con tres renglones: INE · CURP ·
   Comprobante) aparece en manos de quien hace el trámite, a la izquierda.
2. El expediente se copia y viaja por tierra, por debajo de la arcada: llega una copia a SEJUVE, otra a Registro
   Civil, otra a CEA. Cada copia se queda apilada en la caja (ámbar).
3. Una caja se abre («si una cae…») y sus copias se dispersan fuera del dibujo («…salen todas»).

**Con ARCO (sección 3), cuatro pasos.**
1. Las copias regresan: cada una se encoge y vuelve a la base de la dependencia dueña del dato (las de SEJUVE
   desaparecen; SEJUVE no necesitaba guardarlas). Indicador grande: **0 documentos copiados**.
2. SEJUVE → Registro Civil: la pregunta («¿Tiene entre 18 y 29 años?») sube en arco. Junto al arco, en mono, lo que
   lleva: «folio · finalidad · sobre cifrado». Regresa «sí», firmado.
3. SEJUVE → CEA: «¿Su cuenta de agua está activa en un municipio de Querétaro?» → «sí».
4. Resumen en texto al lado: *Dos preguntas. Dos respuestas firmadas. Ningún dato salió de su dueño.*

**El bloqueo (sección 4), dos pasos.**
1. SEJUVE → Finanzas: «¿Debe predial?». El arco sube y, al llegar sobre la caja de Finanzas, choca con una compuerta
   (una barra horizontal gruesa que baja). La pregunta se queda detenida en la puerta, el arco se pinta en rojo de
   bloqueo y punteado.
2. La pregunta regresa por el mismo arco, roja, con la etiqueta *Bloqueado: sin fundamento legal
   (POLICY_NO_PURPOSE)*, y aparecen dos marcas en las bases de SEJUVE y Finanzas: «registrado en las dos bitácoras».

Forma además del color, para blanco y negro y daltonismo: pregunta = círculo hueco; respuesta permitida = píldora
rellena con «sí» y sello; bloqueo = cuadrado con una barra, línea punteada.

**La bitácora (sección 5).**
- *Normal*: las claves de los arcos de la arcada (la piedra de arriba de cada arco) llevan un hash corto en mono de 4
  caracteres; una línea fina une cada clave con la siguiente. Al lado: *Cada consulta, permitida o bloqueada, deja un
  registro firmado que apunta al anterior.*
- *Interacción*: botón «Quitar una piedra». La clave elegida (o una al azar en celular) se cae del arco con
  `spring.soft`; las claves que siguen cambian a trazo de bloqueo; aparece *La cadena se rompe en el registro 14. La
  bitácora de Registro Civil no coincide: se detecta.* Botón «Poner la piedra de vuelta».
- *Datos*: si `/events` respondió, las claves usan los `tx_id` reales recortados y el texto dice «registros de esta
  demo»; si no, son ilustrativos y lo dice («ejemplo»). El hash mostrado es ilustrativo en los dos casos: el evento del
  hub no trae el hash de la cadena (ver §3, endpoints).

**Tira en vivo (opcional, dentro de la sección 3, abajo).** Solo aparece si el hub está corriendo.
- *Conectado*: *En esta demo: 12 consultas · 2 bloqueadas · última verificación de bitácora 14:05:22*. Cifras con
  `CountUp` controlado por `value`.
- *Sin hub / sin conexión*: la tira no se dibuja. La página está completa sin ella; no hay mensaje de error en la
  puerta de entrada.
- *Vacío* (hub sin eventos): *La demo todavía no ha hecho consultas.*
- *Error a mitad*: si el `EventSource` se cae, la tira conserva el último valor con la hora («al 14:05») y lo
  reintenta en silencio.

**Salidas.**
- `/pitch` en celular vertical: el lienzo de 1920×1080 se verá chico. Ver decisiones.
- Foco de teclado visible en todo (anillo `ring`), orden de Tab: marca → Presentación → Panel → (contenido) → salidas
  del cierre.
- Atajo: `P` abre la presentación desde `/` (útil en el escenario, con el clicker no hace falta). Ver decisiones.

---

## 3. Texto (concepto recomendado)

Tono: frases cortas, sin tecnicismos en los titulares, la técnica en la línea chica. Palabras prohibidas en escena
(§5 del blueprint) también aquí: nada de «inalterable», «cumple ISO 27001», «nodo central», «cambiar la base de
datos», ni agencias federales como participantes. INE aparece solo como documento que la gente entrega hoy, igual
que en el gancho del pitch. Nada de «post-cuántico» ni Rust en la página de inicio: dependen de compuertas (C6, C35).

**Barra.** Lockup ARCO · `Presentación` · `Entrar al panel`

**Hero**
- Titular: **Verificar sin copiar.**
- Apoyo: *ARCO conecta a las dependencias del Gobierno de Querétaro para que se pregunten solo lo necesario. La
  respuesta es «sí» o «no», firmada. El dato nunca sale de su dueño.*
- Botones: **Ver la presentación** · **Entrar al panel**
- Línea chica (mono): *Arquitectura de Resguardo y Consulta Oficial*

**Hoy**
- Titular: **Hoy, tus documentos viajan y se quedan.**
- Paso 1: *Cada trámite pide lo mismo: INE, CURP y comprobante de domicilio, en un PDF.*
- Paso 2: *Cada oficina se queda con una copia. Nadie lleva la cuenta.*
- Paso 3: *Si una oficina sufre una fuga, salen todas las copias. Y la responsable ante la ley es la dependencia.*
- Espacio para una cifra externa (ver §4). Si no llega, no se dibuja.

**Con ARCO**
- Titular: **Con ARCO, el dato se queda en casa.**
- Paso 1, indicador: **0** — *documentos copiados*
- Paso 2: *SEJUVE pregunta a Registro Civil si el joven tiene entre 18 y 29 años. Registro Civil responde «sí» y lo
  firma.* Línea chica: *La pregunta viaja cifrada, con folio y finalidad legal registrada.*
- Paso 3: *A la CEA le pregunta si su cuenta de agua está activa en un municipio de Querétaro. «Sí».*
- Paso 4: **Dos preguntas. Dos respuestas firmadas. Ningún dato salió de su dueño.**
- Línea chica: *Cada consulta va directo de dependencia a dependencia. El directorio solo publica llaves y políticas:
  nunca ve un dato personal.*

**El bloqueo**
- Titular: **Lo que no tiene fundamento, no pasa.**
- Paso 1: *Un funcionario curioso le pregunta a Finanzas si esa persona debe predial.*
- Paso 2: *Finanzas lo rechaza: SEJUVE no tiene fundamento legal para esa pregunta. Queda registrado en las dos
  bitácoras.*

**La bitácora**
- Titular: **Cada arco es un registro.**
- Texto: *Cada consulta, permitida o bloqueada, deja un registro firmado que apunta al anterior. Si alguien borra o
  cambia uno, la cadena se rompe y la bitácora de la otra dependencia ya no coincide.*
- Botón: **Quitar una piedra** → resultado: *La cadena se rompe en el registro 14. Se detecta.* → **Poner la piedra de
  vuelta**
- Línea chica: *Sin blockchain: una cadena de hashes firmada en cada dependencia, conciliada entre las dos.*

**Para quién** (lista con filetes, no tarjetas)
- *Finanzas y jurídico* — **Si hay un incidente, cada dependencia demuestra qué entregó, a quién y con qué
  fundamento.**
- *Auditoría* — **Cada consulta genera evidencia de operación para controles del Anexo A de ISO 27001.** Etiquetas en
  mono: A.5.14 · A.5.15 · A.8.15 · A.8.24
- *TI* — **Una máquina virtual por dependencia, encima de las bases que ya existen. Sin reescribir nada.**
- *Ciudadanía* — **Puedes ver quién consultó tus datos y para qué.**

**Cierre**
- Titular: **Menos copias. Menos fugas.**
- Apoyo: *Y sí, el nombre es a propósito: con un solo dueño por dato, tus derechos ARCO se ejercen ante una sola
  fuente, sin perseguir copias.*
- Botones: **Ver la presentación** · **Entrar al panel**

**Pie**
- *ARCO · Overfitters (LEIA) · Hackathon Querétaro Digital 2026*
- *Demostración con datos sintéticos. Las vistas de esta demo muestran solo metadatos.*
- *Piloto: personas registradas en Querétaro. San Juan del Río tiene su propio operador de agua (JAPAM) y por ahora
  sigue con revisión de documentos.* (Puede ir en el `Tooltip` de la frase de la CEA en vez del pie; ver decisiones.)

Nota sobre derechos ARCO: nunca «ARCO garantiza los derechos ARCO». La frase del cierre solo dice que se ejercen ante
una sola fuente, que es lo que el diseño sostiene (Acceso y Rectificación).

---

## 4. Cifras

**Hechos del producto (se pueden afirmar):** 0 documentos copiados por el conector; respuesta «sí»/«no» firmada;
bitácora encadenada y conciliada entre las dos dependencias; deny por defecto; el directorio no ve datos; consultas
de esta demo (solo las que lleguen por `/events`).

**Hecho histórico de la marca:** 74 arcos (está en `doc/brand/BRIEF.md`). Se usa solo como dibujo (el cierre dibuja
los 74), no como titular. Ninguna otra medida del acueducto (altura, largo, años) sin confirmar.

**Por confirmar por Perea** (la página usa como máximo UNA en la sección «Hoy»; el resto es del pitch):

| Hueco | Tipo de dato que hace falta | Dónde iría |
|---|---|---|
| Costo de una brecha de datos | Costo promedio por incidente en México o en sector público, en MXN o USD, con fuente y año | Sección 2, paso 3 |
| Trámites que piden los mismos documentos | Número de trámites estatales de Querétaro que piden INE, CURP o comprobante, según el catálogo estatal de trámites | Sección 2, paso 1 |
| Tiempo del ciudadano | Horas o visitas promedio de un trámite que pide documentos, con fuente | Sección 2, paso 1 (alternativa) |
| Fugas en medios | Un caso documentado de fuga de datos ciudadanos en México, con medio y fecha | Sección 2, paso 3 (alternativa) |

Regla de implementación: la cifra vive en un archivo de datos con `valor`, `fuente`, `fecha` y `estado`
(`por_confirmar` | `confirmada`). Con `por_confirmar` el bloque no se dibuja en producción y en desarrollo se ve con
una marca «POR CONFIRMAR — Perea». La fuente se ve debajo de la cifra, en mono chico. Es el mismo archivo que puede
leer el pitch.

---

## 5. Cómo se construye con el stack real

### Componentes

**shadcn (pocos, a propósito):**
- `button`: las salidas, con `render={<Link href="/pitch" />}` (Base UI usa `render`, no `asChild`). Primaria
  `variant="default"`, secundaria `variant="outline"`, tamaño `lg`.
- `tooltip`: etiqueta de las claves en la sección de bitácora y la nota de cobertura de la CEA.
- `badge`: las etiquetas de controles ISO en «Para quién».
- `separator`: los filetes de «Para quién».

**A medida (en `web/src/components/arco-scene/`, compartido):**
- `Arcade`: genera la arcada con una función pura `arcadePath(n, span, height)` (semicírculo + pilares). Sin
  archivos SVG externos; 74 arcos son ~150 paths, SVG aguanta de sobra. No hace falta canvas.
- `Caja`: la caja de agua de cada dependencia, con su base de datos y su estado (`data-state="idle|asked|answered|
  blocked"`; el CSS pinta, como recomienda la referencia).
- `ConsultaArc`: el arco de consulta entre dos cajas, con su paquete. Recibe `p` (0..1) y `kind`
  (`query`/`allow`/`deny`).
- `Compuerta`, `Clave` (piedra clave con hash), `Expediente` (el PDF de hoy).
- `Placa` del directorio.

### Técnica por efecto

| Efecto | Técnica |
|---|---|
| Arcos que se dibujan al cargar | `motion.path` con `pathLength` 0→1, `dur.slow`, `ease.out`, retraso por distancia al centro (`stagger` manual: `i * 0.03`). `vector-effect: non-scaling-stroke` para que el trazo no se engorde en el proyector. |
| Titulares | `<KineticText>`; en las escenas fijas con `progress` derivado del scroll. |
| Arco de consulta y paquete | El arco es un `path` cuadrático entre dos cajas. Su trazo usa `pathLength` = `p`. El paquete se coloca con `path.getPointAtLength(p · largo)` dentro de `useTransform`; el largo se mide una vez en `useLayoutEffect`. |
| Sello «sí» al llegar | `animate` de escala 0.6→1 con `spring.snappy`. |
| Escenas fijas | `useScroll({ target, offset: ["start start", "end end"] })` → `useTransform(scrollYProgress, [a, b], [0, 1], { clamp: true })` por paso. |
| Copias que regresan a su dueño | Cambio de estado (no scrub): `useMotionValueEvent(scrollYProgress, "change")` cruza un umbral → `setFase("arco")` → cada `Expediente` HTML con `layoutId` salta a su caja dentro de un `LayoutGroup`. Al subir, regresa. Los expedientes son `div` posicionados sobre el SVG (en porcentajes del `viewBox`), porque `layoutId` funciona bien en HTML y mal en elementos SVG. |
| Compuerta | `motion.rect` que baja con `ease.inOut`, `dur.base`; el paquete se detiene en `p = 0.5` y regresa (`p` 0.5→0). |
| Piedra que cae | `animate` en `y` y `rotate` con `spring.soft`; las claves siguientes cambian `data-state` con retraso escalonado de 60 ms. |
| Cifras en vivo | `<CountUp value={n}>`. |
| Bloques de «Para quién» | `<RevealGroup>` + `<RevealItem>`. |
| Bucle del hero | Cola acotada (máx. 1 en vuelo, uno cada 6–8 s) alimentada por el generador de demo. `useInView` + `visibilitychange` lo pausan. |
| Barra que se compacta | `useScroll()` global → `useTransform` de altura 64→52 px y fondo con opacidad. |

**Nueva primitiva propuesta: `useSceneProgress(ref, pasos)`** en `web/src/components/motion/`: devuelve un
`p[i]` por paso a partir del scroll. Es el mismo contrato de progreso que el motor del pitch (`p[i]` por beat), así
que los componentes de escena son funciones del progreso y no saben si los mueve el scroll (inicio) o la tecla
(pitch).

Valores: todo con `ease`, `dur` y `spring` de `web/src/lib/motion.ts`. Ninguna duración suelta.

### Qué comparte con el panel y el pitch

- **Motor de escena `arco-scene`**: los mismos nodos (`sejuve`, `registro_civil`, `cea`, `finanzas`, directorio), la
  misma tabla `kind → forma y color` (pregunta azul hueca, respuesta verde rellena con sello, bloqueo rojo con barra),
  el mismo ritmo de cola (uno cada ~280 ms en el panel cuando llegan juntos). Dos proyecciones: **alzado** (inicio y
  pitch) y **planta** (el mapa del panel). La forma del paquete y del arco es la misma en las dos.
- **`useArcoEvents()`**: abre `EventSource("/events")`, aprovecha que el hub reenvía su historial (hasta 500 eventos)
  al conectar, y expone `{ estado: "conectado" | "sin_hub", eventos, conteos }`. Lo usan la tira en vivo de aquí y
  el panel.
- **`simularEventos()`**: el generador acotado de la demo (máquina de estados con topes, como la de la referencia).
  Lo usan el bucle del hero, la pantalla de acceso del panel y el pitch si no hay hub.
- **Textos de evento en español** (`lib/arco-copy.ts`): «Verificación de edad», «Cuenta activa en municipio»,
  «Bloqueado: sin fundamento legal». Uno solo para la tira, el feed del panel y el pitch.
- **Archivo de cifras con fuente** (§4), compartido con el pitch.
- **Marca**: `ArcoLockup` en la barra, `ArcoGlyph` como sello de la píldora «sí» (a 16 px o más; debajo de eso el
  sello es un check).

### Datos y endpoints

- **Obligatorio: ninguno.** La página funciona como archivo estático sin hub.
- **Opcional: `GET /events`** (ya existe; reenvía historial). Conteos: `allow`, `deny`, último `verify`.
- **Falta (nice to have):** `GET /api/stats` en el hub con conteos acumulados desde que arrancó (el historial tiene
  tope de 500) y el `head_hash` actual por nodo, para que las claves de la bitácora muestren hashes reales y no
  ilustrativos. `HubEvent` no trae `hash` ni `seq`; agregarlos sería tocar el contrato congelado (avisar a Alondra).

### Se lee completo sin animación

- `useReducedMotion()` en el nivel de la página: las escenas fijas se vuelven secciones normales con su estado final
  dibujado y todos los pasos de texto visibles en orden.
- Cada escena SVG lleva `role="img"` y un `aria-label` que dice lo que muestra («SEJUVE pregunta a Registro Civil;
  Registro Civil responde sí, firmado; los datos no se mueven»). El texto de los pasos está en el DOM, no dentro del
  SVG.
- El bucle del hero no corre; el botón de la piedra funciona igual, sin caída animada (cambio de estado instantáneo).
- **Riesgo encontrado:** `<Reveal>` dice «visible sin JS», pero en el export estático motion escribe en el HTML
  inicial el estado `hidden` (`opacity: 0`). Sin JS, o si la hidratación falla, el contenido no se ve. Para esta
  página: el HTML inicial debe ser el estado final y la animación de entrada se activa solo después de hidratar
  (`initial={false}` hasta montar, o una clase `js` en `<html>` puesta por el script de tema).

### Responsive, proyector y tema

- **Proyector a 150 %** (1920 px reales ≈ 1280 px CSS): titular `clamp(3.5rem, 8.5vw, 9rem)`, tracking `-0.04em`,
  peso 600. Etiquetas de cajas a mínimo 15 px. Trazo de arcos 2 px (no 1). Las escenas usan `viewBox` fijo y escalan
  nítidas.
- **Celular:** el titular baja a ~3.25rem; la arcada muestra 4 arcos y dos cajas a la vez; en las escenas fijas el
  scroll vertical desplaza el dibujo en horizontal (`translateX` con `useTransform`), así nadie tiene que deslizar de
  lado. Las cuatro cajas no caben juntas en vertical: cada paso encuadra el par que habla (SEJUVE + Registro Civil,
  luego SEJUVE + CEA). Barra superior: lockup + un solo botón «Entrar»; «Presentación» pasa al hero y al cierre.
  Usar `svh`, no `vh`.
- **Rendimiento:** solo se anima `transform`, `opacity` y `pathLength`; nunca el atributo `d`. `will-change:
  transform` solo en el grupo que se desplaza.

**Tema principal: claro.** Razones: (1) en un salón con luz, el negro del proyector se vuelve gris y un dibujo de
línea fina en claro sobre oscuro pierde contraste; el trazo marino sobre blanco aguanta. (2) El marino sobre blanco
es el color que comparte con las webs del estado: la página se siente institucional sin parecer plantilla. (3) El
dibujo de plano funciona como papel de arquitecto sin caer en «fondo crema con serif»: blanco puro, Geist.
El oscuro sigue al sistema y a `?tema=oscuro`: fondo `#0A0A0B`, arcos en `#E4EEF6` al 70 %, cajas en `#131315`.
Con azul, verde, rojo y ámbar presentes, no cae en «negro con un acento neón».

**Ámbar: sí, en un solo papel.** Marca las copias de la sección «Hoy» (riesgo, no estado del sistema). Así no se usa
el rojo, que en ARCO significa «bloqueado», algo bueno, y no se mezcla con verde/rojo de estado. Nunca como texto sobre
blanco: relleno `signal`, texto `signal-ink`. Fuera de esa sección no aparece.

---

## 6. Decisiones que necesita tomar Felipe

1. **Concepto.** A «El alzado» (recomendado), B «Una palabra» o C «La bitácora».
2. **Ámbar**: aceptarlo como color de «copias / hoy» y solo eso, o dejar la página sin ámbar (las copias irían en
   gris `muted-foreground`).
3. **Tema principal claro** para el inicio. Si el pitch se decide oscuro, el paso `/` → `/pitch` cambia de tema en
   pantalla; ¿se acepta o el pitch hereda el tema del inicio?
4. **Botón del panel**: ¿lleva al acceso real (TOTP + rol) o, en el modo demo del escenario, directo a la sesión
   preautenticada con el selector de rol? ¿O dos enlaces («Entrar» y «Modo demo»)?
5. **`/pitch` en celular vertical**: el lienzo 1920×1080 se ve chico. Opciones: pedir girar el teléfono, mandar al
   video de respaldo, o que el pitch tenga una lectura vertical (eso es del diseño del pitch).
6. **Atajo `P`** para abrir la presentación desde `/` en el escenario: sí o no.
7. **Tira en vivo** con conteos de `/events`: incluirla o dejar la página 100 % estática.
8. **Qué cifra externa** usa la sección «Hoy» (una sola), cuando Perea entregue.
9. **Nota de cobertura** (Querétaro, San Juan del Río/JAPAM): en el pie o en un tooltip junto a la frase de la CEA.

## 7. Lo que no pude resolver

- **CSP y el export de Next.** C31 pide `Content-Security-Policy: default-src 'self'`. El export estático de Next mete
  `<script>` en línea (carga de RSC y el script de tema de `layout.tsx`); con esa política el navegador los bloquea y
  ninguna superficie hidrata. Hace falta `script-src 'self' 'unsafe-inline'` o hashes por script. Afecta a las tres
  superficies; lo tiene que decidir quien hace el middleware (Diego Pasaye) con Felipe.
- **Hashes reales en la bitácora del inicio**: `HubEvent` no trae `hash` ni `seq`. Sin `/api/stats` (o sin tocar el
  contrato), las claves muestran hashes ilustrativos, marcados como tales.
- **Las cifras**: ninguna confirmada todavía; la página está diseñada para verse completa sin ellas.
- **Ruta del acceso**: no sé si el acceso vive en `/panel` mismo o en `/acceso`; el botón apunta a `/panel` y que el
  panel decida.
- **Dibujo de la arcada**: falta decidir el nivel de detalle (solo líneas de arco y pilar, o también la imposta y el
  canal superior del acueducto real). Recomiendo el mínimo: arco + pilar + una línea de canal, para que no compita
  con los arcos de consulta.
- No se verificó en un proyector real cómo se ve el trazo de 2 px a 150 %; hay que probarlo con la primera versión.
