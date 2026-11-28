# Pitch (`/pitch`): diseño

Ronda de ideación, 27-nov-2026. Superficie: la presentación de 3 minutos, dentro de la web, en React + motion sobre un lienzo de 1920×1080. Fuentes que se leyeron: `doc/design/BRIEF.md`, `doc/pitch-research.md`, `BLUEPRINT.md` (§1, §2, §4, §5), `web/STACK.md`, `web/src/lib/motion.ts`, `web/src/components/motion/*`, `common/schemas.py`, `node/app.py`, `hub/app.py`, `config/*.json`, `doc/brand/final/`.

**En una línea:** el pitch cuenta la historia de **una copia** (la del PDF con el que este equipo se inscribió al hackatón). Las copias se multiplican hasta tapar la slide de gobierno; ARCO las detiene con un arco que solo existe donde la ley lo construyó; el contador de copias de la esquina, que empezó en 15, termina en 0.

---

## 1. Conceptos (arcos narrativos)

| | Arco | Idea central en una frase |
|---|---|---|
| **A (recomendado)** | **La copia que nadie cuenta** | Seguimos una copia del PDF de inscripción del equipo: se multiplica, se reparte en cuatro carpetas y se fuga; ARCO cambia la copia por una pregunta con fundamento y una respuesta sellada, y el contador de copias se queda en cero. |
| B | **El acuse** | Todo el pitch desde el lado de la dependencia que tiene el dato: hoy compartir es quedar expuesta ("la culpa es de quien compartió"); con ARCO cada respuesta le deja un acuse firmado que la defiende. |
| C | **Un trámite, de punta a punta** | Una joven sintética (22 años, Corregidora) pide un apoyo de SEJUVE; un solo mundo continuo, el mapa de red, ocupa todo el escenario de principio a fin, y cada idea es un evento de ese trámite. |

**Por qué A.** El jurado tiene dos mitades: Finanzas, que no es técnica, y TI, que audita ISO 27001. A empieza con algo que le pasó al propio equipo y que cualquiera del jurado reconoce (juntar INE, CURP y recibo en un PDF), así que no hay que convencer a nadie de que el problema existe. Además tiene un hilo visual que se puede medir (el contador de copias) y que llega a un número propio y comprobable: 15 documentos de cinco personas. B es más fuerte para el tema del miedo legal (C27), pero empieza en abstracto; por eso su metáfora central, **el acuse**, entra en A como capítulo 5. C es lo más fiel al producto, pero deja el problema en dos frases y no tiene una apertura que rompa nada.

**Qué se ve, qué se mueve, por qué es de ARCO (A):**
- **Se ve:** una slide de gobierno genérica en Arial; tarjetas de documento con marca de agua "MUESTRA"; cuatro carpetas sobre un escritorio; el glifo de ARCO (sello circular con tres arcos), que se abre y se convierte en acueducto; el mapa de red con los componentes reales del panel; un acuse de recibo; el sello final en marino.
- **Se mueve:** las copias se duplican por generaciones hasta salirse del marco; los arcos se dibujan trazo por trazo; la pregunta cruza el arco y la respuesta regresa sellada; la cadena de la bitácora se rompe y un hilo queda colgando.
- **Por qué es de ARCO:** el glifo de la marca ya es un acueducto (tres arcos bajo un dintel, dentro de un timbre) y el acueducto es el símbolo de Querétaro. El "sello" es literalmente el logo: la marca se eligió como *timbre*. El acuse es el documento que cualquier servidor público reconoce. Ninguna de estas metáforas sirve para otro producto.

---

## 2. La apertura: cómo se rompe la slide aburrida

**El objeto aburrido.** Antes de hablar, en pantalla está una slide institucional genérica: marco blanco de 1600×900 centrado, barra superior marino, título en Arial *"Diagnóstico de intercambio de información entre dependencias · Ejercicio 2026"*, cuatro viñetas (1. Antecedentes · 2. Marco normativo · 3. Requisitos documentales · 4. Anexos), un organigrama de cajitas y el pie *"Página 1 de 47"*. Sin escudo, sin logos del estado ni de ninguna dependencia real: es una parodia del formato, no de una institución.

**El dato propio.** Para inscribirse a este hackatón, el equipo juntó INE, CURP y recibo de domicilio en un PDF y lo subió a un formulario. Son 5 personas × 3 documentos = **15 documentos**. Es la única cifra de la apertura que no depende de Perea, y su fuente es el propio equipo ("Fuente: formulario de inscripción del equipo, nov. 2026").

**La ruptura, en tres clics:**
1. Un puntero ámbar entra desde el borde izquierdo y selecciona la viñeta *"3. Requisitos documentales"* con una caja de selección tipo editor de slides (manijas en las esquinas). La viñeta se abre como un formulario: *"Adjunte INE, CURP y comprobante de domicilio en un solo archivo PDF"*. Cae un archivo `inscripcion_equipo.pdf`, que se abre en abanico en tres tarjetas de documento (abstractas, con "MUESTRA", sin imitar el diseño real de la credencial).
2. La caja de selección salta al título en Arial, el texto se borra y en su lugar entra, palabra por palabra y en Geist, el titular del sistema: **"¿Cuántas copias de su INE tiene el estado?"**. Es el momento en que la slide deja de ser una slide. Al mismo tiempo, el pie *"Página 1 de 47"* se despega, vuela a la esquina superior derecha y se convierte en el contador del pitch: **COPIAS · 15**. El número de página se vuelve la tesis, igual que en el deck de referencia.
3. Las 15 tarjetas se duplican por generaciones (15 → 60 → 240 mosaicos), se salen del marco de la slide, el marco se encoge y cae hacia abajo, tapado. El contador no inventa un total: pasa de 15 a **"¿?"** con un parpadeo. *"Nadie lo sabe."* Una sola tarjeta se separa del montón y se va por el borde derecho dejando una estela: la fuga.

**Cuidado con el tono.** No se critica al organizador del hackatón (puede estar en el jurado): la frase es "así funciona todo hoy", y el formulario se nombra como "un formulario", sin capturas ni nombres.

---

## 3. Metáforas y el sistema que las une

### Una metáfora por idea

| Idea | Metáfora | Dónde |
|---|---|---|
| Cada trámite multiplica copias | **La copia que se multiplica**: mosaico de tarjetas que se reproduce hasta tapar la slide | Apertura |
| El mismo dato está en todas partes | **Las cuatro carpetas**: la misma tarjeta dentro de cuatro carpetas; cuando una cae, la tarjeta se marca en las cuatro | Carpetas |
| El miedo a compartir | **El sello de culpa**: la flecha de la transferencia se enciende de regreso y estampa *"¿Quién lo compartió?"* sobre la carpeta de quien dio el dato | Carpetas |
| Verificar sin copiar | **El acueducto**: el glifo se abre y sus tres arcos se vuelven un acueducto; por encima solo viaja la pregunta y regresa la respuesta, el dato se queda en su origen | Acueducto |
| Respuesta firmada | **El sello**: la dependencia que tiene el dato estampa su "sí" con el glifo de ARCO | Acueducto, demo |
| Sin fundamento no hay consulta | **El arco que no existe**: entre SEJUVE y Finanzas no hay arco; la consulta llega a la orilla y se detiene. *"Sin fundamento, no hay arco."* | Demo |
| Bitácora encadenada y reconciliada | **La cadena y su espejo**: dos cadenas paralelas unidas por hilos de `tx_id`; borrar un eslabón la rompe y deja un hilo colgando del otro lado | Demo |
| Evidencia y respaldo legal | **El acuse**: cada consulta deja un acuse de recibo firmado que dice qué se entregó, a quién y con qué fundamento; el sello de culpa se cambia por un acuse | Acuse |
| Se monta encima de lo que existe | **Lo que se pone encima**: cajas de ARCO apoyadas sobre los cilindros de las bases actuales, sin tocarlos | Cierre |

### Lo que no cambia en todo el pitch (identidad)

