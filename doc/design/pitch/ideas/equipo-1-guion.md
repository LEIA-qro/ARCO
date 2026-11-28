# Equipo 1: fiel al guion, frase por frase

Ronda de ideación del pitch animado (`/pitch/`), 27-nov-2026. La partición sale del guion v4 de Perea (`origin/main:doc/pitch.md`) tal como está: cada oración hablada tiene su beat y cada acotación "Visual `/pitch`" tiene su escena. Para escribirlo leí el guion, `pitch-analytics.md`, `pitch-analytics-verificacion.md`, `DISENO.md`, `web/STACK.md` y el código real en `origin/main` (`web/src/components/panel/**`, `acceso/mapa/**`, `node/`, `verify.py`, `evidence/export.py`, `config/`) y en las ramas de landing `l1`, `l3` y `l5`. Trabajamos cinco: líder, ritmo, UI port, datos y abogado del diablo.

Convenciones:
- Los beats son `{delay / dur / hold}` en segundos. **∞** quiere decir que la pantalla espera el clic de Perea.
- El cursor fantasma es **azul acento `#5B95C5` con contorno blanco de 3 px**. El brief prohíbe el ámbar; DISENO todavía lo usa.
- El rojo solo aparece en S09 y S10.

---

## 1. Tesis

1. Ninguna palabra del guion cambia, salvo donde sea falsa (§8). La pantalla se le acomoda a la voz, no al revés.
2. Hay una escena por idea hablada, y cada técnica de Perea tiene un beat propio: la pausa Rosling de 2 s, la regla de tres, el silencio táctico de 1.5 s en el tamper y el call-back al contador.
3. La demo no se dibuja desde cero. Ya existe actuada por guion en `panel/demo/demo-stage.tsx`, con 6 pasos que repiten casi palabra por palabra el bloque 1:10–2:35. Solo se cambia su motor, de `wait()` a beats, y se reescala a 1920×1080.
4. Hay dos hilos que nunca se apagan: el contador de intentos, que sube con el reloj real, y un **0 copias** que no se mueve. El cierre los pone lado a lado.
5. Por qué gana con este jurado: Finanzas ve una idea por pantalla, y TI ve el producto real con los códigos reales (`POLICY_NO_PURPOSE`, ruptura en `seq N`). Además Perea ensaya mañana con su propio texto.

**Aviso de tiempo (lo encontró el equipo de ritmo).** El guion no tiene ~395 palabras, tiene **475** (481 si se cuentan las cifras dichas en voz). Más 6.5 s de pausas, solo cabe en 3:00 hablando a **2.74 palabras por segundo de promedio**, sin margen. La partición de abajo suma 179.4 s a ese ritmo. En §5 está el recorte de 29 palabras que da 6–8 s de colchón.

---

## 2. Tabla maestra

Las ventanas vienen del cronometraje oración por oración, no de las etiquetas del guion. Las etiquetas del guion le dan 60 s a la demo, que solo usa unos 39, y le dan poco tiempo a la solución y al cierre, que no les alcanza.

| id | ventana | tipo | qué se ve | voz (cita corta) | avance | beats |
|---|---|---|---|---|---|---|
| S01 | 0:00–0:09 | SLIDE | Negro y un contador gigante que corre desde 0 | *[2 s de silencio]* "…más de 50 mil intentos de ciberataque." | clic de arranque; queda en espera | 2 |
| S02 | 0:09–0:27 | SLIDE | Un PDF con 3 pestañas que se clona hasta quedar un "?" | "…en un PDF. Una pregunta: ¿cuántas copias…? Nadie lo sabe." | auto y espera al final | 4 |
| S03 | 0:27–0:33 | SLIDE | **12.6** y "1.er lugar nacional" | "Querétaro es primer lugar nacional con ~13 trámites…" | auto y espera | 2 |
| S04 | 0:33–0:43 | SLIDE | Un sobre deja el mismo PDF en 4 carpetas sin nombre | "…se quedan en carpetas de cuatro dependencias…" | auto y espera | 2 |
| S05 | 0:43–0:52 | SLIDE | 3 palabras que se funden en "copiar para verificar" y se abre la columna "0 copias" | "No son tres problemas: es un solo fallo…" | auto y espera | 3 |
| S06 | 0:52–1:01 | HÍBRIDA | Lockup; tarjeta → terminal → "aprobado", que se vuelve el **Sí** firmado real | "Funciona como una terminal bancaria…" | auto y espera | 3 |
| S07 | 1:01–1:18 | UI PORT | Figura de landing-1: la pregunta viaja y el expediente se queda | "…consulta a la dependencia dueña del dato… El dato nunca sale de su dueño." | auto y espera | 3 |
| S08 | 1:18–1:32 | UI PORT | Mapa de 4 sedes + formulario real de verificar + barra "Documentos copiados: 0" | "La funcionaria de SEJUVE captura el folio… *[clic]* …*[verde]*" | 2 clics | 4 |
| S09 | 1:32–1:46 | UI PORT | El paquete llega a Finanzas y se levanta la cerca roja | "*[clic → rojo]* Bloqueado: SEJUVE no tiene fundamento…" | clic | 2 |
| S10 | 1:46–1:57 | UI PORT | La cadena de la bitácora se parte y la conciliación con Finanzas no cuadra | "¿Y si alguien intenta borrar…? *[clic]* La cadena se rompe…" | clic + 1.5 s de silencio | 2 |
| S11 | 1:57–2:12 | UI PORT → SLIDE | "Nadie cede su padrón" → arts. → clic en `evidencia.zip` | "…exportable con un clic…" | auto y clic | 3 |
| S12 | 2:12–2:22 | SLIDE | "0 licencias · 0 nube" y **USD 2.76 M** | "…cero licencias, cero nube… ~3 millones de dólares." | auto y espera | 2 |
| S13 | 2:22–2:43 | SLIDE | Conector sobre la base, 90 días con 3 sedes, 1 de 5 siluetas | "Corre como software libre… ~1 de cada 5 queretanos…" | auto y espera | 3 |
| S14 | 2:43–3:00 | SLIDE | Contador que sigue subiendo frente a un **0 copias** fijo → lockup | "En los tres minutos… no van a encontrar nada. ARCO: verificar sin copiar." | auto y fin | 3 |

