# Equipo 3 · Datos que se mueven

Ronda de ideación del pitch, 27-nov-2026. Lente: las cifras al estilo Rosling. Equipo: líder (integración, ritmo y abogado del diablo), datos y UI port. Dos de los cinco puestos (ritmo y jurado) no se pudieron lanzar por el límite de agentes en paralelo; el líder hizo esas dos revisiones con las cuentas en `scratchpad/pitch/e3/ritmo.py` y `recorte.py`. Todas las cifras se revisaron contra `origin/main:doc/pitch-analytics.md` (v3.0) y su verificación. El código se citó de `origin/main` @ `bebd06c`.

---

## 1. Tesis de la partición

El jurado es de Finanzas y piensa en números. Por eso el pitch se arma alrededor de **dos contadores que nunca se apagan**: `INTENTOS`, que sube solo a ~10 mil por segundo desde el primer clic, y `DOCUMENTOS COPIADOS`, que empieza en "¿?" y desde que entra ARCO se queda en 0.

Cada cifra tiene su propia pantalla, y **entra cuando la voz la dice, no antes**. Una cifra que aparece en pantalla sin que nadie la diga hace que el jurado lea y deje de escuchar.

La demo no compite con los datos: es el lugar donde el 0 se demuestra. El cierre regresa al contador, que siguió corriendo todo el tiempo.

Gana con este jurado por tres razones: cada número es comprobable (lleva su fuente en pantalla), es en vivo (el reloj es real) y no promete ahorros, solo contrasta "ellos suben, nosotros 0".

---

## 2. Tabla maestra

Ritmo supuesto: 2.3 palabras/s de escenario. Usa el **guion recortado del §8** (389 palabras); el v4 tal cual no cabe, ver §8-1.

| id | ventana | tipo | qué se ve | voz (cita corta) | avance | beats |
|---|---|---|---|---|---|---|
| S0 `contador` | 0:00–0:10 | SLIDE DE DATOS | contador gigante que arranca en 0 y marca `5 s · 51,229` | "En los cinco segundos que llevo aquí parado…" | clic (arranque) + auto | 3 |
| S1 `copia` | 0:10–0:30 | SLIDE DE DATOS | un PDF se clona en cuatro carpetas; HUD `COPIAS · ¿?` | "…¿cuántas copias de sus documentos tiene hoy el gobierno?" | clic | 3 |
| S2 `tramites` | 0:30–0:36 | SLIDE DE DATOS | barra `12.6` de Querétaro contra barra `9.5` nacional | "primer lugar nacional: casi 13 trámites" | clic | 2 |
| S3 `fallo` | 0:36–0:48 | SLIDE DE DATOS | la barra se parte en 13 PDFs que caen en las carpetas de **Hoy**; **ARCO · 0** | "es un solo fallo de arquitectura: copiar para verificar" | clic | 2 |
| S4 `pregunta` | 0:48–1:14 | HÍBRIDA | terminal → "aprobado"; dos preguntas viajan y vuelven dos "sí" firmados | "no pide documentos: le pregunta a la dependencia dueña del dato" | clic | 4 |
| S5 `demo` | 1:14–1:58 | UI PORT | mesa partida: el rol a la izquierda, el mapa a la derecha, `KpiStrip` arriba | "La funcionaria de SEJUVE captura el folio…" | clic ×4 + auto | 8 |
| S6 `evidencia` | 1:58–2:12 | UI PORT | chips art. 19 · art. 33 → `EvidencePanel` real, un clic, 8 de 9 archivos | "genera evidencia para ISO 27001, exportable con un clic" | clic | 3 |
| S7 `brecha` | 2:12–2:23 | SLIDE DE DATOS | `USD 2.76 M` y, debajo, el servidor robado de SEJUVE: `copias de otras dependencias: 0` | "…en Latinoamérica cuestan casi 3 millones de dólares" | clic | 2 |
| S8 `piloto` | 2:23–2:40 | SLIDE DE DATOS | cinco columnas, una encendida: `más de 1 de cada 5`; luego `90 días` | "con alcance potencial a más de 1 de cada 5 queretanos" | clic | 3 |
| S9 `cierre` | 2:40–3:00 | SLIDE DE DATOS | el contador vuelve al centro corriendo, `Copias encontradas: 0`, logo | "En lo que va de este pitch…" | clic | 3 |
| **Total** | **3:00** | 7 de datos · 2 de UI · 1 híbrida | | | | **33** |

Holgura: hablando a 2.4 palabras/s el texto dura unos 173 s, así que quedan unos 7 s. Los recortes posibles están en el §5.

---

## 3. Fichas por escena

Convenciones:
- Los beats se escriben `delay / dur / hold`. `hold ∞` significa que el beat espera el clic.
- La cifra protagonista va en Geist 600 tabular de 200–220 px.
- La fuente va en Geist Mono de 22 px, en `muted-foreground`, 28 px debajo de la cifra. **Sin fuente no sale la cifra.**
- El fondo es negro neutro `#0A0A0B`. El apoyo va en `#5B95C5`, el verde solo para "firmado" y el rojo solo para "bloqueado". Ninguna cifra de amenaza va en rojo.
- Sin ámbar. El cursor fantasma es blanco con un anillo `#5B95C5`.
- A 1366×768 el lienzo queda al 71 %: 220 px salen a unos 156 px reales y 22 px a unos 16 px. Las dos se leen.