- **Titular:** Geist Sans 600, 104 px, interlineado 1.0, tracking −0.035em, color `foreground` del mundo. Siempre en la misma caja: **x = 120, y = 112, ancho máximo 1180 px**, alineado a la izquierda, máximo dos líneas. Entra con `<KineticText progress>` palabra por palabra. Un solo titular por beat.
- **Línea de fuente:** Geist Mono 22 px, `muted-foreground`, 28 px debajo del titular. Toda cifra lleva aquí su fuente y fecha. Sin fuente, la cifra no sale.
- **Cifra protagonista** (cuando un beat es un número): Geist Sans 600, 200 px, `tabular`, en la misma caja del titular; el titular baja a 56 px debajo de ella.
- **HUD:** arriba a la derecha, alineado a x = 1800, y = 72: etiqueta Geist Mono 22 px en mayúsculas + número Geist Mono 56 px (`COPIAS · 15`). Abajo a la izquierda (120, 1008): marcador de capítulo, Geist Mono 20 px, *"02 · LAS CARPETAS"*. Abajo a la derecha (1756, 984): glifo de 44 px en un solo color.
- **Zona segura:** 120 px a los lados, 72 px arriba y abajo. **Línea de suelo:** y = 880; todo objeto del mundo se apoya en ella o se refiere a ella (escritorio, base del acueducto, nodos del mapa).
- **Tamaños mínimos en el lienzo:** texto de lectura 32 px, etiquetas 26 px, metadatos mono 22 px. El requisito es que se lea desde el fondo de la sala, y eso se resuelve con tamaño, peso y composición. El lienzo se escala solo, así que el zoom del navegador no cambia nada. Se revisa en 1920×1080 y en 1366×768: a 1366 px de ancho el lienzo queda al 71 %, y aun así los metadatos de 22 px salen a unos 16 px reales y el texto de lectura de 32 px a unos 23 px.
- **Movimiento:** solo los tokens de `motion.ts`. `ease.out` para entradas, `ease.inOut` para viajes de paquetes y cambios de estado, `ease.in` para salidas; `spring.snappy` para sellos, `spring.soft` para nodos que aparecen; `ACTION_GAP` (0.7 s) entre acciones del puntero.

### Cómo cambia el mundo entre capítulos

Cada capítulo cambia el **material** del fondo, no la tipografía ni el HUD:

| Capítulo | Mundo | Fondo | Trazo |
|---|---|---|---|
| 01 Apertura | La slide de oficina (la única parte en Arial, como objeto ajeno) | blanco | marino plano, sombras de clip-art |
| 02 Carpetas | Escritorio de papel, luz de día | `#F3F4F5` | marino, contorno 3 px |
| 03 Acueducto | Cielo pálido, dibujo de línea | azul pálido `#E4EEF6` | marino, 6 px, los arcos se dibujan con `pathLength` |
| 04 Demo | Dentro del arco: la sala de control, donde solo brillan las señales | negro neutro `#0A0A0B`, tarjetas `#131315` (o la variante clara, ver §8) | azul medio para la petición, `ok` para la respuesta firmada, `blocked` para lo bloqueado |
| 05 Acuse | De vuelta al papel: el expediente | `#F3F4F5`, hoja blanca | marino, sellos de goma |
| 06 Cierre | El sello final | termina en marino `#242B57` a sangre | blanco |

El cierre en marino es a propósito: es el color que ARCO comparte con las webs del estado. El pitch termina en "esto es del estado", no en "esto es una startup".

### Color

- **Ámbar `#F2A93B`: sí, con un solo significado: "esto, ahora".** Es el puntero que entra desde el borde, la caja de selección de la apertura, el contorno de la tarjeta que se está señalando y el número del HUD. Nunca hay dos cosas en ámbar al mismo tiempo. Sobre fondo claro, el texto en ámbar usa `signal-ink`. Se justifica porque, con una sola persona presentando y sin puntero láser, alguien tiene que decirle al ojo dónde mirar. Ese trabajo no lo puede hacer el rojo ni el verde, que son estados.
- **`ok` y `blocked` solo como estado**, nunca como decoración. La fuga de la apertura y la carpeta que cae **no** son rojas: no son una consulta bloqueada. El rojo aparece por primera vez en el pitch cuando ARCO bloquea a Finanzas, y por eso pesa.
- Nada de degradados. Planos y trazos gruesos.

### Transiciones (`enterWith`)

Mismo contrato que en el deck de referencia: `{ dur, render({ A, B, p }) }`, donde A y B son los dos árboles de escena montados a la vez y la transición solo escribe `transform`, `opacity` y `clip-path`. Todas duran `dur.scene` (1.1 s) y ocurren dentro del `delay` del primer beat de la escena entrante.

| Transición | Qué hace | Usada en |
|---|---|---|
| `cut` | corte seco | Apertura (entra en frío) |
| `fold` | el mosaico de copias colapsa en una pila en (960, 700), A se pliega en `scaleY` hacia la línea de suelo y B se despliega | → Carpetas |
| `rise` | el escritorio baja y el cielo sube desde la línea de suelo | → Acueducto |
| `through-arch` | la cámara entra por el arco central: A escala de 1 a 6 con origen en (960, 720) mientras B aparece recortado por la forma del arco (`clip-path: path()`) que crece | → Demo |
| `wipe-up` | B sube desde abajo con un borde recto | → Acuse, → Cierre |
| `seal` | círculo que crece desde el glifo de la esquina (`clip-path: circle()`) | dentro del cierre, beat final |

---

## 4. El producto en acción: escena del deck, no ceder la pantalla

**Decisión: la demo es una escena del deck que monta los componentes reales del panel** (mapa de red, tarjeta de resultado firmado, bitácora) en versión de escenario: más grandes, con trazos más gruesos y menos detalle. Se alimenta de una fuente de datos intercambiable:

- **`vivo`** (el modo por defecto si el chequeo previo sale en verde): cada beat de acción llama a la API real del hub y la escena se dibuja con los `HubEvent` que llegan por `/events`. La coreografía (cuándo sale el paquete, cuánto tarda en cruzar) la marca el beat; **el resultado** (verde o rojo, `tx_id`, código de rechazo, hora) sale del evento real.
- **`guion`**: los mismos componentes con una lista de `HubEvent` grabada, con el esquema exacto de `common/schemas.py`. Es la que se usa para el video de respaldo y si el hub no responde.

**Por qué no ceder la pantalla al panel real y regresar:**
- Lo presenta **una persona con clicker**. Un clicker solo manda PageDown, PageUp y a veces `B`, F5 o Esc: no puede hacer clic dentro del panel ni cambiar de ventana. El blueprint suponía que una segunda persona hacía los clics; con una sola, ceder la pantalla obliga a caminar a la laptop a la mitad del pitch.
- Cambiar de ventana rompe el foco del teclado: el siguiente PageDown puede caer en la ventana equivocada.
- El panel está hecho para operarse de cerca: tiene tablas, formularios y varios datos a la vez, con texto de interfaz de unos 14–16 px. Desde el fondo de la sala eso no se lee. En el deck, la misma pieza va sola, grande (texto ≥ 26 px en el lienzo) y con una frase por beat.
- Con `vivo`, la escena **sí ejecuta el flujo real**: lo que se ve es la API de verdad respondiendo, sin salir del deck. El panel completo se enseña en el Q&A (*"¿Quieren verlo en el panel?"*).

**Cómo se reparte el riesgo en vivo:**

| Riesgo | Cómo se cubre |
|---|---|
| El hub o un nodo no responde | **Compuerta por beat:** la escena congela `p` en el punto de llegada (p = 0.6) hasta que llegue el evento con ese `tx_id`, como máximo 1.5 s. Si no llega, ese beat se dibuja con el guion y cambia la etiqueta (ver abajo). |
| La latencia cambia el ritmo hablado | La animación no espera a la red salvo en esas compuertas (tres en total: d2, d5, d7). El peor caso suma 4.5 s, menos que los 5.5 s de holgura del pitch. |
| Mezclar vivo y guion engaña al jurado | **Regla de honestidad:** la etiqueta de la escena dice **EN VIVO · 127.0.0.1 · sin internet** solo cuando los eventos de ese beat vinieron del hub. Si no, dice **REPRODUCCIÓN · corrida de las HH:MM**. La nota del presentador cambia sola a la frase que corresponde (d0 tiene dos versiones). Ante auditores, un "en vivo" falso es peor que una demo grabada. |
| El ensayo deja la bitácora rota | Hace falta un `POST /api/demo/reset` que deje las bases en un estado conocido antes de cada corrida (ver §9). |

---

## 5. Tabla de escenas