**Total: 14 escenas, 36 beats, 179.4 s.** 17 beats esperan clic. Toda escena termina en ∞, así Perea decide cuándo cambia de idea. Dentro de cada escena los beats van en auto, cronometrados a su voz.

---

## 3. Fichas por escena

### S01 · Contador · 0:00–0:09 · SLIDE DE DATOS
- **Beats.**
  - b0: negro con el 0 quieto `{0/0/∞}`. Es el pre-roll y no cuenta en el reloj.
  - b1: con el primer clic arranca el reloj del pitch (`performance.now()`), y el contador corre `{0/0.6/∞}`. Perea calla 2 s mirando el número y luego dice la oración 1.
- **Cifra.** 324,000 M de intentos en México en 2024 ÷ 31,536,000 s = **10,274 por segundo**. Fuente: Fortinet FortiGuard Labs (verificado). En pantalla:
  - el número, en Geist 280 px tabular;
  - debajo, "intentos de ciberataque en México";
  - en mono 22 px, "al ritmo promedio de 2024 · Fortinet FortiGuard Labs".
- **Cómo cuadra con la voz.** "Parado" cae hacia t ≈ 5 s, cuando el contador cruza 51,370. "Más de 50 mil" cae hacia t ≈ 6.5 s, con el contador en unos 65 mil. Cuadra sin forzar nada.
- **Qué NO se muestra:** "en vivo", "tiempo real", "ataques", ni el total anual.
- **Ideas.**
  - A) El contador solo.
  - B) El contador más un reloj "00:05" que destella al pasar 51,370.
  - C) `flickering-grid` de fondo, donde cada parpadeo es un intento.
  - **Elijo A:** la voz hace el trabajo y no depende de caer en sincronía. B queda si en el ensayo Perea cae siempre en el mismo segundo. C es decoración.
- **Transición.** Corte a negro. El contador se esconde, pero su reloj sigue.

### S02 · El PDF de inscripción · 0:09–0:27 · SLIDE (sin cifra estadística)
- **Beats.**
  - b1 `{1.1/0.8/6.5}` auto: entra un PDF con 3 pestañas: *identificación oficial · CURP · comprobante de domicilio*. Son las palabras exactas de la voz, nunca "INE". Voz: oración 2.
  - b2 `{0/1.2/4}` auto: el PDF se clona en 4 carpetas. Voz: "¿cuántas copias…?"
  - b3 `{0/0.4/1.0}` auto: las copias siguen saliendo, se pierden, y queda un **?** de 400 px. Voz: "Nadie lo sabe."
  - b4 `{0/0.8/∞}`: una copia sale del cuadro, en gris. Sin rojo: una fuga no es un bloqueo. Voz: "una fuga esperando ocurrir".
- **Qué NO se muestra:**
  - nombres de dependencias en las carpetas, porque afirmaría que tienen los PDF del hackatón;
  - número de copias;
  - candados o hackers.
- **Ideas.**
  - A) Clonación literal 1 → 4 → muchas → ?.
  - B) Un número de copias que revuelve dígitos con `hyper-text` y nunca resuelve.
  - C) Mapa del estado con puntos de copias. Descartada: inventa geografía.
  - **Elijo A rematada con B:** la clonación es la acotación del guion, y el dígito que no resuelve es "nadie lo sabe" sin decir nada falso.
- **Transición.** Las copias se alinean en una fila de hojas, que sirve de base para el 12.6.

### S03 · 12.6 · 0:27–0:33 · SLIDE DE DATOS
- **Beats.**
  - b1 `{1.1/1.6/∞}`: `count-up` de 0 a 12.6 con un decimal fijo y "trámites por persona al año".
  - "1.er lugar nacional" entra con `reveal` en p = 0.7, cuando la voz dice "primer lugar".
- **Cifra.** **12.6**, Querétaro 1.er lugar nacional. Fuente: INEGI ENCIG 2025, mayo 2026 (verificado). Nota al pie en mono: "población de 18+ en ciudades de 100 mil+ hab."
- **Qué NO se muestra:**
  - 9.5 nacional, +32.6% y Sonora 12.4: la verificación no los encontró;
  - la causa "actividad económica", que no tiene fuente;
  - `$17,707.4M`, que hoy está en el `sublabel` de `qro-tramites` en `PITCH_STATS` y **hay que quitarlo de ahí**.
- **Ideas.**
  - A) Número gigante más el lugar.
  - B) Ranking de barras. Depende de cifras dudosas.
  - C) Pictograma de 12.6 hojas.
  - **Elijo A:** es la única que no necesita cifras sin confirmar.
- **Transición.** El 12.6 se encoge y sube a ser la cabecera de la columna "Hoy" de S04.