### S0 · `contador` (0:00–0:10) · SLIDE DE DATOS

**Cifra exacta:**
- `324,000,000,000 / 31,536,000 s ≈ 10,274 intentos/segundo`.
- Fuente en pantalla: *"intentos de ciberataque en México · ritmo 2024 · Fortinet FortiGuard Labs"*.
- 2024 fue bisiesto: con 366 días sale **10,246/s**. Ver §8-2.

**Beats:**

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| h0 | 0 / 0 / ∞ | Un `0` gigante y quieto, sin fuente. Es el pre-roll: el reloj no corre. |
| h1 | 0 / 0 / ∞ | **Clic:** arranca el reloj de pared (`performance.now()` desde el clic, independiente de los beats). El número se pinta a 60 fps y aparece la fuente. Aquí caen los 2 s de silencio del guion. |
| h1·m | 5.0 / 0.4 / 2.5 (auto) | En t = 5.0 s exactos, debajo del contador, una marca en mono de 32 px: `5 s · 51,229`. La voz dice "más de 50 mil" hacia t ≈ 7.5 s, cuando el contador ya va en ~77 mil. La marca congela el "cinco segundos" de la frase y el jurado ve la cuenta. |

**Formato:**
- `es-MX`, `tabular-nums`, alineado a la derecha dentro de una caja reservada de 9 caracteres. El número crece hacia la izquierda y las comas no se mueven.
- Nunca se abrevia mientras corre. La palabra es "intentos", nunca "ataques".

**Entra y sale:** entra con un corte en frío. Sale cuando se acopla a la esquina (ver la transición).

**Qué NO se muestra:**
- Rojo, calaveras o candados.
- El 40,600 M del primer semestre de 2025.
- El "~60 % es reconocimiento" (queda para el Q&A, §8-3).

**Ideas:**
- **A. El total acumulado gigante**, que después vive en la esquina y regresa al final.
- **B. Un medidor de tasa** `10,274 / s` con una barra que se llena cada segundo.
- **C. Lluvia de puntos:** un punto de 2 px por cada mil intentos, que se acumula hasta llenar la pantalla.
- **Elijo A.** Solo un total que sube vuelve el call-back del cierre un número que el jurado vio crecer. B no deja call-back y C deja de leerse a los ~40 s.

**Transición a S1:** en el clic de "Y aun así…", el contador se acopla en 1.1 s (`ease.inOut`) a la esquina superior derecha (x = 1800, y = 72):
- Pasa de 220 a 56 px, al 45 % de opacidad, con la etiqueta `INTENTOS` en mono de 22 px.
- **Desde aquí avanza a saltos de 1 Hz** (+10,274 cada segundo): sigue siendo verdad y no le roba la mirada a nada.
- En el hueco del centro cae el PDF.

### S1 · `copia` (0:10–0:30) · SLIDE DE DATOS (el dato es "¿?")

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| c1 | 0.2 / 1.2 / ∞ | El chip `inscripcion_equipo.pdf` cae y se abre en abanico en tres tarjetas abstractas con "MUESTRA": *identificación oficial · CURP · comprobante*. No se imita ninguna credencial real ni se escribe "INE". |
| c2 | 0.2 / 2.0 / ∞ | En "¿cuántas copias…?", el PDF se clona en cuatro carpetas apoyadas en la línea de suelo: SEJUVE, Registro Civil, CEA y Finanzas. Arriba a la izquierda nace el segundo contador: `COPIAS · ¿?` (mono, 56 px, `foreground`). |
| c3 | 0 / 1.2 / 3.0 (auto) | En "Nadie lo sabe", una de las copias se separa y sale por el borde derecho dejando una estela de 3 px en `#5B95C5`. No es roja: una fuga no es un bloqueo. |

**Ideas:**
- **A. Clonación en cuatro carpetas** con el contador `¿?`.
- **B. Cuenta propia:** `5 personas × 3 documentos = 15`, y luego × 12.6 trámites = "189 copias al año". **Se descarta:** la ENCIG no dice que todos los trámites pidan esos documentos, y sería una cifra inventada.
- **C. La pregunta sola**, en tipografía gigante, sin objetos.
- **Elijo A.** El "¿?" es el único número honesto que hay, y se vuelve el contador que ARCO pone en 0.

**Transición a S2:** las carpetas bajan al 30 % de opacidad y una barra azul horizontal sale de la carpeta de SEJUVE.

### S2 · `tramites` (0:30–0:36) · SLIDE DE DATOS

**Cifra exacta:** **`12.6`** trámites, pagos o solicitudes por persona al año en Querétaro, **1.er lugar nacional**, frente a `9.5` nacional.
- Fuente en pantalla: *"INEGI · ENCIG 2025 · población urbana de 18+ años"*.

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| t1 | 0.2 / 1.2 / 2.0 | La barra de Querétaro (`#266FB6`, 64 px de grosor) crece de 0 a 12.6 con `ease.out`. Al final de la barra, el número sube hasta `12.6` a 200 px, con la etiqueta directa en 32 px: `trámites por persona al año · Querétaro, 1.er lugar`. Al mismo tiempo crece una barra fina (`#5B95C5`, 16 px) hasta 9.5, con `promedio nacional 9.5`. Sin eje, sin cuadrícula. |
| t2 | 0.6 / 0.5 / ∞ | Entra la línea de fuente. |