**Convenciones.** `T = delay + dur + hold` es lo que dura el beat en modo automático y lo que se presupuesta al hablar. `p` es el progreso 0..1 del beat (avanza `dt/dur` después de `delay`; los beats anteriores se completan 3× más rápido y los posteriores se revierten 2.4× más rápido, como en el motor de referencia). `k(t0, t1, ease)` es la rampa de `p` entre dos valores. Las coordenadas son del lienzo de 1920×1080, en formato (x, y) de la esquina superior izquierda y w×h. La columna "acum." es el segundo del pitch en el que termina el beat; la vista de presentador la usa para calcular si vas adelantado o atrasado.

Ritmo de habla supuesto: unas 2.4 palabras por segundo como máximo. Ninguna nota pasa de ese ritmo para su `T`.

### 01 · `apertura` · "La slide aburrida" · `enterWith: cut` · mundo: slide de oficina

| beat | delay / dur / hold → T (acum.) | En pantalla | Nota del presentador |
|---|---|---|---|
| a0 | 0 / 0 / ∞ → **0** (no cuenta) | La slide aburrida, quieta. | *(Pre-roll mientras el jurado se acomoda. El reloj arranca con el primer clic.)* |
| a1 | 0.3 / 2.4 / 4.8 → **7.5** (7.5) | Formulario: *"Adjunte INE, CURP y comprobante de domicilio en un solo archivo PDF"* · chip `inscripcion_equipo.pdf` | "Para inscribirnos a este hackatón, los cinco subimos INE, CURP y comprobante de domicilio en un solo PDF." |
| a2 | 0.2 / 1.8 / 3.8 → **5.8** (13.3) | **¿Cuántas copias de su INE tiene el estado?** · HUD `COPIAS · 15` · fuente: *"Formulario de inscripción del equipo, nov. 2026"* | "Una pregunta: ¿cuántas copias de su INE tiene hoy el gobierno del estado?" |
| a3 | 0 / 3.0 / 2.4 → **5.4** (18.7) | **Nadie lo sabe.** · HUD `COPIAS · ¿?` | "Nadie lo sabe. Y cada copia es una fuga esperando ocurrir." |

**Lienzo y animación**
- **a0.** Marco de la slide en (160, 90), 1600×900, blanco con sombra suave. Barra marino de 1600×96. Título Arial 54 px en (220, 220). Viñetas Arial 36 px desde (220, 360), 64 px entre líneas. Organigrama de 5 cajas en (1080, 400), 560×360. Pie *"Página 1 de 47"* Arial 22 px en (1600, 950). Precarga: antes de a0 se muestra una barra *"Abriendo presentación…"* (también parodia) mientras corre el chequeo previo.
- **a1.** Puntero ámbar entra desde x = −40 hasta la viñeta 3: `k(0, 0.25, ease.out)`. Caja de selección (brand-2, 2 px, manijas de 10 px) alrededor de la viñeta: `k(0.25, 0.35)`. La viñeta se abre en un panel de formulario en (980, 300), 700×460: `k(0.35, 0.6, ease.out)`, altura de 0 a 460. Chip del PDF cae desde y = −80 hasta (1040, 520): `k(0.55, 0.75, spring.snappy)`. Tres tarjetas de documento de 220×140 se abren en abanico desde el chip (−12°, 0°, 12°): `k(0.75, 1, ease.out)`.
- **a2.** La caja de selección salta al título Arial: `k(0, 0.15)`. El título Arial se borra letra por letra (recorte de derecha a izquierda): `k(0.15, 0.4, linear)`. Titular Geist en la caja fija: `KineticText` con `k(0.35, 0.9)`. El pie *"Página 1 de 47"* se traslada a (1800, 72), escala 1 → 2.5 y cambia de fuente a Geist Mono: `k(0.4, 0.85, ease.inOut)`. El número sube de 0 a 15 con `CountUp value` en `k(0.7, 1)`. Las tres tarjetas se replican en una cuadrícula de 5×3 (15 tarjetas de 150×95) en (980, 420): `k(0.5, 1, ease.out)`, escalonadas 0.03 por tarjeta.
- **a3.** Tres generaciones de mosaico (15 → 60 → 240, con `<use>` de un `<symbol>` SVG, cada generación a la mitad de tamaño y cubriendo más área): `k(0, 0.2)`, `k(0.2, 0.45)`, `k(0.45, 0.7)`, cada una desde el centro hacia afuera y rebasando el marco. El marco de la slide escala 1 → 0.62, gira 4° y baja 260 px: `k(0.3, 0.8, ease.in)`. HUD: el 15 parpadea dos veces y se cambia a "¿?": `k(0.5, 0.65)`. Titular `KineticText` `k(0.4, 0.8)`. Una tarjeta se separa del mosaico en (1500, 620) y sale por x = 1980 con una estela de 3 px: `k(0.75, 1, ease.in)`.

### 02 · `carpetas` · "Si una cae, caen todas" · `enterWith: fold` · mundo: escritorio

| beat | delay / dur / hold → T (acum.) | En pantalla | Nota del presentador |
|---|---|---|---|
| c0 | 1.1 / 2.6 / 3.3 → **7.0** (25.7) | **El mismo documento, en cuatro carpetas.** | "Cada trámite pide los mismos documentos. Viajan por correo y se quedan en carpetas de cuatro dependencias." |
| c1 | 0.2 / 1.6 / 4.2 → **6.0** (31.7) | **[cifra de Perea (fuente)]** + titular de 56 px con su lectura · línea de fuente con institución y fecha | "[Frase de Perea con la cifra, ≤ 14 palabras.]" |
| c2 | 0 / 1.8 / 1.4 → **3.2** (34.9) | **Si una cae, caen todas.** | "Si una cae, caen todas." |
| c3 | 0.2 / 2.0 / 5.2 → **7.4** (42.3) | **La responsable es la dependencia.** · fuente: *"LPDPPSO Qro, arts. 23–24 y 31–35"* + *"[tamaño de equipos de TI: fuente de Perea o mentores STI]"* | "Ante la ley estatal, la responsable es la dependencia: equipos de TI de tres personas." |
| c4 | 0.2 / 2.4 / 4.4 → **7.0** (49.3) | **La culpa es de quien compartió.** | "Por eso hoy ninguna dependencia quiere compartir: si hay una fuga, la culpa es de quien compartió." |

**Lienzo y animación**
- **c0.** Cuatro carpetas SVG (pestaña + cuerpo, contorno marino de 3 px) de 300×230, con la base en y = 880 y centros en x = 300, 740, 1180, 1620. Etiquetas Geist 28 px debajo: SEJUVE, Registro Civil, CEA, Finanzas. Aparecen con `spring.soft`, escalonadas: `k(0, 0.35)`. Desde la pila que dejó `fold` en (960, 700), cuatro copias de la tarjeta INE "MUESTRA" (180×114) viajan cada una a su carpeta en arco: `k(0.3, 0.85, ease.inOut)`, escalonadas 0.06. Titular `KineticText` `k(0.1, 0.6)`. HUD se queda en `COPIAS · ¿?`.
- **c1.** Las carpetas bajan a 60 % de opacidad: `k(0, 0.2)`. Cifra protagonista de 200 px en la caja del titular, `CountUp value` de 0 a la cifra con `k(0.1, 0.8, ease.out)`. Fuente en mono 22 px: `k(0.6, 0.9)`. **Qué dato pide esta escena:** ver §10, P1.
- **c2.** Opacidad de regreso a 100 %. La carpeta de SEJUVE gira de 0 a −12° sobre su esquina inferior izquierda y su tarjeta se desliza 140 px hacia afuera: `k(0, 0.5, spring.snappy)`. La **misma** tarjeta en las otras tres carpetas recibe el contorno ámbar, una tras otra: `k(0.45, 0.9)`, escalonadas 0.1. Nada en rojo: una fuga no es una consulta bloqueada.
- **c3.** Debajo de la carpeta caída aparecen tres pictogramas de persona (círculo de 36 px + cuerpo redondeado, contorno marino) en (200–420, 700): `k(0, 0.4, spring.soft)`. Etiqueta *"TI · 3 personas"* en Geist 26 px. Etiqueta legal tipo ficha *"Responsable: la dependencia"* que se coloca sobre la carpeta de SEJUVE: `k(0.4, 0.8, ease.out)`. Titular `k(0.1, 0.6)`.
- **c4.** Flecha de transferencia de Registro Civil a SEJUVE (curva sobre las carpetas, trazo de 4 px): `pathLength` con `k(0, 0.35, ease.out)`. Desde la tarjeta fugada, una estela punteada recorre la flecha **en sentido contrario** hasta Registro Civil: `k(0.4, 0.75, ease.inOut)`. Un sello de goma marino *"¿QUIÉN LO COMPARTIÓ?"* (360×120, −6°) cae sobre la carpeta de Registro Civil: escala 1.6 → 1 con `spring.snappy`, `k(0.75, 0.9)`. Titular `k(0.2, 0.7)`.