### S04 · Cuatro carpetas · 0:33–0:43 · SLIDE
- **Beats.**
  - b1 `{1.1/1.0/3.5}` auto: un sobre deja el **mismo** PDF en 4 carpetas sin nombre, sobre la línea de suelo. Voz: "…viajan por correo y se quedan en carpetas de cuatro dependencias".
  - b2 `{0/0.6/∞}`: la pantalla no agrega nada con "equipos de TI de tres personas", porque la frase no tiene fuente (§8, choque C4).
- **Ideas.**
  - A) Sobre y carpetas, la acotación literal.
  - B) "4 copias" como número de 200 px.
  - C) Las dos columnas Hoy y ARCO desde el arranque, como dice el guion. Descartada: muestra ARCO 25 s antes de que la voz lo nombre.
  - **Elijo A:** se lee de lejos, y la columna ARCO se guarda para S05.
- **Transición.** Las 4 carpetas se juntan a la izquierda y se vuelven la columna "Hoy".

### S05 · Regla de tres · 0:43–0:52 · SLIDE
- **Beats.**
  - b1 `{1.1/2.4/0}` auto: `kinetic-text`, una frase cada 1.2 s, apiladas bajo "Hoy": **copias vulnerables · trámites lentos · miedo legal**.
  - b2 `{0.2/1.0/0}` auto: con "No son tres problemas", las tres se deslizan y se funden en una línea: **copiar para verificar**.
  - b3 `{0/0.8/∞}`: a la derecha se abre una columna con solo el glifo y **0 copias** a 160 px. La palabra ARCO todavía no sale.
- **Ideas.**
  - A) Dos columnas fijas.
  - B) Tres tarjetas que se funden en una (3 → 1).
  - C) Un PDF al centro que de un lado se copia y del otro solo deja salir un "sí". Descartada: le roba la escena a la analogía.
  - **Elijo B que aterriza en A:** la frase del bloque es "no son tres, es uno", y B la dibuja.
- **Transición.** La columna "0 copias" se expande hasta llenar la pantalla. El 0 se queda en la esquina inferior derecha, a 44 px, como hilo (§4).

### S06 · ARCO y la terminal · 0:52–1:01 · HÍBRIDA
- **Beats.**
  - b1 `{1.1/0.8/1.5}` auto: lockup ARCO desde `doc/brand/final/arco-lockup.svg`, sin redibujar. Voz: "Les presentamos ARCO…"
  - b2 `{0/2.0/0}` auto: una tarjeta abstracta (sin marca) entra a una terminal, y la terminal muestra un check con **"aprobado"** en marino. Es el lado del banco de la analogía, así que no usa el verde de la firma. Voz: "Funciona como una terminal bancaria…"
  - b3 `{0/0.8/∞}`: la pantalla de la terminal se convierte en el comprobante real de landing-3, con un **Sí** gigante en verde `ok` y su sello. Ese es el momento en que la analogía cae en el producto.
- **Componente real:** `arco-wt/l3/web/src/components/inicio/comprobante.tsx:66-67` (el "Sí" en `text-7xl text-ok`). Se trae por cherry-pick del archivo, no de la rama, porque las ramas landing borran 87 archivos de `main`.
- **Ideas.**
  - A) La animación tarjeta → terminal → check que pide el guion, y nada más.
  - B) La pantalla de la terminal se vuelve el comprobante "Sí" real.
  - C) Pantalla partida banco | ARCO, con dos flujos en paralelo.
  - **Elijo B:** respeta la acotación y la usa de puente al producto. C pone dos ideas en una pantalla.
- **Choque.** La acotación dice "cero datos guardados", y es falso: SEJUVE guarda las aserciones (`node/expedientes.py:28`). En pantalla no se escribe nada de eso (§8, C2).
- **Transición.** El comprobante "Sí" se encoge y se vuelve la pastilla de respuesta de la figura de S07.

### S07 · Viaja la pregunta, el expediente se queda · 1:01–1:18 · UI PORT
- **Componente real:** `FiguraConsulta`, en `arco-wt/l1/web/src/components/inicio/figura/index.tsx`. Su guion de tiempo es `figura/tiempo.ts` (`escena(t)`, `FIN = 9`; `?fig=<s>` congela un instante).
- **Estado inicial:** t = 0. SEJUVE a la izquierda con una tarjeta de pregunta; Registro Civil y CEA a la derecha, cada uno con su expediente. Finanzas se oculta: su escena es S09.
- **Beats y actuación.**
  - b1 `{1.1/1.2/5}` auto: t va de 0 a 2. Sale la tarjeta "¿18–29 años? · ¿Vive en Qro?". Voz: "…cuando SEJUVE necesita validar… no pide documentos".
  - b2 `{0/1.5/4}` auto: t va de 2 a 5. La pregunta cruza y aparece, en mono de 26 px, la etiqueta de fundamento "art. 64 fr. II · convenio por firmar". **Nunca** se muestra el `legal_basis` crudo de `config/global_config.yaml`, porque trae huecos "__". Voz: "…con un fundamento legal registrado".
  - b3 `{0/1.0/∞}`: t va de 5 a 6.5. Regresa el **Sí** firmado. Con "El dato nunca sale de su dueño", la cámara hace zoom ×1.4 al expediente de Registro Civil, que no se movió.
- **Qué se oculta:** todo el texto de menos de 26 px en el lienzo, los hashes y Finanzas.
- **Dato sintético:** los valores del seed (`data/seed.py:18-19`): CURP `XXAA050312HQTXXXA1`, cuenta CEA `100200300`. Landing-1 usa otros (`XXLO040719HQTPRS02`, `datos.ts:5,21`), **hay que unificarlos**.
- **Qué falta construir:**
  - que `t` llegue como prop y no del `useState` interno (`index.tsx:30`);
  - datos del seed.
  - Costo bajo.