**Qué NO se muestra:**
- El `+32.6 %`: las dos barras ya lo dicen, así que va a la nota del presentador.
- Sonora 12.4 y los demás estados.
- **La corrupción de $17,707.4 M** (prohibida por las reglas de higiene).

**Condición:** si Perea no confirma el 9.5 en el PDF de la ENCIG 2025, la barra nacional se quita y queda la barra sola con `1.er lugar nacional` (§8-4).

**Ideas:**
- **A. Barra contra barra.**
- **B. Fila de 13 sobres:** 12 llenos y el 13.º recortado al 60 %.
- **C. Calendario de un año** con 12.6 marcas.
- **Elijo A.** Es la única que demuestra el "1.er lugar". B se usa como transición y C no prueba nada.

**Transición a S3:** la barra de 12.6 se parte en 13 bloques (12 enteros y uno al 60 %). Cada bloque gira y se vuelve un chip de PDF.

### S3 · `fallo` (0:36–0:48) · SLIDE DE DATOS

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| f1 | 0 / 1.8 / 4.0 | Los 13 chips caen repartidos en las cuatro carpetas, que ahora forman la columna izquierda con el rótulo **Hoy**. El HUD `COPIAS · ¿?` sigue igual. |
| f2 | 0.2 / 1.2 / ∞ | A la derecha aparece la columna **ARCO** vacía, con un `0` a 200 px en `foreground` (es un resultado, no un estado, así que no va en verde). Titular en 56 px: *"copiar para verificar"*; la palabra "copiar" se tacha con un trazo de 4 px. |

**Ideas:**
- **A. Columnas "Hoy" contra "ARCO"**, con los chips que caen.
- **B. Las tres palabras** "copias · lentitud · miedo" que se funden en una: "copiar". Es la Regla de Tres del guion hecha tipografía.
- **C. Deslizador "Copiar vs Verificar"** de `cs/landing-5` (`contraste.tsx`), actuado.
- **Elijo A.** Conecta el 12.6 con el 0 sin texto. C es la mejor opción si Felipe quiere reusar una pieza ya construida.

**Transición a S4 (número → UI):** el `0` de la columna ARCO **no desaparece**. Se encoge a una ficha de 56 px y viaja a la esquina superior izquierda, donde reemplaza al `¿?` del HUD: `DOCUMENTOS COPIADOS · 0`.

### S4 · `pregunta` (0:48–1:14) · HÍBRIDA

Es la escena sin cifras. Va rápida y prepara los objetos que la demo va a usar.

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| p1 | 0.2 / 1.6 / ∞ | El lockup ARCO (de `doc/brand/final/`, sin redibujar) aparece a 120 px y deja la caja del titular. |
| p2 | 0.2 / 2.4 / ∞ | La analogía en tres objetos planos: tarjeta → terminal → pastilla `APROBADO` en verde. La tarjeta nunca entra en la terminal. |
| p3 | 0.2 / 3.0 / ∞ | La terminal se vuelve el nodo SEJUVE. Dos tarjetas de pregunta (`¿18–29 años?`, `¿cuenta de agua activa en Qro?`, Geist 32 px) viajan a Registro Civil y a la CEA por dos arcos. |
| p4 | 0 / 1.6 / 3.0 (auto) | En cada origen se estampa una pastilla **"sí"** en verde (`spring.snappy`) y regresa a SEJUVE. El HUD `DOCUMENTOS COPIADOS · 0` late una vez. |

**Ideas:**
- **A. Terminal → nodos.**
- **B. "Viaja la pregunta, el expediente se queda"**: la figura editorial de `cs/landing-1`.
- **C. Saltarse la analogía** y entrar a la demo en 1:00.
- **Elijo A.** El objeto "sí" que sale aquí es el que la demo multiplica. C ahorra 10 s y es el recorte más grande disponible (§5).

**Transición a S5:** los tres nodos se van a sus coordenadas del mapa de Querétaro. Es el encuadre "estado → zona" de `components/acceso/mapa/guion.ts`, y Finanzas aparece como cuarto poste.

### S5 · `demo` (1:14–1:58) · UI PORT · guion determinista

**Decisión:** la demo se actúa por guion, con la etiqueta fija **"Simulación · componentes reales del panel"** en mono de 22 px. Hoy el producto real no puede mostrar la ruptura:
- No existe endpoint de tamper, ni de verificación, ni de reset (las rutas están en `node/app.py`).
- El borrado actual es `tamperDelete` sobre la copia de la bitácora que tiene la web (`web/src/components/panel/lib/ledger.ts:172`).
- Con el hub real, la conciliación devuelve `[]` (`ledger.ts:249`; `integridad/integrity.tsx:173`).

La cadena sí es SHA-256 real (`ledger.ts:3-8, 212-224`), así que la ruptura se detecta de verdad sobre esa copia.