### 03 · `acueducto` · "Verificar sin copiar" · `enterWith: rise` · mundo: cielo pálido

| beat | delay / dur / hold → T (acum.) | En pantalla | Nota del presentador |
|---|---|---|---|
| q0 | 1.1 / 2.6 / 3.3 → **7.0** (56.3) | **Verificar sin copiar.** · lockup ARCO | "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial. La idea es verificar sin copiar." |
| q1 | 0.2 / 1.8 / 6.0 → **8.0** (64.3) | **Pregunta, no pide.** · tarjeta de pregunta en SEJUVE | "Cuando SEJUVE necesita saber si un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos." |
| q2 | 0.2 / 3.2 / 5.4 → **8.8** (73.1) | **Le pregunta a quien ya tiene el dato.** · bajo cada arco: `POL-SEJUVE-RC-001 · art. 64 fr. II` | "Le pregunta a la dependencia que ya tiene el dato, con un fundamento legal registrado, y recibe solo un sí, firmado." |
| q3 | 0.2 / 1.6 / 2.0 → **3.8** (76.9) | **El dato se queda en casa.** · HUD agrega `NUEVAS CON ARCO · 0` | "El dato nunca sale de su dueño." |

**Lienzo y animación**
- **q0.** Las carpetas se hunden bajo la línea de suelo durante `rise`. El glifo se dibuja grande con centro en (1340, 600) y r = 260, trazo marino: el aro con `pathLength` `k(0, 0.45, ease.out)`, el dintel `k(0.35, 0.55)` y los tres arcos suben desde la base `k(0.5, 0.9, spring.soft)`, escalonados 0.08. El lockup ARCO (de `doc/brand/final/arco-lockup.svg`, sin redibujar) entra en la caja del titular a 120 px de alto: `k(0.2, 0.6)`. Luego el titular "Verificar sin copiar." lo sustituye: `k(0.6, 1)`.
- **q1.** El aro del glifo se "desenrolla" en la línea de suelo y los tres arcos se estiran en horizontal hasta formar un acueducto de x = 360 a 1560 (tres arcos de 400×320, dintel/camino en y = 540): `k(0, 0.6, ease.inOut)`. Nodo SEJUVE (un sello circular de r = 56 con su nombre en Geist 28 px) en (200, 540), a la izquierda del camino. Registro Civil en (1720, 470) y CEA en (1720, 640) a la derecha, cada uno con una casita de contorno que guarda su registro. Tarjeta de pregunta de 300×120 junto a SEJUVE: *"¿18–29 años?"* y *"¿Vive en Qro?"* en Geist 30 px, finalidad *"Juventudes 2026"* en mono 22 px: `k(0.6, 0.9, ease.out)`. Titular `k(0.1, 0.5)`.
- **q2.** Bajo cada arco aparece su etiqueta de política en mono 22 px: `k(0, 0.15)`. La tarjeta "¿18–29?" viaja sobre el dintel a Registro Civil y la de "¿Vive en Qro?" a CEA (desfase de 0.08): `k(0.08, 0.45, ease.inOut)`, con `offset-path` sobre la curva del camino. En cada origen, un sello con el glifo de 80 px estampa una pastilla **"sí"** (color `ok`): escala 1.6 → 1, giro −8° → 0, `spring.snappy`, `k(0.5, 0.65)`. Las dos pastillas regresan por el camino hasta SEJUVE: `k(0.68, 0.98, ease.inOut)`.
- **q3.** En Registro Civil, un contorno punteado del registro ("acta") intenta seguir al "sí", avanza 40 px y regresa: `k(0.1, 0.5, spring.soft)`. Debajo del HUD de copias aparece una segunda línea, **`NUEVAS CON ARCO · 0`**, en `foreground` (no en verde: el cero es un resultado, no un estado): `k(0.4, 0.8)`. Titular `k(0.1, 0.6)`.

### 04 · `demo` · "En vivo" · `enterWith: through-arch` · mundo: sala de control (negro neutro)

Mapa en la zona x 120–1240, y 380–1000. Nodos como sellos de r = 56 con nombre en Geist 28 px debajo: **SEJUVE (300, 700) · Registro Civil (820, 470) · CEA (820, 930) · Finanzas (1180, 700)**. Directorio pequeño, con contorno punteado y r = 36, en (1180, 440), con la etiqueta *"Directorio · llaves y políticas"* y líneas punteadas tenues al 20 % hacia todos los nodos: se ve que no está en el camino de los datos (C34). Las conexiones autorizadas se dibujan como **arcos** (curvas que se abomban hacia afuera); entre SEJUVE y Finanzas **no hay arco**. Columna derecha: tarjeta de resultado firmado en (1340, 200), 460×360, y bitácora en (1340, 600), 460×400. Etiqueta de fuente de datos arriba del mapa, en (120, 392): `EN VIVO · 127.0.0.1 · sin internet` o `REPRODUCCIÓN · corrida HH:MM`.

| beat | delay / dur / hold → T (acum.) | En pantalla | Nota del presentador |
|---|---|---|---|
| d0 | 1.1 / 1.8 / 2.4 → **5.3** (82.2) | **Cuatro dependencias, sin internet.** | *vivo:* "Estas son cuatro dependencias corriendo en nuestras laptops, sin internet." / *guion:* "Esta es la corrida de esta mañana: cuatro dependencias en nuestras laptops." |
| d1 | 0.2 / 1.6 / 2.0 → **3.8** (86.0) | **Una funcionaria abre el folio.** · formulario con folio `SEJ-2026-3f9a1c7e5b2d` | "La funcionaria de SEJUVE abre el folio y consulta." |
| d2 | 0.2 / 3.2 / 1.6 → **5.0** (91.0) · compuerta en p = 0.6 | **Viaja cifrada.** | "La pregunta viaja cifrada a Registro Civil y a la CEA…" |
| d3 | 0.2 / 1.6 / 2.2 → **4.0** (95.0) | **Documentos copiados: 0** | "Cumple los requisitos. Documentos copiados: cero." |
| d4 | 0.2 / 2.0 / 3.4 → **5.6** (100.6) | **Un funcionario curioso.** | "Ahora, un funcionario curioso le pregunta a Finanzas si esta persona debe predial." |
| d5 | 0.1 / 1.6 / 4.8 → **6.5** (107.1) · compuerta en p = 0.3 | **Sin fundamento, no hay arco.** · `POLICY_NO_PURPOSE` | "Bloqueado: SEJUVE no tiene fundamento legal para esa pregunta. Y quedó registrado en las dos bitácoras." |
| d6 | 0.2 / 1.8 / 1.2 → **3.2** (110.3) | **¿Y si alguien borra el registro?** | "¿Y si alguien borra ese registro?" |
| d7 | 0.2 / 2.4 / 3.8 → **6.4** (116.7) · compuerta en p = 0.4 | **Lo detectamos.** · `RUPTURA · seq 43` · `1 entrada sin pareja` | "La cadena se rompe, la bitácora de la otra dependencia no coincide, y lo detectamos." |