- **Ideas.**
  - A) La figura de landing-1.
  - B) "Copiar vs Verificar" de landing-5, con su deslizador.
  - C) El mapa de `/acceso/` desde ya.
  - **Elijo A:** es literalmente esta frase. B es una comparación que ya se hizo en S05. C le quita la sorpresa a S08.
- **Transición: `through`.** La cámara se aleja, y los tres nodos de la figura se vuelven las sedes del mapa en su misma posición relativa.

### S08 · Demo verde · 1:18–1:32 · UI PORT compuesto
- **Disposición en 1920×1080:**

| Zona | Región | Contenido |
|---|---|---|
| Barra superior | y 0–130 | `KpiStrip` reducido a una cifra: **Documentos copiados · 0**, con el 0 a 96 px |
| Izquierda | x 80–800 | `VerifyForm` / `VerifyResult` en compact a ×1.7 |
| Derecha | x 840–1840 | `Diorama` del mapa |

- **Archivos reales:**
  - `KpiStrip`: `web/src/components/panel/red/kpi-strip.tsx:36-67`;
  - `VerifyForm` / `VerifyResult`: `panel/verificar/verify-view.tsx:168-211, 390-429`;
  - `Diorama`: `acceso/mapa/mapa.tsx:110`;
  - controladores: `panel/demo/demo-stage.tsx:120-162` (`typeInto` / `press` de `use-verify.ts:201-217`).
- **Estado inicial:** el mapa en `tc = 0` (estado completo), solo con las 4 sedes; DIF, AMEQ y USEBEQ ocultas (`sedes.ts:32-34`). El formulario vacío.
- **Beats y actuación.**
  - b1 `{1.1/1.0/∞}`: `tc` corre de 1.4 a 4.4 y la cámara baja del estado a la zona de las sedes. Voz: oración 15.
  - b2 `{0/0.8/∞}`: es el **clic** del guion "*[clic]*". Antes del clic, con "La funcionaria… captura el folio…":
    - zoom ×1.3 a la izquierda;
    - el cursor entra al campo Folio y teclea `SEJ-2026-3f9a1c7e5b2d` a 45 ms por carácter;
    - siguen la CURP (que se ve enmascarada) y la cuenta CEA.
    - Con el clic, el cursor oprime "Verificar" (hundido de 180 ms).
  - b3 `{0/1.5/1.0}` auto: es el "*[verde]*" del guion.
    - `tc` salta a 5.4 y salen los arcos a Registro Civil y, 0.6 s después, a CEA. En el producto van en paralelo (`api.ts:135`); el mapa hoy los manda en secuencia.
    - Las filas pasan a "Confirmado por Registro Civil" y "Confirmado por CEA".
    - "Se envió solo la CURP, cifrada." (`proposito.ts:25-29`) se queda, a 28 px: es lo que respalda "viaja cifrada".
  - b4 `{0/0.5/∞}`: con "Documentos copiados: cero", el 0 de la barra late (`Figure`, `kpi-strip.tsx:24`).
- **Qué se oculta:**
  - cuota, "Generar folio", placeholders, `tx_id` y las horas de firma;
  - del mapa, el lockup y el rótulo "Simulación" (`mapa.tsx:428`). La atribución OSM se queda a 18 px, porque la licencia la exige.
- **Ideas.**
  - A) Formulario + mapa, compuesto.
  - B) Solo el mapa a pantalla completa, con el formulario como un globo junto a SEJUVE.
  - C) `/panel/red/` (Partitura de carriles).
  - **Elijo A:** el guion nombra dos cosas, "captura el folio" y "viaja", y cada mitad de la pantalla es una de ellas. C es una línea de tiempo, no el "grafo con cables" que pide el guion.
- **Choques:**
  - la funcionaria captura folio, CURP y cuenta CEA, no solo el folio (C9);
  - "en nuestras laptops" (C5);
  - la barra hoy dice "Documentos o datos fuente recibidos por SEJUVE" y es una **constante** (`kpi-strip.tsx:45`). Etiqueta propuesta: "Documentos copiados". Es fiel, porque por diseño no hay copias, pero no es un conteo.

### S09 · Finanzas bloqueado · 1:32–1:46 · UI PORT
- **Componente real:** `AttackPane` (`demo-stage.tsx:349-378`) a la izquierda, y en el mapa el tramo de Finanzas: la cerca roja que se levanta (`mapa.tsx:158-172`).
- **Beats y actuación.**
  - b1 `{0.2/1.0/∞}`: el panel entra con un rótulo de rol: "Cliente alterado · SEJUVE". Voz: "Ahora, un funcionario curioso…"
  - b2 `{0/0.6/∞}`: es el **clic → rojo**.
    - `tc` salta a 15.8 y la cámara encuadra SEJUVE–Finanzas (`foco()`, `guion.ts:119`).
    - El paquete **llega** a Finanzas y rebota ahí, no antes. Es la verdad: Finanzas lo recibe y lo rechaza (`node/app.py:124, 163-165`).
    - Se levanta la cerca roja y sale el sello mono de 28 px `POLICY_NO_PURPOSE` (de `node/policy.py:16-17`).
    - El panel dice "Consulta rechazada. Quedó en las bitácoras de SEJUVE y Finanzas." Esto es cierto: `node/client.py:75` y `node/app.py:144`.