**Lienzo:**
- **HUD arriba, de lado a lado:** `KpiStrip` (`components/panel/red/kpi-strip.tsx:42-48`) en variante de escenario, de x = 80 a 1440 y 88 px de alto. Tiene cuatro números: `Documentos copiados 0` · `Sí/no firmados 0` · `Bloqueadas 0` · `Alteraciones 0`.
- **Contador `INTENTOS`:** a su derecha (1480–1840), al 45 %, a 1 Hz, separado por una regla de 2 px.
- **Izquierda,** en (80, 180), 700×820: el diorama del rol, con el componente real a escala 1.75.
- **Derecha,** en (820, 180), 1020×820: el mapa (`Diorama` de `components/acceso/mapa/mapa.tsx:110`; hoy no se exporta).

**Componentes reales:**
- `components/panel/verificar/verify-view.tsx`: `VerifyForm` (:168), `ResultRow` (:262) y `VerifyResult` (:390). Se controlan con un objeto títere f(beat, p) que tiene la forma de `VerifyController` (`use-verify.ts:51-76`).
- `components/acceso/mapa/marcas.tsx`: `Cerca` (:161) y `Ruta` (:228).
- `components/panel/demo/demo-stage.tsx`: `AttackPane` (:349).
- `components/panel/integridad/integrity.tsx`: `ChainRibbon` (:64).

**Dato sintético** (de `data/seed.py:18-19`):
- CURP `XXAA050312HQTXXXA1`. En pantalla siempre va enmascarada como `XX····A1`.
- Cuenta CEA `100200300`.
- Folio `SEJ-2026-3f9a1c7e5b2d`.
- `tx_id` fijos en el guion.

| beat | delay/dur/hold | avance | guion de actuación |
|---|---|---|---|
| d0 | 0.2 / 1.6 / 2.2 | auto | El mapa termina de encuadrar las 4 sedes. Se ocultan DIF, AMEQ y USEBEQ (`sedes.ts:31-33`). Voz: "…cuatro dependencias, sin internet." |
| d1 | 0.2 / 3.4 / 2.4 | **clic** | Entra el diorama "Operadora · SEJUVE". La cámara hace 1.12× sobre la izquierda. El cursor entra desde el borde izquierdo y `typeInto` teclea el folio, la CURP y la cuenta a 30 ms por carácter. Pausa de `ACTION_GAP` 0.7 s y se presiona *Verificar*. |
| d2 | 0.1 / 3.6 / 1.3 | auto | La cámara vuelve a 1.0. Un paquete con candado va a Registro Civil y después a la CEA, uno tras otro, como en `node/app.py:301-310`. `ResultRow` muestra "Consultando a Registro Civil…". |
| d3 | 0.1 / 1.2 / 3.7 | auto | Dos filas verdes: "Confirmado por Registro Civil" y "Confirmado por CEA". El HUD pasa `Sí/no 0 → 2`, y `Documentos copiados` **late y sigue en 0**. |
| d4 | 0.2 / 2.4 / 3.4 | **clic** | El encabezado cambia a "Cliente alterado · SEJUVE". `AttackPane` muestra solo "Pregunta a: Finanzas · ¿Tiene adeudos?". En el mapa, una ruta **recta** de SEJUVE a Finanzas: no hay arco. |
| d5 | 0.1 / 1.6 / 6.3 | auto | El paquete **llega** a Finanzas y ahí se detiene: `Cerca` roja (el único rojo de la escena), "Consulta rechazada" y `POLICY_NO_PURPOSE` en mono de 28 px. Una línea en cada bitácora, sin el valor. El HUD pasa `Bloqueadas 0 → 1`. |
| d6 | 0.2 / 1.8 / 2.0 | **clic** | El mapa baja al 25 %. `ChainRibbon` crece al centro, en (360, 380), 1200×260. El cursor viene desde la derecha, marca el eslabón del rechazo y lo borra: el eslabón colapsa. |
| d7 | 0.1 / 2.4 / 3.5 | **clic → S6** | "Ruptura en seq N" en rojo y una sola fila de conciliación: *"Finanzas lo registró · SEJUVE ya no lo tiene"*. El HUD pasa `Alteraciones 0 → 1`. Después hay **1.5 s de quietud total** (la pausa táctica). Solo el contador de la esquina sigue subiendo. |

Suma: 44 s.

**Qué se oculta de la UI real para que se lea de lejos:**
- "Generar folio", la etiqueta de 11 px, la cuota y los textos de error.
- La línea "Firmado hh:mm · vence" y "Ver comprobante" (se reservan para el Q&A).
- Las filas "Recibiría" y "Finalidad" de `AttackPane`.
- El testigo externo y las tablas de integridad.

**Se conserva y se sube a 26 px:** "Se envió solo la CURP, cifrada" y, en la CEA, "solo la cuenta CEA" (`proposito.ts:25-28`). Es un dato fuerte: la CEA nunca ve la CURP.

**Ideas:**
- **A. Mesa partida:** el rol y el mapa a la vez, con la cámara encuadrando por beat.
- **B. Una pieza a la vez:** cada componente solo y a pantalla completa, con cortes.
- **C. Partitura:** `components/panel/partitura/partitura.tsx:135` a lo ancho, con carriles por dependencia.
- **Elijo A.** En A el clic de la izquierda mueve el mapa de la derecha y el HUD lo cuenta: causa, efecto y cifra en un solo cuadro. B pierde esa causalidad y C se lee como una gráfica técnica.