**Lienzo y animación**
- **d0.** Nodos aparecen con `spring.soft`, escalonados 0.08: `k(0, 0.4)`. Arcos SEJUVE–RC y SEJUVE–CEA se dibujan (`pathLength`, 4 px, `brand-3`): `k(0.3, 0.8, ease.out)`. Directorio y sus líneas punteadas: `k(0.6, 0.9)`. Etiqueta de fuente: `k(0.8, 1)`. HUD: `NUEVAS CON ARCO · 0` sigue; la línea `COPIAS · ¿?` se atenúa al 40 %.
- **d1.** Diorama de la pantalla del funcionario (componente real, versión escenario) en (120, 420), 420×190: folio prellenado en mono 24 px, *"CURP · en el expediente"* enmascarada (nunca se muestra), botón *Verificar*: `k(0, 0.3, ease.out)`. Puntero ámbar desde el borde izquierdo hasta el botón: `k(0.3, 0.6)`, pausa de `ACTION_GAP`, y presiona (escala 0.96): `k(0.85, 0.95)`. **vivo:** en p = 0.9 se hace `POST /api/officer/verify` con el ciudadano sintético fijo del guion.
- **d2.** Dos paquetes (32 px, `brand-2`, con icono `Lock` de lucide) salen de SEJUVE por cada arco: `k(0.05, 0.55, ease.inOut)`. Al llegar, el nodo custodio pulsa (anillo que se expande): `k(0.55, 0.62)`. **Compuerta en p = 0.6:** se espera el evento `query_in · allow` de cada custodio con el `tx_id` de la petición (máximo 1.5 s). Paquetes verdes (`ok`, con un sello de 20 px) regresan: `k(0.62, 0.98, ease.inOut)`. En la bitácora entran dos líneas, en mono 22 px y con **la hora real**: *"14:02:11 · SEJUVE → Registro Civil · edad · permitido · A.5.14 A.8.15"*: `k(0.7, 1)`.
- **d3.** Tarjeta de resultado firmado (componente real) en la columna derecha: dos renglones *"Edad 18–29: sí · Registro Civil · firma Ed25519 ✓"* y *"Cuenta activa en municipio: sí · CEA · firma ✓"*, con `jti` y `req_hash` truncados en mono; ningún CURP: `k(0, 0.5, ease.out)`. El sello del glifo se estampa en la esquina de la tarjeta: `k(0.45, 0.6, spring.snappy)`. Cifra protagonista "0" con la etiqueta *"documentos copiados"* en la caja del titular: `k(0.3, 0.8)`.
- **d4.** La tarjeta de resultado se reduce a 50 % y sube: `k(0, 0.2)`. Un funcionario (mismo diorama, con *officer_ref* distinto) aparece: `k(0, 0.3)`. Un paquete sale de SEJUVE hacia Finanzas por una **línea punteada recta** (no hay arco): `k(0.3, 0.9, ease.inOut)`. **vivo:** en p = 0.3 se hace `POST /api/officer/demo/unauthorized`.
- **d5.** **Compuerta en p = 0.3:** se espera `deny` de Finanzas. El paquete choca contra el sello de Finanzas, se detiene y se vuelve `blocked`; el anillo de Finanzas destella en rojo una vez: `k(0.3, 0.5, spring.snappy)`. Código `POLICY_NO_PURPOSE` en mono 24 px junto a Finanzas: `k(0.45, 0.65)`. Dos líneas rojas en la bitácora, una por cada lado (SEJUVE sale, Finanzas entra): `k(0.55, 0.85)`. Titular `k(0.2, 0.7)`. Contador pequeño bajo la bitácora: *"bloqueadas: 1"*.
- **d6.** El mapa baja a 30 % de opacidad y se corre 200 px a la izquierda; la bitácora crece a (1000, 200), 800×800, y se parte en **dos cadenas paralelas**: SEJUVE en x 1040–1380 y Finanzas en x 1440–1780. Cada entrada es un eslabón de 340×88 con `seq`, hora y `hash` truncado. Hilos finos unen las entradas con el mismo `tx_id`: `k(0, 0.5, ease.inOut)`. El puntero ámbar entra desde el borde derecho y selecciona el eslabón rojo `seq 42` del lado de SEJUVE: `k(0.5, 0.8)`. **vivo:** en p = 0.85, `POST /api/officer/demo/tamper` (endpoint que falta, §9).
- **d7.** El eslabón 42 colapsa a altura 0: `k(0, 0.25, ease.in)`. Los de abajo suben y el campo `prev` del 43 destella en rojo; la cadena se separa con un hueco visible: `k(0.25, 0.4, spring.snappy)`. **Compuerta en p = 0.4:** se espera el resultado de la verificación (endpoint que falta, §9). Del lado de Finanzas, el hilo de ese `tx_id` queda suelto y cae: `k(0.4, 0.6)`. Banda inferior en mono 24 px: *"Verificación: ruptura en seq 43 · Reconciliación: 1 entrada sin pareja (tx 7c2e…)"*: `k(0.6, 0.85)`. Titular `k(0.5, 0.9)`.

### 05 · `acuse` · "El acuse" · `enterWith: wipe-up` · mundo: expediente de papel

Hoja del acuse (blanca, 760×860) en (1040, 110). Renglones en Geist 26 px y valores en mono 22 px.

| beat | delay / dur / hold → T (acum.) | En pantalla | Nota del presentador |
|---|---|---|---|
| e0 | 1.1 / 2.6 / 4.1 → **7.8** (124.5) | **Cada consulta deja un acuse.** · chips `A.5.15 Control de acceso` · `A.8.15 Registro` · `A.8.24 Criptografía` | "Cada consulta genera evidencia de operación para controles del Anexo A de ISO 27001." |
| e1 | 0.2 / 1.4 / 3.8 → **5.4** (129.9) | Sellos *FINALIDAD · art. 12* y *PROPORCIONALIDAD · art. 19* | "Y aplica en código la finalidad y la proporcionalidad que pide la ley estatal." |
| e2 | 0.2 / 2.2 / 8.2 → **10.6** (140.5) | **Compartir se vuelve un acuse.** | "Si hay un incidente, cada dependencia demuestra qué entregó, a quién y con qué fundamento. Compartir deja de ser un riesgo: se vuelve un acuse." |
| e3 | 0.2 / 1.4 / 1.2 → **2.8** (143.3) | `evidencia_2026-11-28.zip` | "Y se exporta con un botón." |
| e4 *(recortable)* | 0.2 / 1.2 / 4.6 → **6.0** (149.3) | `ML-KEM + X25519 · sin blockchain · sin nube · directorio: 0 datos personales` | "Cifrado híbrido, sin blockchain, sin nube; el directorio nunca ve un dato personal." |

**Lienzo y animación**
- **e0.** La hoja sube con el `wipe-up`. Se llena renglón por renglón (escalonado 0.06): *Acuse de consulta · tx 9f1c…* · *Entregó: Registro Civil* · *Recibió: SEJUVE* · *Qué: 1 respuesta sí/no* · *Fundamento: LPDPPSO Qro art. 64 fr. II* · *Política: POL-SEJUVE-RC-001* · *Hora: 14:02:11* (la hora real de d2 en `vivo`): `k(0, 0.6, ease.out)`. Tres chips (`Badge` de shadcn, versión escenario a 26 px) entran desde el borde izquierdo y se pegan en el margen de la hoja: `k(0.5, 0.95)`, escalonados 0.1. Titular `k(0.1, 0.6)`.
- **e1.** Dos sellos circulares de goma (marino, 180 px, −6° y 4°) caen sobre la hoja en (1120, 720) y (1440, 760): escala 1.6 → 1 con `spring.snappy`, `k(0.1, 0.35)` y `k(0.4, 0.65)`.
- **e2.** A la izquierda, en (120, 520) y a 50 % de escala, regresa la escena de c4: dos carpetas, la flecha y el sello *"¿QUIÉN LO COMPARTIÓ?"*: `k(0, 0.25)`. El sello de culpa se despega y sale girando: `k(0.3, 0.5, ease.in)`. En su lugar, una miniatura del acuse se coloca sobre Registro Civil con *"Entregó: 1 sí/no · art. 64 fr. II · firmado"*: `k(0.5, 0.8, spring.snappy)`. Titular `k(0.6, 1)`. Es la vuelta de B: el miedo de c4 se resuelve aquí.
- **e3.** La hoja y dos copias detrás se apilan y entran en una caja (icono `FileArchive` de lucide, 160 px) con el nombre del zip en mono 28 px y la lista `audit_log.jsonl · chain_verification.json · soa_extract.html · pentest_report.html`: `k(0, 0.7, ease.inOut)`.
- **e4.** Cuatro renglones en mono 30 px con check, uno por uno: `k(0, 0.8)`. **Condicional:** si falló el spike PQ (C6), el primer renglón no existe y la nota empieza en "Sin blockchain…"; si pasó la compuerta de Rust (C35), se agrega un renglón *"núcleo criptográfico en Rust"* sin frase hablada extra. Es el primer beat que se salta si vas tarde (tecla `S`).

### 06 · `cierre` · "Menos copias" · `enterWith: wipe-up` · mundo: papel → marino