- **Qué falta construir:** cambiar "predial" en `demo-stage.tsx:44,356,363` por "¿Tiene adeudos con el estado?" (como ya está en `l1/.../datos.ts:27`). El nombre interno `adeudo_predial` no sale en pantalla.
- **Ideas.**
  - A) La cerca roja del mapa con el panel de ataque.
  - B) Solo el estado "bloqueado por política" de `/panel/verificar/`.
  - C) "Sin fundamento, no hay arco": entre SEJUVE y Finanzas no hay arco dibujado y el paquete viaja por una línea punteada.
  - **Elijo A con el detalle de C:** el paquete va por punteado, sin arco, y se estrella en la cerca. Se lee de lejos y es el primer rojo del pitch.
- **Transición.** El mapa baja al 30 % y se corre a la izquierda. La bitácora crece desde la derecha.

### S10 · Tamper · 1:46–1:57 · UI PORT (solo guion)
- **Componentes reales:** `IntegrityPanel` y `ChainRibbon` (`panel/integridad/integrity.tsx:64-126, 128-219`) dentro de `StageIntegrity` (`demo-stage.tsx:380-391`). Rol: "DPO · SEJUVE".
- **Beats y actuación.**
  - b1 `{0/0.6/∞}`: es el **clic** del guion. `tamperDelete("sejuve", txAtaque)` (`ledger.ts:172`) borra la entrada del rechazo, y sale "Se borró la entrada seq N directo en la base". El mapa no cambia, y eso es honesto: un borrado no emite evento.
  - b2 `{0/1.2/1.5 → ∞}`:
    - el cursor oprime "Verificar cadena" y corre un barrido de unos 1.5 s (`integrity.tsx:37-41`);
    - sale **"Cadena rota · seq N"** a 64 px, con el eslabón partido;
    - debajo, "Finanzas: ya no la tiene", de la conciliación (l.188-195).
    - Zoom ×1.5 a la región (80,420)–(800,900).
    - **El `hold` de 1.5 s es la pausa táctica.** La vista de presentador muestra "callar 1.5 s" con una barra que se vacía.
- **Qué falta construir (choque técnico).** Con la demo actual, la entrada borrada es la **cabeza** de la cadena. Entonces no se rompe la cadena: lo detecta el testigo externo (`ledger.ts:228-232`), y el ribbon muestra un hueco, no un eslabón partido. Corrección, de costo bajo: inyectar una consulta normal de fondo durante el hold de S09. Así existe la N+1 y la detección pasa a ser `by: "cadena"`.
- **Por qué solo guion.** En modo hub, `tamperDelete` no hace nada y `reconcile()` devuelve `[]` (`ledger.ts:138, 249`). El backend no tiene endpoint para alterar la bitácora.
- **Qué se oculta:** la columna `tx_id` y el texto mono de 13 px. De la cinta quedan 11 eslabones a ×2.
- **Ideas.**
  - A) La cinta real de integridad.
  - B) Dos cadenas paralelas, SEJUVE y Finanzas, unidas por hilos de `tx_id`. Se borra un eslabón y su hilo queda colgando (DISENO d6–d7).
  - C) Terminal con `verify.py` en verde, y después `BREAK` con su razón.
  - **Elijo A, y B si sobra un día:** A ya existe y dice "la cadena se rompe". B dibuja mejor "la otra no coincide", pero es un componente nuevo. C se queda para la pregunta de Suárez.
- **Transición.** La alerta roja se apaga a gris. La cinta se aprieta y entra en el ícono de un zip.

### S11 · Valor legal y `evidencia.zip` · 1:57–2:12 · UI PORT → SLIDE
- **Beats.**
  - b1 `{1.1/0.8/3.5}` auto: 4 sellos de sede, cada uno con su base adentro, sin flechas entre ellos. Voz: "…nadie cede su base ni su padrón."
  - b2 `{0/0.8/3}` auto: dos chips a 48 px, **art. 19 · proporcionalidad** y el segundo según lo que decida Perea (§8, C7). Más el chip "evidencia para controles ISO 27001".
  - b3 `{0/0.8/∞}`: es el **clic** en el botón de `EvidencePanel` compact (`evidencia/evidence.tsx:174-233`).
    - Tres palomitas: punto de control → "Verificar la cadena: **ruptura en seq N**", que es la de S10 viajando dentro del paquete → SHA-256.
    - El zip se abre en 3 renglones grandes: `chain_verification` · `incidentes.json` · `soa · 10 implementados / 21`. La columna de estado del SoA se ve.
- **Qué se oculta:**
  - el SHA completo (solo 12 caracteres);
  - la fila `pentest_report.html` ("lo genera Robótica").
  - El nombre del zip se cambia a `evidencia.zip` solo en el pitch; hoy es `evidencia_AAAA-MM-DD.zip` (l.80).
- **Choque aparte.** El SoA de `evidence/export.py:44,164` todavía dice "cifrado híbrido… en integración". Si Suárez abre el zip, contradice "viaja cifrada". Se le avisa a su dueño, no a Perea.
- **Ideas.**
  - A) El panel real de evidencia, con su cascada de archivos.
  - B) Un acuse de papel con sellos FINALIDAD y PROPORCIONALIDAD (DISENO §5).
  - C) Solo el ícono del zip y el nombre.
  - **Elijo A:** C es un clic que no prueba nada, y B es ilustración. A muestra la ruptura de hace 15 s **adentro** del paquete, que es justo la prueba que busca Samperio.
- **Transición.** El zip se cierra y se vuelve el chip "0 licencias · 0 nube".