**Plan de fallo:** si la escena no monta, `Esc` abre `/panel/demo?paso=1` (`demo-stage.tsx:225-234`), que tiene los mismos seis pasos y avanza con PageDown. Si eso también falla, va el video de respaldo.

**Transición a S6:** los cuatro números del HUD se quedan. La cinta de la cadena, con su ruptura, se encoge y entra en el botón de evidencia.

### S6 · `evidencia` (1:58–2:12) · UI PORT

Componente: `components/panel/evidencia/evidence.tsx`, con `EvidencePanel` (:174, `compact`), `useEvidence().press` (:100) y el manifiesto `FILES` (:22-32).

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| e1 | 0.2 / 1.0 / ∞ | Entran dos chips: `art. 19 · proporcionalidad` y `art. 33 · bitácora`. El botón "Generar paquete de evidencia" aparece a escala 1.9. |
| e2 | 0 / 2.1 / 1.5 | **Clic** en "con un clic". Corren los tres pasos reales (:189-192); el segundo dice "ruptura en seq N", así que el incidente de hace 20 s viaja dentro del paquete. |
| e3 | 0 / 1.6 / ∞ | La lista de archivos sale escalonada, cada uno con su control (A.8.15, A.5.15…), junto al nombre real del paquete, `evidencia_2026-11-28.zip` (no `evidencia.zip`, :80), y su SHA-256 truncado. Contador `8 de 9`: `pentest_report.html` sale como "no incluido" (:50) y se dice así. |

**Ideas:**
- **A. `EvidencePanel` real**, pequeño, junto a los chips.
- **B. El zip se abre en abanico** de 9 hojas, cada una pegada a su control.
- **C. Slide "1 clic → 9 archivos"**, sin UI.
- **Elijo A.** Es corta y prueba que el panel existe. C miente: son 8 de 9.

**No se pone cronómetro**, porque los pasos duran 0.7, 0.8 y 0.4 s por ritmo de la interfaz, no porque se hayan medido. Tampoco se compara con los 258 días de IBM: son métricas distintas (§8-6).

**Transición a S7 (UI → número):** la ficha del zip se encoge hasta ser un punto. De ese punto crece la cifra `USD 2.76 M`.

### S7 · `brecha` (2:12–2:23) · SLIDE DE DATOS

**Cifra exacta:** **`USD $2.76M`**, costo promedio de una brecha de datos en Latinoamérica.
- Fuente en pantalla: *"IBM / Ponemon · Cost of a Data Breach 2024 · Latinoamérica"*.

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| b1 | 0.2 / 1.0 / 3.5 | La cifra entra **en la palabra "cuestan"** (último tercio de la frase), con un `CountUp` de 0 a 2.76 de **2 decimales**. Etiqueta en 32 px: `costo promedio de una brecha · Latinoamérica`. |
| b2 | 0.2 / 1.4 / ∞ | La cifra se atenúa al 40 % y sube. Abajo se abre "el servidor de SEJUVE, como lo vería quien lo robe": solo acuses firmados en verde (`sí · Registro Civil · tx 7c2e…`) y una línea a 56 px: `copias de documentos de otras dependencias: 0`. |

**Qué NO se muestra:**
- `258 días`: es un promedio **global**, y junto al 2.76 LATAM parecería del mismo alcance.
- `60 %` de factor humano: la voz no lo dice; pasa al Q&A con Samperio.
- El 4.88 M global.
- Cualquier "ahorro" o un `=` junto a ARCO.

**Verdad:** Registro Civil y la CEA siguen guardando sus propios datos. Lo que queda vacío es el servidor del que pregunta, y por eso la etiqueta dice "SEJUVE", no "ARCO".

**Ideas:**
- **A. Una sola cifra**, sincronizada con la voz, y debajo el servidor robado vacío.
- **B. Tres tarjetas en cascada** (2.76 M / 258 / 60 %), como pide el guion v4.
- **C. "Suponer que roban el servidor"** de `cs/landing-5`, actuado, con la cifra arriba.
- **Elijo A**, y C si la pieza de l5 se porta barata. B mete tres cifras mudas en 25 s: no se leen, y una de ellas es global.

**Transición a S8:** el `0` de la línea de abajo se vuelve la primera de cinco columnas.

### S8 · `piloto` (2:23–2:40) · SLIDE DE DATOS

**Cifra exacta:** **`21.3 %`** de la población estatal tiene de 18 a 29 años (sobre `2,368,467` habitantes).
- Fuente en pantalla: *"21.3 % · CIJ sobre Censo INEGI 2020"*. No va "INEGI" a secas: el 21.3 % lo calcula CIJ.

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| j1 | 0.2 / 0.9 / 0 | Entran cinco columnas redondeadas de 120×320 en `muted` al 30 %, escalonadas 0.08 s (`spring.soft`). |
| j2 | 0 / 0.5 / ∞ | Se enciende la primera columna (`#266FB6`). Al lado, a 200 px, `más de 1 de cada 5`, y en 32 px, `queretanos tiene entre 18 y 29 años`. |
| j3 | 0.2 / 1.6 / ∞ | La columna encendida se encoge a un punto que se vuelve SEJUVE. Se tienden dos arcos verdes a Registro Civil y a la CEA. Debajo, una barra de tiempo de `día 1 → día 90` que se llena. |