| beat | delay / dur / hold → T (acum.) | En pantalla | Nota del presentador |
|---|---|---|---|
| f0 | 1.1 / 2.0 / 3.3 → **6.4** (155.7) | **Se pone encima de lo que ya existe.** | "Es software libre: una máquina virtual por dependencia, encima de sus bases actuales, sin reescribir nada." |
| f1 | 0.2 / 1.6 / 3.2 → **5.0** (160.7) | **Piloto: 90 días.** · *SEJUVE + Registro Civil + CEA · un programa* · marcador *"EIPD a la Comisión 30 días antes (art. 70)"* | "Proponemos un piloto de 90 días: SEJUVE, Registro Civil y CEA, un programa." |
| f2 | 0.2 / 1.6 / 5.8 → **7.6** (168.3) | **¿Quién consultó mis datos?** · *Acceso y rectificación, ante una sola fuente.* | "Y cada ciudadano puede ver quién consultó sus datos y para qué: acceso y rectificación, ante una sola fuente." |
| f3 | 0.2 / 2.4 / 3.6 → **6.2** (174.5) | **ARCO. Verificar sin copiar.** · resumen en vivo · *Overfitters · LEIA* | "Menos copias, menos fugas, menos carga para TI. ARCO: verificar sin copiar. Somos Overfitters." |

**Lienzo y animación**
- **f0.** Cuatro cilindros de base de datos (contorno marino, 160×200) sobre la línea de suelo en x = 360, 760, 1160, 1560, con la etiqueta *"base actual · solo lectura"*. Cuatro cajas *"VM ARCO"* (200×110) bajan y se apoyan encima de cada cilindro sin tocarlos (queda un hueco de 8 px con la vista de solo lectura dibujada como una línea): `k(0.1, 0.7, spring.soft)`, escalonadas 0.08. Un acueducto pequeño une las cuatro cajas: `pathLength` `k(0.6, 1)`.
- **f1.** Barra de tiempo en y = 620, de x = 120 a 1800: ticks de *día 1* a *día 90* en mono 22 px, que se llenan con `k(0.1, 0.8, ease.out)`. Marcador a la izquierda del día 1: *"−30 · EIPD a la Comisión (LPDPPSO Qro art. 70)"*: `k(0.6, 0.9)`. Hueco opcional de Perea (P4, §10) en mono 22 px bajo la barra, sin frase hablada extra.
- **f2.** Tarjeta del rastreador ciudadano (componente de #26) en (120, 440), 960×340: título *"¿Quién consultó mis datos?"* y tres renglones *"28 nov 14:02 · SEJUVE · Programa Juventudes · edad (sí/no)"* (en `vivo`, la hora real de d2): `k(0, 0.6, ease.out)`, escalonados 0.08. Subtítulo *"Acceso y rectificación, ante una sola fuente."*: `k(0.5, 0.9)`. En pantalla se escribe Acceso y Rectificación, nunca "garantiza los derechos ARCO" (§5 del blueprint).
- **f3.** Transición interna `seal`: círculo marino que crece desde el glifo de la esquina (1778, 1006) hasta cubrir todo: `k(0, 0.4, ease.inOut)`. Lockup blanco a 160 px de alto en (120, 300): `k(0.3, 0.6)`. Titular blanco "Verificar sin copiar." a 104 px: `k(0.4, 0.8)`. **Resumen en vivo** en mono 26 px en y = 820: *"En estos 2:54 · documentos copiados: 0 · respuestas firmadas: 2 · consultas bloqueadas: 1 · alteraciones detectadas: 1"*, calculado con los eventos reales de la sesión y el tiempo real del reloj: `k(0.6, 0.9)`. HUD: `COPIAS` desaparece y queda solo `NUEVAS CON ARCO · 0`. *"Overfitters · LEIA"* en (120, 1000). El modo automático se detiene aquí.

### Suma

| Escena | Beats | Segundos |
|---|---|---|
| apertura | a1–a3 (a0 no cuenta) | 18.7 |
| carpetas | c0–c4 | 30.6 |
| acueducto | q0–q3 | 27.6 |
| demo | d0–d7 | 39.8 |
| acuse | e0–e4 | 32.6 |
| cierre | f0–f3 | 25.2 |
| **Total** | **29 beats** | **174.5 s** |

Quedan **5.5 s de holgura**, que cubren el peor caso de las tres compuertas en vivo (3 × 1.5 s = 4.5 s). Sin e4: 168.5 s. Si se va tarde, el orden de recorte es: e4 completo, luego la segunda mitad de la nota de e2 ("Compartir deja de ser un riesgo…", −3 s), luego c3 (−7.4 s; su idea queda implícita en c4).

---

## 6. Elemento vivo

Tres, y los tres son verificables en la sala:

1. **La hora real en la demo.** Cada renglón de la bitácora, el acuse de e0 y el rastreador de f2 muestran la hora de *ahora*, no la de un guion. Un auditor lo nota y lo puede comprobar con su reloj. En `guion` se muestra la hora de la corrida grabada, con la etiqueta REPRODUCCIÓN.
2. **El resumen del cierre** (f3) se calcula con los eventos que de verdad llegaron durante la sesión y con el tiempo transcurrido del reloj del pitch: *"En estos 2:54…"*.
3. **El contador de copias de la esquina** (opcional, depende de Perea, P2). Si Perea entrega un flujo defendible (cuántos documentos personales reciben al año los trámites del estado, o las solicitudes anuales de un programa de SEJUVE × 3 documentos), desde a3 el HUD agrega una línea que corre con el tiempo real: *"+N desde que empezó este pitch"* (tasa × segundos transcurridos, con su fuente en la línea de fuente). Es compatible con "Nadie lo sabe": nadie sabe el total, pero sí cuántas entran. En q3 esa línea se congela y la de abajo dice `NUEVAS CON ARCO · 0`. Sin la cifra de Perea, el HUD se queda en "¿?" y no se inventa nada.

---

## 7. Cómo funciona

### A quién sirve

- **La persona que presenta**, sola, con un clicker: tiene que poder hacer todo el pitch sin tocar la laptop y saber en todo momento si va a tiempo y si la demo está en vivo.
- **El jurado:** Finanzas necesita una frase por pantalla y nada que leer en letra chica. TI necesita poder comprobar lo que ve: fuentes, hora real, códigos de rechazo reales, la etiqueta EN VIVO o REPRODUCCIÓN.
- **El equipo en ensayos:** saltar a cualquier beat (`#demo-4`), ensayar el mismo beat diez veces, medir cuánto dura cada nota.

### Flujo completo

1. **T−10 min.** Se abre `/pitch` en el proyector (pantalla extendida) y `P` abre `/pitch/presentador` en la laptop. La precarga muestra la barra *"Abriendo presentación…"* mientras monta cada escena una vez fuera de pantalla y hace el **chequeo previo**: `GET /api/health` (hub + cuatro nodos + directorio) y una suscripción de prueba a `/events`. El resultado solo se ve en la vista de presentador: chips verdes o rojos y el modo elegido (`vivo` si todo está verde, si no `guion`).
2. **T−2 min.** `POST /api/demo/reset` (botón en la vista de presentador, nunca en el lienzo) deja bitácoras y contadores en estado conocido.
3. **0:00.** El primer clic sale de a0; arranca el reloj (se guarda `startedAt` y se manda por `BroadcastChannel`).
4. **Pitch.** Cada clic avanza un beat. La vista de presentador muestra la nota, el siguiente beat y el desfase contra el plan.
5. **2:54.** f3. El modo automático, si estaba prendido, se detiene. El lienzo se queda en el sello marino para el Q&A.
6. **Q&A.** `O` abre la vista general para saltar a la escena que pregunten (p. ej. d7 para la bitácora). Para demos de Q&A (replay, nodo revocado, enumeración) se cambia al panel, ya sin la presión del reloj.

### Controles

| Tecla | Acción |
|---|---|
| → · espacio · Enter · PageDown · clic | siguiente beat |
| ← · PageUp · Backspace | beat anterior (todo se revierte solo) |
| Home / End | inicio / fin |
| `B` · `.` | pantalla negra (muchos clickers mandan `B` o `.` con su botón de pantalla negra) |
| F5 · Esc | **se ignoran** en el lienzo (algunos clickers los mandan con el botón de "play" y sacarían de pantalla completa) |
| `F` | pantalla completa |
| `A` | modo automático desde el beat actual. Con auto prendido, → salta el `hold` y sigue en auto; ← regresa y apaga auto |
| `S` | saltar el siguiente beat recortable |
| `G` | cambiar entre `vivo` y `guion` (solo ensayo; se refleja en la etiqueta) |
| `P` | abrir la vista de presentador · `N` notas abajo del lienzo (si hay una sola pantalla) · `O` vista general · `?` ayuda |

Posición en el hash con `history.replaceState` (`#carpetas-2`), y `hashchange` para saltar. El cursor se oculta tras 2.2 s sin movimiento.

### Estados

| Estado | Lienzo | Vista de presentador |
|---|---|---|
| **Cargando** | barra *"Abriendo presentación…"* (parodia, encaja con la apertura) | progreso de la precarga y del chequeo previo |
| **Vacío / listo** | a0, la slide aburrida quieta | *"Listo · modo vivo"* o *"Listo · modo guion (hub sin respuesta)"*, reloj en 3:00 |
| **Permitido** | d2–d3: paquetes verdes, tarjeta firmada | eventos recibidos con su `tx_id` |
| **Bloqueado** | d5: paquete rojo, `POLICY_NO_PURPOSE` | evento `deny` recibido |
| **Error en un beat** | ese beat se dibuja con el guion; etiqueta `REPRODUCCIÓN` | toast (sonner): *"d2 sin respuesta en 1.5 s · se usó el guion"*; la nota cambia a la versión de guion |
| **Sin conexión con el hub** | todo en `guion` desde el principio; d0 dice la frase de "corrida de esta mañana" | chip rojo *hub* y la frase alternativa resaltada |
| **Movimiento reducido** | cada beat se dibuja directo en p = 1; todo se lee completo | igual |

### Vista de presentador (`/pitch/presentador`)

Se diseña para la laptop, que está a 1.5 m y se lee de reojo:
- **Arriba:** cuenta atrás en Geist Mono de 120 px (3:00 → 0:00). Junto, el **desfase contra el plan** (la columna "acum." de §5): *"+4 s"* en ámbar cuando pasa de +3 s, *"−2 s"* en neutro. Escena x/6 · beat x/29. Chip `VIVO` / `GUION` / `AUTO`. Chips de salud: hub, SEJUVE, RC, CEA, Finanzas, SSE. **Última tecla recibida y hace cuánto** (*"PageDown · hace 2 s"*): si el clicker deja de responder, se ve antes de que se note en el escenario.
- **Centro:** la nota del beat actual en Geist 44 px (lo que se dice, palabra por palabra), el texto en pantalla en pequeño encima. A la derecha, la vista previa del siguiente beat: la escena real montada en p = 1 y escalada a 0.25, con las primeras palabras de su nota.
- **Abajo:** franja con los 29 beats como segmentos proporcionales a su `T`, el cabezal del tiempo real y el del plan; los recortables con trama diagonal; los beats con compuerta marcados con un punto.
- **Sincronía:** `BroadcastChannel("arco-pitch")` con `{ sceneId, beat, startedAt, mode, auto, health, lastKey }`. Sin red. La vista también puede mandar "siguiente" o "anterior" (botones grandes), por si alguien del equipo lleva la laptop.
- Botones de ensayo (no visibles en el lienzo): *Reiniciar demo*, *Reiniciar reloj*, *Forzar guion*.

---

## 8. Plan de fallas

| Falla | Qué se ve | Qué se hace |
|---|---|---|
| **No hay wifi** | nada cambia | Todo es local: sitio estático, fuentes del paquete `geist`, hub en 127.0.0.1. `vivo` no usa internet. |
| **El hub o un nodo no arranca** | chip rojo en el chequeo previo | Arranca en `guion`; d0 usa su segunda frase. Nadie dice "en vivo". |
| **El hub se cae a la mitad** | beat con compuerta pasa a REPRODUCCIÓN | La compuerta espera 1.5 s y sigue con el guion; la vista de presentador avisa y la nota cambia. Se sigue hablando. |
| **Se cae el clicker** | "última tecla" deja de actualizarse | 1) clicker de repuesto con pilas nuevas en la bolsa; 2) presionar `A` en la laptop (o en el repuesto) y seguir la pantalla: el modo automático usa los `hold` calibrados a la voz; 3) teclado de la laptop. |
| **Se cierra o se cuelga el navegador** | — | Reabrir: el hash devuelve al beat (`#demo-4`) y el reloj se recupera de `startedAt` (en `sessionStorage`, con try/catch, y del canal). |
| **Muere la laptop** | — | Laptop de repuesto con el mismo build (`scripts/get_web.py --from USB`) y el **video de respaldo** listo en pantalla completa. |
| **El proyector lava los negros** | la demo en negro se ve gris y sin contraste | `?sala=clara`: la escena demo usa su variante clara (los componentes del panel ya tienen los dos temas). Probarlo en el proyector real. |
| **Resolución rara o 4:3** | — | El lienzo de 1920×1080 se escala con bandas; los tamaños mínimos de §3 están revisados para 1366×768. No depende de ningún zoom del navegador. |
| **Sin pantalla extendida (solo espejo)** | las notas se verían en el proyector | No se usa `N`. Se presenta de memoria; la vista de presentador se abre en el celular o en una segunda laptop del equipo (mismo `BroadcastChannel` no cruza dispositivos, así que ahí solo sirve como reloj y guion fijo). Por eso los ensayos son obligatorios. |