### S12 · Presupuesto · 2:12–2:22 · SLIDE DE DATOS
- **Beats.**
  - b1 `{1.1/1.4/∞}`, pegado a la voz:
    - "cero licencias, cero nube" → chip **0 licencias · 0 nube**, con la fuente "ARCO · software libre, sin nube";
    - "~3 millones de dólares" → `count-up` a **USD 2.76 M** a 200 px, con "costo promedio de una brecha de datos · Latinoamérica · IBM/Ponemon 2024".
- **Fila secundaria (recortable):** "258 días · global · IBM 2024" y "60% factor humano · global · DBIR 2025", tenues, después del 2.76 M. La acotación del guion las pide, pero la voz no las nombra. Van marcadas "global" para que no parezcan cifras de Latinoamérica.
- **Qué NO se muestra:**
  - "ahorro", "ahorramos" o una balanza que compare 0 licencias con 2.76 M (higiene §4);
  - USD 4.88 M global;
  - "semanas → segundos".
- **Ideas.**
  - A) Las tres tarjetas, con la principal dominante.
  - B) Solo el 2.76 M.
  - C) Balanza. Descartada: insinúa un ahorro.
  - **Elijo A con la fila secundaria apagable:** cumple la acotación. B es el recorte (tecla `S`).
- **Transición.** El 2.76 M se apaga. El chip "0 licencias · 0 nube" baja y queda de pie de página.

### S13 · Viabilidad · 2:22–2:43 · SLIDE
- **Beats.**
  - b1 `{1.1/1.0/8.5}` auto: un cilindro de "base actual" con una caja ARCO apoyada encima, unida por una línea con un candado de "solo lectura", dentro de un recuadro "Centro de Datos del estado". Voz: oración 26. Es cierto: la base legacy se abre en `mode=ro` (`node/predicates.py:11-13`).
  - b2 `{0/0.8/4}` auto: **90 días** a 200 px, con los 3 glifos SEJUVE · Registro Civil · CEA. Finanzas no aparece.
  - b3 `{0/1.0/∞}`: 5 siluetas y una se enciende en `#5B95C5`, más el texto **1 de cada 5 queretanos tiene 18–29 años** y la fuente "INEGI Censo 2020 (vía CIJ)". No se muestra ~504 mil ni 21.3% mientras no se confirmen en el tabulado.
- **El badge de X-Road:** lo pide la acotación, pero la voz no lo nombra. Si se queda, va como sello de dos palabras en b3, "Estonia lo mide", junto a "horas-hombre". Es el primer candidato a recortar.
- **Ideas.**
  - A) Pictograma de 5 siluetas.
  - B) El mapa de landing-4 teñido al 21 %. Descartada: engaña en lo espacial.
  - C) "1/5" tipográfico con `kinetic-text`.
  - **Elijo A:** se lee en medio segundo y no implica ninguna geografía.
- **Transición.** Las siluetas se apagan, y en el mismo lugar y tamaño reaparece el contador de S01.

### S14 · Call-back al contador · 2:43–3:00 · SLIDE DE DATOS
- **Beats.**
  - b1 `{1.1/0.8/6}` auto: regresa el contador **real**. Nunca se rebobinó, así que viene en ~1.68 M y sigue subiendo. Debajo, en mono, una meta: **"a las 3:00 → 1,849,320"**. Voz: "En los tres minutos de este pitch… casi 2 millones".
  - b2 `{0/1.2/1.5}` auto: la pantalla se parte. El contador sigue a la izquierda; a la derecha aparece **0 copias**, quieto, a 200 px. Es el mismo 0 de S05 y S08. Voz: "si intentan robar las copias… no van a encontrar nada".
  - b3 `{0/1.1/∞}`: fundido al lockup en blanco sobre marino `#242B57`, con un círculo que crece desde el glifo, y "Verificar sin copiar." Fin del modo automático.
- **Por qué la meta.** Con la voz exacta, "casi 2 millones" se dice hacia 2:47, cuando el contador real marca ~1.72 M. Acelerar el número sería mentir. La meta fija es un cálculo con etiqueta (10,274 × 180) y deja la frase de Perea intacta.
- **Ideas.**
  - A) El contador solo y luego el logo.
  - B) El logo como escudo contra el que chocan los dígitos. Descartada: ARCO no detiene intentos.
  - C) Pantalla partida, el contador que no para frente al 0 que no cambia.
  - **Elijo C:** dice la verdad exacta. ARCO no baja los intentos, quita lo que se puede robar. Y cierra los dos hilos.

---

## 4. Hilo conductor

- **El contador de intentos.** Es un reloj propio, arrancado con el primer clic y guardado en `sessionStorage` y en `BroadcastChannel`. Ni avanzar ni retroceder lo reinicia. Se ve en S01, se esconde de S02 a S13 y regresa en S14 con su valor real. No se queda como chip en una esquina, porque competiría con la barra de la demo.
- **El 0 copias.**
  - Nace en S05 como la columna "0 copias".
  - Se queda como un 0 de 44 px en la esquina inferior derecha.
  - En S08 crece y se vuelve la barra "Documentos copiados · 0".
  - Vuelve a la esquina de S09 a S13.
  - En S14 queda frente al contador.
  - Siempre dice "copias" o "documentos", **nunca "datos"**.
- **El Sí firmado verde.** Aparece en S06, S07 y S08. El verde nunca se usa para otra cosa.

## 5. Plan de fallo