**Qué NO se muestra:**
- `~504 mil`: el documento de verificación lo marca "plausible, sin verificar". La cuenta 0.213 × 2,368,467 = 504,483 cuadra, pero el 21.3 % no está confirmado en el tabulado.
- La edad mediana.
- X-Road: la voz no lo dice; pasa a una lámina del Q&A para Leal.

**Ideas:**
- **A. Cinco columnas**, una encendida.
- **B. Cuadrícula de 10×10** con 21 cuadros encendidos.
- **C. Mapa del estado** con un municipio de cada cinco iluminado.
- **Elijo A.** Se lee en un segundo desde el fondo. B es exacta pero compite con la frase, y C miente sobre cómo se reparte la población.

**Transición a S9:** el mapa del piloto se apaga. Desde la esquina, `INTENTOS` crece y regresa al centro.

### S9 · `cierre` (2:40–3:00) · SLIDE DE DATOS

| beat | delay/dur/hold | qué pasa |
|---|---|---|
| z1 | 0.2 / 1.1 / ∞ | El contador vuelve al centro (56 → 220 px) y otra vez a 60 fps. **Muestra el valor real**: a 2:42, unos 1,66 millones. Debajo, en mono, `desde que empezó este pitch · ritmo 2024 · Fortinet`. |
| z2 | 0 / 0.7 / ∞ | En "no van a encontrar nada" entra una línea a 56 px en `foreground`: `Copias encontradas: 0`. El HUD `DOCUMENTOS COPIADOS · 0` baja y se funde con ella. |
| z3 | 0.2 / 1.6 / ∞ | El círculo marino `#242B57` crece desde el glifo y se vuelve el lockup blanco con *"Verificar sin copiar."*. **El contador sigue corriendo**, chico, bajo el logo, durante todo el Q&A. Que siga subiendo es la idea. |

**Ideas:**
- **A. El contador vivo** con su valor real.
- **B. Congelarlo en la proyección de 3:00** (`1,849,320`) con la etiqueta "al terminar estos 3 minutos".
- **C. Dos números lado a lado,** `1,7xx,xxx` y `0`, sin palabras.
- **Elijo A**, con la voz del §8-1. B muestra un número que todavía no ocurrió, y C se queda sin la frase que lo explica.

---

## 4. Hilo conductor: dos contadores que nunca se apagan

| tramo | `INTENTOS` (derecha) | `DOCUMENTOS COPIADOS` (izquierda) |
|---|---|---|
| S0 | protagonista, 220 px, 60 fps | — |
| S1–S3 | esquina, 56 px, 45 %, 1 Hz | nace `COPIAS · ¿?` |
| S3 → S4 | igual | el `0` de la columna ARCO viaja y reemplaza al `¿?` |
| S5–S6 | a la derecha del `KpiStrip`, a 1 Hz | es el primer número del `KpiStrip`. Late en cada "sí" y **no cambia nunca** |
| S7–S8 | esquina | se queda en 0 |
| S9 | vuelve al centro con su valor real y sigue después del logo | se funde con `Copias encontradas: 0` |

**Regla:** los dos usan el mismo reloj de pared (`startedAt`, que se comparte por `BroadcastChannel`). Si el presentador regresa un beat, ningún contador retrocede.

**Valores esperados** en cada punto, con t contado desde el clic y a 10,246/s:

| momento | valor |
|---|---|
| fin de S0, 0:10 | 102 mil |
| inicio de la demo, 1:14 | 758 mil |
| fin de la demo, 1:58 | 1.21 M |
| cierre, 2:40 | 1.64 M |
| 3:00 | 1.84 M |

---

## 5. Plan de fallo

**Si el presentador se adelanta:**
- Nada se rompe: cada cifra entra con su clic.
- La única frase atada al reloj es la del cierre. "Más de un millón y medio" es verdad desde t = 146 s (2:26), así que aguanta adelantarse 14 s.
- La vista de presentador avisa si el clic de z1 llega antes de 2:26 y cambia la nota a "más de un millón".

**Si se atrasa:** esto se recorta, en orden.

| orden | recorte | ahorra | qué se pierde |
|---|---|---|---|
| 1 | S4 p2 (la analogía de la terminal) | 8 s | la metáfora; los "sí" se quedan |
| 2 | S6 e1 (los chips de artículos; el clic va directo) | 4 s | se dicen, no se ven |
| 3 | S2 entera (el 12.6 se dice sobre S3) | 6 s | la barra contra barra |
| 4 | S8 j3 (la barra de 90 días) | 4 s | se dice, no se ve |

La tecla `S` salta el siguiente beat recortable.

**Si algo no carga:**
- Todo es local y los datos de la demo son fijos.
- Si una escena UI port no monta, `Esc` lleva a `/panel/demo?paso=N`.
- Si muere la laptop: video de respaldo de 180 s, grabado con el mismo motor en modo headless.
- **Para los contadores** el video usa un reloj simulado, y la etiqueta cambia a `REPRODUCCIÓN`. Un número que "corre en vivo" pero viene grabado es lo primero que nota un auditor.

**Si el proyector lava los negros:** las cifras van en `foreground` sobre `#0A0A0B`, y el azul `#5B95C5` tiene que pasar 4.5:1 sobre ese fondo. Se lleva `?sala=clara`, la variante clara de todos los colores de estado.