**Video de respaldo.** `?headless&demo=guion` expone `window.__deck.seek(escena, beat, t)` y `window.__ready`; un script con playwright-core captura cuadro a cuadro a 1080p60 y lo une con ffmpeg (el método de `doc/pitch-research.md` §2). Dura 174.5 s, con los mismos tiempos que el modo automático, para que quien presenta pueda hablar encima. Se graban dos: tema normal y `sala=clara`. El mismo modo saca una imagen por beat, que sirve para las miniaturas de la vista general y para un PDF de 29 páginas como último respaldo (abre en cualquier computadora).

---

## 9. Cómo se construye con el stack real

### Estructura

```
web/src/app/pitch/page.tsx                 lienzo (client component)
web/src/app/pitch/presentador/page.tsx     vista de presentador
web/src/pitch/engine/                      deck.ts (estado y bucle), keys.ts, hash.ts, channel.ts,
                                           plan.ts (T y acumulados), gate.ts (compuertas), headless.ts
web/src/pitch/stage/Stage.tsx              div de 1920×1080 con transform: scale(), letterbox
web/src/pitch/stage/Hud.tsx                contador, capítulo, glifo
web/src/pitch/transitions/                 cut, fold, rise, through-arch, wipe-up, seal
web/src/pitch/scenes/                      apertura, carpetas, acueducto, demo, acuse, cierre (+ notes)
web/src/pitch/data/                        guion.ts (HubEvent[] grabados), live.ts (fetch + EventSource)
```

### El motor

- **Contrato de escena:** `{ id, title, chapter, enterWith, beats: [{ dur, delay, hold, gate?, cut? }], notes: { vivo, guion }[], Scene }`. `Scene` es un componente que recibe `p: MotionValue<number>[]` y `source` (vivo o guion).
- **Sin re-render por cuadro:** cada `p[i]` es un `MotionValue` que el bucle de `requestAnimationFrame` del motor actualiza; las escenas lo consumen con `useTransform`. El helper `useRamp(p, t0, t1, ease)` devuelve un `MotionValue` 0..1 usando `cubicBezier(...ease.out)` de motion con los tokens de `motion.ts`. React solo se re-renderiza al cambiar de beat.
- **Compuertas:** `gate: { at: 0.6, wait: "allow:registro_civil,allow:cea", timeout: 1.5 }`. El motor congela `p` en `at` hasta que `live.ts` resuelva la espera o se acabe el tiempo; en ese caso marca el beat como `guion`.
- **Reversa:** al ir atrás, las llamadas en vivo **no** se repiten ni se deshacen; el beat se redibuja con los eventos ya recibidos. Volver a ejecutar un beat en vivo requiere *Reiniciar demo*.

### Primitivas de `motion.ts` y `components/motion`