| Caso | Qué pasa | Qué hace Perea |
|---|---|---|
| Se adelanta un clic | El beat actual termina rápido (3× más rápido) y no pierde estado (`ctl.skip`, `demo-stage.tsx:5-6`) | Nada |
| Se atrasa | Todo cierre de escena es ∞, así que la pantalla nunca se adelanta a la voz | Ver los puntos de control en la vista de presentador: **0:27 · 0:52 · 1:18 · 1:57 · 2:43** |
| Va +5 s en 1:57 | Recorta S12 b-fila secundaria y el badge X-Road de S13 con la tecla `S` (−4 a −5 s de lectura, sin tocar la voz) | Sigue |
| Va +10 s | Además, S04 y S05 se funden en un solo beat | Dice la regla de tres sin esperar |
| No carga el mapa o la figura | Cada UI port tiene una imagen fija en p = 1 como respaldo; el beat sigue | Sigue |
| El hub no responde (si se eligió híbrido) | Se decide en T−0: si la salud no está en verde, todo el pitch arranca en mock. Nunca se cambia de fuente a mitad de escena | Dice la variante de C5 |
| Muere la laptop | Video de respaldo grabado del modo automático (`window.__deck.seek`) | Habla encima |

**Recorte de voz para Perea** (lo proponemos nosotros, decide él). Son 29 palabras que dan unos 7 s de colchón a 2.6 pal/s. Van en orden de menor daño:
1. "reflejo de nuestra actividad económica" (sin fuente)
2. "Arquitectura de Resguardo y Consulta Oficial" (el lockup lo dice)
3. "reduciendo semanas de auditoría a segundos" (sin fuente; quitarla además quita riesgo)
4. "menos almacenamiento duplicado y"
5. "encima de sus sistemas actuales y sin reescribir nada"

Sin este recorte, el pitch solo cabe hablando a 3.0 pal/s en los bloques de valor y cierre.

## 6. Vista de presentador

- **Arriba:**
  - cuenta atrás de 3:00 a 0:00, a 120 px;
  - desfase contra el plan ("+4 s"), comparado con el acumulado de §2;
  - escena x/14 · beat x/36;
  - última tecla y hace cuánto.
- **Centro:**
  - la oración exacta del guion de este beat, a 44 px;
  - marcas en línea: **[CLIC]**, **[CALLAR 2 s]**, **[CALLAR 1.5 s]** (con una barra que se vacía);
  - el valor vivo del contador, con un punto que se enciende al pasar 51,370 (ya puede decir "más de 50 mil").
- **Derecha:** el siguiente beat en miniatura y sus primeras palabras.
- **Abajo:** franja de 36 segmentos; los recortables con trama; los de clic con punto.
- **En S12 y S13:** la etiqueta de verificación de cada cifra (verificada, por prensa, dudosa) para que no la defienda de más en el Q&A.

## 7. Lista de construcción (por valor/costo)

1. **Motor del pitch:** escenas, beats, `p[i]` y hash (DISENO), con el contador como reloj aparte. Medio.
2. **Puerto de `demo-stage`:** llamar sus controladores (`typeInto`, `press`, `doAttack`, `tamperDelete`, `integ.press`, `evid.press`) por beat en vez de `wait()`. Bajo.
3. **Cámara:** escala y traslación a una región, con easing de `motion.ts`, más el **cursor fantasma** que viaja al `getBoundingClientRect` del control. Medio.
4. **Variante "escenario"** de `VerifyResult`, `IntegrityPanel` y `EvidencePanel`: sin mono chico ni botones secundarios. Bajo.
5. **Mapa:** prop `t`, solo 4 sedes, sin lockup ni "Simulación", arranque de CEA 0.6 s después de RC. Bajo.
6. **Consulta de fondo** después de S09, para que la cadena se parta de verdad. Bajo.
7. **Textos:** predial → "adeudos con el estado"; barra "Documentos copiados"; nombre `evidencia.zip`; quitar `$17,707.4M` de `PITCH_STATS`. Bajo.
8. **Slides de datos** S01, S03, S12, S13 y S14 con `count-up`, `kinetic-text` y `reveal`. Bajo.
9. **Cherry-pick** de `l1/figura/*` (con `t` externo y datos del seed) y de `l3/comprobante.tsx`. Bajo.
10. **Animaciones nuevas:** PDF → copias (S02), sobre → carpetas (S04), fusión 3 → 1 (S05), tarjeta → terminal (S06), pictograma (S13). Medio.
11. (Opcional) **Dos cadenas paralelas** para S10, idea B. Medio.
12. (Opcional) **Híbrido en vivo** para S08 y S09. Medio.

## 8. Choques con el guion y corrección mínima para Perea