---

## 6. Vista de presentador

- **Arriba:**
  - Cuenta atrás de 3:00 a 120 px y el desfase contra el plan (`+4 s` / `−2 s`).
  - El **valor vivo del contador**, con la frase de cierre que toca ahora: `≥ 1.5 M → "más de un millón y medio"`, o `< 1.5 M → "más de un millón"`.
  - La última tecla recibida.
- **Centro:**
  - La nota del beat en 44 px.
  - Junto a cada cifra, el exacto y el redondeo hablado: `12.6 · decir "casi 13"`, `2.76 · decir "casi 3"`, `21.3 % · decir "más de 1 de cada 5"`.
  - La vista previa del siguiente beat.
- **Abajo:**
  - Una franja con los 33 beats, proporcionales a su duración. Los recortables van con trama, y la marca de 2:26 señala desde cuándo es verdad la frase de cierre.
  - **Respuestas del Q&A por cifra**, una línea cada una: 60 % reconocimiento, tasa 2025, 258 global, X-Road (§8-3).

---

## 7. Lista de construcción (por valor/costo)

1. **`LiveCounter`** (nuevo, en `components/motion/`):
   - Reloj de pared, `es-MX`, caja reservada de 9 caracteres alineada a la derecha.
   - Modos `hero` (60 fps) y `hud` (1 Hz).
   - Se acopla a la esquina y regresa al centro con un `layoutId` de motion.
2. **Prop `decimals` en `CountUp`** (`components/motion/count-up.tsx`). **Hoy usa `Math.round`: pintaría `13` en vez de 12.6, y `3` en vez de 2.76.** Sin esto no se puede construir S2 ni S7.
   - `NumberTicker` (`components/magic/number-ticker.tsx`) tampoco sirve tal cual: formatea en `en-US`, trae `text-black` fijo y se dispara al entrar en pantalla, no con `progress`.
3. **`StatHero`**: cifra, etiqueta y fuente, controlado por `progress`. Lo usan S0, S2, S7, S8 y S9.
4. **`KpiStrip` en variante de escenario** (`components/panel/red/kpi-strip.tsx`), con rótulos cortos. Es la columna izquierda del hilo.
5. **Controlador títere** f(beat, p) con la forma de `VerifyController` (`components/panel/verificar/use-verify.ts`).
6. **Exportar `Diorama`** de `components/acceso/mapa/mapa.tsx:110` con `t` controlado y un filtro de 4 sedes (`sedes.ts`).
7. **Almacén de bitácora simulado** sembrado con `HubEvent` y `tx_id` fijos, para `ChainRibbon` y `EvidencePanel`.
8. **`BarPair`** (S2) y **`UnitColumns`** (S8): SVG simples, sin ejes.
9. **Cursor fantasma** que entra desde el borde, y la envoltura de escala 1.75–1.9 que oculta el texto de menos de 26 px.
10. **Datos:** `pitch-stats.ts` con `LIVE_ATTACK_RATE_PER_SEC = 10246` (o 10274, §8-2). Hay que quitar el sublabel de corrupción de `qro-tramites`: el bloque de `pitch-analytics` §2 lo trae, y está prohibido.

---

## 8. Choques con el guion y corrección mínima para Perea

1. **El guion v4 no cabe en 3:00.**
   - Dice "~395 palabras", pero el texto de voz tiene **476**. A 2.5 palabras/s, más las pausas, dura **unos 200 s**.
   - El call-back "En los tres minutos…" caería en 3:03.
   - **Corrección:** el recorte que usa esta partición (389 palabras, unos 173 s a 2.4 palabras/s). Quita:
     - "reflejo de nuestra actividad económica"
     - "operadas por equipos de TI de tres personas" (no tiene fuente)
     - el nombre largo de ARCO, que ya está en pantalla
     - "reduciendo semanas de auditoría a segundos" (no tiene fuente)
     - "un conector ligero… que el estado ya paga"
2. **La tasa del contador.**
   - `pitch-analytics` dice "exacta sobre 365 días", pero **2024 fue bisiesto**: con 366 días son **10,246/s**, no 10,274.
   - Cambia menos de 0.3 % y ninguna frase se cae: en 5 s salen 51,229.
   - **Corrección:** usar 10,246, o decir "≈ 10 mil por segundo".
3. **Riesgo alto en el Q&A: la tasa de 2025 es 4 veces menor.**
   - 40,600 M en el 1.er semestre de 2025 da **unos 2,596/s**. Si un juez lo sabe, "el contador está inflado".
   - **Defensa:** en pantalla siempre va "ritmo 2024", y la respuesta lista es "en 2025 bajó a ~2,600 por segundo; aun así son más de 13 mil en cinco segundos".
   - Además, ~60 % son escaneos de reconocimiento, y por eso siempre se dice "intentos".