- Se usan tal cual: `ease`, `dur.scene` (todas las transiciones), `spring.soft` / `spring.snappy`, `ACTION_GAP`.
- `<KineticText progress>` para todos los titulares y `<CountUp value>` para el HUD y las cifras. **Cambio pequeño que pido:** que ambos acepten también un `MotionValue` (hoy reciben un número y fuerzan re-render). Es compatible con la página de inicio.
- **Primitivas nuevas** en `components/motion/`, reutilizables en inicio y panel: `<DrawPath progress>` (`pathLength`), `<TravelAlong path progress>` (`offset-path` + `offset-distance`), `<Stamp progress>` (sello con spring), `<Pointer to progress from="left|right">` (el puntero ámbar desde el borde). Las compuertas no son una primitiva: viven en el motor.

### shadcn

- **Vista de presentador:** `card`, `badge` (chips de salud y modo), `button`, `progress` (precarga), `separator`, `tooltip`, `dialog` (ayuda `?`), `sonner` (avisos de compuerta). Agregar `kbd` (`npx shadcn@4.23.1 add kbd`) para la ayuda.
- **Lienzo:** casi nada de shadcn: solo `badge` para los chips ISO de e0, con una variante de escenario a 26 px. Todo lo demás es SVG y DOM a medida.

### Qué se comparte con las otras superficies

- **Con el panel** (pido este contrato al diseño de `/panel`): `NetworkMap`, `SignedResultCard`, `AuditChain`, `AcuseSheet` (la vista del paquete de evidencia) y `TrackerRow` (de #26) deben recibir **datos por props** (`events: HubEvent[]`, `highlight`, `progress?`) y no hacer `fetch` por su cuenta, con una variante `size="stage"` (trazos de 4 px, texto ≥ 26 px, menos detalle). Así el deck y el panel muestran el mismo componente con fuentes de datos distintas.
- **Con la página de inicio:** la metáfora del glifo que se abre en acueducto y el titular cinético; conviene que inicio use la misma `<DrawPath>` sobre el SVG del glifo.
- **Marca:** el glifo y el lockup se usan de `doc/brand/final/` sin redibujar; para animarlo se separan sus trazos (aro, dintel, tres arcos) en un componente que conserva las coordenadas del SVG original de 240×240.
- **Excepción tipográfica:** la slide de la apertura usa `Arial, Helvetica, sans-serif`, que es fuente del sistema (no hay que descargar nada). Es la única parte del sitio fuera de Geist, y es a propósito.

### Datos y endpoints

| Qué | De dónde | Estado |
|---|---|---|
| Eventos de la demo | `GET /events` (SSE del hub, `HubEvent`) | existe |
| Consulta permitida | `POST /api/officer/verify` (proxy a `/api/verify` de SEJUVE) con un ciudadano sintético fijo de `data/seed` | existe; la respuesta debe incluir `jti`, `req_hash` y `alg` de cada aserción para la tarjeta firmada (verificar) |
| Consulta sin fundamento | `POST /api/officer/demo/unauthorized` | existe |
| Bitácora | `GET /api/officer/audit` | existe; para la vista de dos cadenas hace falta también la de Finanzas (hoy el proxy solo llega a SEJUVE) |
| **Alterar la bitácora** | `POST /api/officer/demo/tamper` (borra la última entrada `deny`) | **falta** (el script `attacks/tamper_log.py` tampoco está en el repo) |
| **Verificar cadena + reconciliar** | `POST /api/officer/audit/verify` → `{ ok, break_at_seq, unmatched_tx[] }` | **falta** (lo da `verify.py` de Perea) |
| **Salud** | `GET /api/health` → estado del hub, cada nodo y el directorio | **falta** |
| **Reiniciar demo** | `POST /api/demo/reset` → bases y bitácoras a un estado conocido | **falta**, y sin él cada ensayo deja la cadena rota |
| Control desde el celular | `GET/POST /api/live` | falta; **no lo recomiendo** para esta ronda (ver decisiones) |

Ningún endpoint del pitch devuelve ni muestra CURP ni valores: la tarjeta firmada muestra el predicado y el booleano, que es lo que la aserción ya contiene.

---

## 10. Decisiones, pendientes y lo que no se resolvió

### Decisiones que necesita tomar Felipe

1. **Arco A** ("La copia que nadie cuenta") con el acuse de B como capítulo 5, o uno de los otros.
2. **`vivo` por defecto con compuertas y la regla de honestidad** (EN VIVO solo si el evento llegó; si no, REPRODUCCIÓN y otra frase), o `guion` siempre y decir que es una corrida grabada.
3. **Demo dentro del deck, no ceder la pantalla al panel.** Esto cambia la regla del blueprint de que una segunda persona hace los clics: ahora el clicker de quien presenta dispara la demo.
4. **Tono de la apertura:** se cuenta lo del formulario del hackatón sin señalar al organizador (puede estar en el jurado). ¿De acuerdo?
5. **"INE" en el escenario:** C34 prohíbe nombrar dependencias federales; aquí "INE" es el documento, no una dependencia que participe. Mi propuesta es mantenerlo en el gancho y nunca ponerlo como nodo. Confirmar.
6. **Ámbar como "esto, ahora"** (puntero, selección y HUD; nunca dos cosas a la vez).
7. **Mundo de la demo en negro o claro.** Depende del proyector: hay que probarlo en la sala o llevar las dos con `?sala=clara`.
8. **Quién construye los cuatro endpoints que faltan** (tamper, verify, health, reset). Propongo que tamper y verify sean de Perea (son `verify.py` y el ataque de bitácora) y health y reset de Pasaye (`run_all`).
9. **Control desde el celular: no.** Con un clicker de repuesto y el modo automático alcanza, y evita depender del wifi para el control. Confirmar.
10. **Contrato de componentes con el panel** (props con `events` y `size="stage"`, sin `fetch` interno). Hay que acordarlo con quien diseña `/panel` antes de construir.
11. **Rust en el pitch:** si pasa la compuerta de C35, ¿se agrega al renglón de e4 (sin frase extra) o también se dice?

### Lo que necesito de Diego Perea

- **P1 (c1, obligatoria):** la cifra de apertura del problema, con institución y fecha. Tipo de dato que pide la escena: **escala de las copias o del riesgo**, por ejemplo cuántos trámites estatales de Querétaro piden INE, CURP o comprobante (catálogo estatal de trámites), o un incidente de fuga de datos personales en gobierno en México con número de registros expuestos. Debe caber en una frase de ≤ 14 palabras y un número que se lea en 200 px.
- **P2 (HUD vivo, opcional):** una tasa defendible de documentos que entran por año (p. ej. solicitudes anuales de un programa de SEJUVE × 3 documentos), con su fuente. Sin ella, el HUD se queda en "¿?".
- **P3 (c3):** fuente para "equipos de TI de tres personas" (o la frase sustituta que sí tenga fuente, o confirmación de los mentores de STI).
- **P4 (f1, opcional, para la mitad de Finanzas):** un dato de costo o tiempo actual, por ejemplo minutos de revisión de documentos por solicitud o costo estimado de notificar a los afectados de una fuga.
- **P5:** revisión de las citas legales que salen en pantalla (arts. 12, 19, 23–24, 31–35, 64 fr. II y 70 de la LPDPPSO Qro) y de los nombres de los controles A.5.15, A.8.15 y A.8.24.
- **P6:** en los ensayos, medir cuánto tarda de verdad cada nota y ajustar los `hold` de §5. También confirmar **quién presenta**.

### Lo que no pude resolver

- **El proyector y la sala:** resolución, si hay pantalla extendida o espejo, y cómo se ven los negros. Cambia la decisión 7 y el plan de notas.
- **La latencia real de la demo en la laptop de presentación** (Windows): las compuertas de 1.5 s son una suposición; hay que medir `verify` de punta a punta con mTLS y, si existe, el KEM híbrido.
- **Si el organizador del formulario está en el jurado.**
- **Qué devuelve hoy `/api/verify` exactamente** para la tarjeta firmada (en el código, `query_custodian` devuelve el cuerpo de la aserción, pero no confirmé que incluya el `alg` y los hashes en el formato que la tarjeta necesita).
- **El rendimiento del mosaico de 240 tarjetas y de `KineticText`** en la GPU de esa laptop: si se traba, el mosaico baja a 120 y se usa un solo `<svg>` con `<use>`.
- **El nombre del órgano garante** (Infoqro después de 2025): por eso en f1 dice "la Comisión", como en la ley, sin nombrar a un sucesor.