| # | Frase o visual | Problema (evidencia) | Corrección mínima | Gravedad |
|---|---|---|---|---|
| C1 | "no van a encontrar **nada**" | SEJUVE guarda la respuesta firmada por folio (`node/client.py:83`, `node/expedientes.py:28-29`) | "…no van a encontrar **documentos que robar**" | alta |
| C2 | Visual S06: "cero datos guardados" | Mismo motivo que C1 | En pantalla, nada; si acaso "0 documentos guardados" | alta |
| C3 | "si esta persona debe **predial**" | El predial es municipal. Finanzas es estatal (`node/app.py:323`) | "…si esta persona **tiene adeudos con el estado**" (+1 palabra) | alta |
| C4 | "equipos de TI de tres personas" | Sin fuente, y Leal y Suárez dirigen esos equipos | Atribuir ("nos dijeron en STI") o "equipos de TI pequeños" | alta |
| C5 | "corriendo **en nuestras laptops**, sin internet" | Todo corre en 127.0.0.1 de una máquina (`config/nodes.json`). En mock es una simulación en el navegador. Si se presenta desde sslip.io (AWS), "sin internet" y "cero nube" son falsos | Híbrido: "en esta laptop, sin internet". Mock: "Así se ven cuatro dependencias, sin internet". Siempre presentar desde `127.0.0.1:8787` | alta |
| C6 | "lo detectamos **al instante**" | Se detecta cuando se corre la verificación (`verify.py:243-275`, `integrity.tsx`), no sola | "…y **la verificación lo detecta en segundos**" | alta |
| C7 | "los artículos **19 y 33**" | El 19 (proporcionalidad) está en código. El 33 es la bitácora de vulneraciones: se genera, pero no se "aplica". El que justifica la consulta es el 64 fr. II (`legal_basis`). Falta confirmar la numeración en La Sombra de Arteaga | "…los artículos **19 y 64** de la ley estatal…" | alta |
| C8 | "un funcionario curioso intenta preguntarle a Finanzas" | Desde el panel normal la consulta ni sale: SEJUVE la frena (`node/app.py:239-262`). Para que llegue hace falta el cliente alterado (l.313-325) | "Ahora, **aunque alguien manipule el sistema de SEJUVE** y le pregunte a Finanzas…". Es más fuerte y es cierto | media |
| C9 | "captura el folio" | Captura folio, CURP y cuenta CEA (`verify-view.tsx:184-186`) | Sin cambio en la voz. En pantalla se teclean los tres | baja |
| C10 | "ningún dato salió de Finanzas" | Cierto. Pero la consulta, con la CURP cifrada, **sí llega** y Finanzas la descifra antes de rechazarla (`node/app.py:124, 163`) | Sin cambio. El paquete llega hasta Finanzas y rebota ahí | baja |
| C11 | "intenta **borrar** ese registro" | La web borra; el ataque real del backend **altera** (`attacks/tamper_log.py`). Con la demo actual lo detecta el testigo, no la cadena | Voz sin cambio. En código, la consulta de fondo (§7.6). "Borrar o alterar" es opcional | baja |
| C12 | "evidencia para ISO 27001" / "semanas de auditoría a segundos" | El SoA honesto tiene 10 controles implementados, 7 parciales y 4 planificados (`evidence/export.py`). Lo de "semanas" no tiene fuente | "evidencia para **controles de** ISO 27001"; quitar "reduciendo semanas…" | media |
| C13 | "~3 millones de dólares" | La cifra es 2.76 M (+9 %) | "**casi** 3 millones" | baja |
| C14 | "casi 2 millones" (se dice hacia 2:47) | En ese momento el contador real marca ~1.72 M | Voz sin cambio. En pantalla, la meta "a las 3:00 → 1,849,320". Alternativa: "más de un millón y medio" | baja |
| C15 | "~13 trámites" | 12.6. El redondeo es aceptable | Opcional: "casi 13" | baja |
| C16 | "vive en Querétaro" | Se prueba una cuenta CEA activa en 17 municipios; San Juan del Río (JAPAM) queda fuera | Voz sin cambio. Llevar el matiz preparado para el Q&A | media |
| C17 | "~1 de cada 5 queretanos" como alcance del piloto | Es el total de jóvenes de 18 a 29, y el 21.3 % viene de CIJ, no de INEGI directo | "…en un solo programa **para jóvenes de 18 a 29, uno de cada cinco queretanos**" | media |
| C18 | "software libre" | El repo no tiene archivo LICENSE | Agregar LICENSE antes del pitch (al dueño del repo) | media |
| C19 | Acotaciones: 258 días, 60 %, X-Road | Ninguna se dice en voz. Las dos primeras son globales | Mostrarlas tenues y marcadas "global", o recortarlas | baja |
| C20 | Las ventanas del guion | La demo usa ~39 s de sus 60; la solución y el cierre se pasan de su ventana | Adoptar las ventanas de §2 en `pitch.md` | media |
| C21 | "~395 palabras" | Son 475. A 2.4 pal/s duran 3:24 | Recorte de §5 (−29 palabras) | alta |
| C22 | Q&A, Samperio: "alertas de anomalías" | No hay detección estadística. Hay alertas por consultas sin política o sobre el límite (`node/alerts.py`) | "…y alertas por consultas sin política o sobre el límite" | media |
| C23 | "el custodio co-firma" (analytics) | Firmaron STI y el DPO de SEJUVE. Quórum 2 de 3 (`config/global_config.yaml`, `signatures`) | No decirlo. Si sale en pantalla: "firmada por STI y DPO de SEJUVE · 2 de 3" | media |

## 9. Las 3 decisiones de Felipe para arrancar

1. **La demo: guion determinista o híbrida.**
   - Recomendación: **guion determinista sobre el motor real** (`demo-stage` en `source: "mock"`). La cadena SHA-256 y la conciliación se calculan de verdad, sin red y sin riesgo frente al Secretario.
   - Si se elige así, Perea cambia "corriendo en nuestras laptops" (C5), y lo vivo (`/panel/demo/` con `run_all.py`) queda para el Q&A.
   - El híbrido (S08 y S09 en vivo) cuesta medio y deja S10 en mock, con bitácoras que no coinciden entre fuentes.
2. **Recortar 29 palabras o hablar a 3.0 pal/s.** Hay que llevarle a Perea la lista de §5 junto con C1, C3, C4, C6 y C7, que son las 5 correcciones de verdad que no pueden faltar. Sin eso, el pitch no cabe en 3:00 con margen.
3. **El S14: meta fija o voz cambiada.**
   - Recomendación: el contador real con la meta "a las 3:00 → 1,849,320" escrita. La frase de Perea queda igual.
   - La otra opción es que Perea diga "más de un millón y medio", y entonces el contador va solo.
   - Hay que decidirlo antes de construir S01, porque el reloj del contador se diseña una sola vez.