4. **El `9.5` nacional no está verificado.** La verificación dice "no encontré el promedio nacional 2025". **Corrección:** que Perea lo confirme en el PDF de la ENCIG 2025. Si no aparece, la barra nacional se quita.
5. **Redondeos hablados contra pantalla:**

   | se dice | en pantalla | ¿cuadra? | se cambia a |
   |---|---|---|---|
   | "más de 50 mil" | 51,229 a los 5 s | sí | sin cambio, con la marca `5 s` |
   | "~13 trámites" | 12.6 | sí | "casi 13" |
   | "~3 millones de dólares" | USD 2.76 M | infla 8.7 % frente a Finanzas | **"casi 3 millones"** |
   | "~1 de cada 5" | 21.3 % | se queda corto | **"más de 1 de cada 5"** (como en `pitch-analytics`) |
   | "**casi 2 millones** en los tres minutos" | el contador real marca 1.64–1.72 M cuando se dice (2:40–2:48) | **no cuadra** | **"En lo que va de este pitch, más de un millón y medio"** (verdad desde 2:26) |

6. **Las tarjetas de 2:10–2:35 son cifras mudas.**
   - `258 días` (global, no LATAM) y `60 %` no se dicen. El badge X-Road `>1,345` tampoco se dice en 2:35–3:00.
   - **Corrección:** fuera de pantalla y al Q&A. Si se queda el 258, que diga "global".
   - Tampoco se compara el 258 con "lo detectamos": IBM mide identificar y contener una brecha, y lo nuestro es detectar una alteración.
7. **Orden de 2:10–2:35:** la voz dice "con un clic" antes que "~3 millones", pero el visual del v4 pone las tarjetas antes del clic. **Corrección:** primero la evidencia y después la cifra, como en S6 → S7.
8. **"Predial" es municipal**, y está en el código y en la semilla (`data/seed.py:55-56`, `common/schemas.py:15` `adeudo_predial`, `demo-stage.tsx:44`).
   - **Corrección:** decir "si esta persona tiene adeudos fiscales estatales" y mostrar "¿Tiene adeudos?".
   - Renombrar el predicado toca `schemas.py`, así que se avisa a su dueño. Mientras tanto, solo cambia la etiqueta visible (`labels.ts`).
9. **"Ningún dato salió de Finanzas":** es cierto, pero la consulta con la CURP sellada sí llegó y la rechazó Finanzas (`node/app.py:313-325`, `:163-165`, `POLICY_NO_PURPOSE`, antes de abrir el padrón). **Corrección:** "Finanzas recibió la pregunta, la rechazó y no entregó nada."
10. **"Estas son cuatro dependencias corriendo en nuestras laptops":** con la demo por guion, esto es falso. **Corrección:** "Así se ve entre cuatro dependencias, sin internet". O construir los endpoints de tamper, verificación y reset para poder decir "en vivo" (decisión 2).
11. **"La bitácora de la otra dependencia no coincide y lo detectamos al instante":**
    - Con el hub real, la conciliación devuelve `[]`; solo funciona en la simulación.
    - "Al instante" depende de que alguien corra la verificación.
    - **Corrección:** quitar "al instante" y mostrar la etiqueta "Simulación".
12. **"Documentos copiados: cero"** está bien. Nunca decir ni mostrar "cero datos personales": el sí/no también es dato personal. La bitácora no guarda el sí/no (`common/audit.py:3`), así que **no se dibuja el valor en las filas de la bitácora**.
13. **"El custodio co-firma"** viene en el gancho de `pitch-analytics` Beat 4. Si llega a pantalla, es falso: firman `sti` y `dpo_sejuve` (`config/global_config.yaml:84,87`), quórum 2 de 3 (`registry/trust.py:116`). Queda fuera de pantalla.
14. **"`evidencia.zip`":** el nombre real es `evidencia_AAAA-MM-DD.zip` y trae 8 de 9 archivos (`pentest_report` no incluido). En pantalla va el nombre real y `8 de 9`.
15. **"Vive en Querétaro":** lo que confirma la CEA es una cuenta de agua activa, y San Juan del Río (JAPAM) cae a revisión manual. En la voz se queda; en pantalla dice "cuenta de agua activa en Qro".
16. **El `21.3 %` y los `~504 mil`:** la fuente es CIJ, no INEGI, y la verificación los marca sin verificar. **Corrección:** en pantalla "más de 1 de cada 5" con la fuente CIJ. El 504 mil no se muestra hasta confirmarlo en el tabulado.

---

## 9. Las 3 decisiones que Felipe tiene que tomar para arrancar

1. **¿El contador vivo es la columna del pitch?** La propuesta:
   - arranca en el primer clic;
   - vive en la esquina a 1 Hz durante todo el pitch, incluida la demo;
   - usa la tasa 2024 (10,246/s) con la etiqueta "ritmo 2024";
   - cierra con "más de un millón y medio", lo que implica pedirle a Perea que cambie "casi 2 millones".

   La otra opción es usarlo solo en el gancho y en el cierre, sin esquina.
2. **¿Demo por guion o en vivo?** La propuesta es por guion, con la etiqueta "Simulación · componentes reales del panel" y la frase "Así se ve…". Para decir "en vivo" antes hay que construir los endpoints de tamper, verificación, reset y salud.
3. **¿Recorte del guion y retiro de las cifras mudas?** Pedirle a Perea el texto de 389 palabras, los cambios de redondeo del §8-5 y sacar de pantalla `258 días`, `60 %`, `X-Road`, `504 mil` y, si no se confirma, el `9.5`. Sin esto la partición no cae en 3:00 y la pantalla muestra números que nadie dice.
