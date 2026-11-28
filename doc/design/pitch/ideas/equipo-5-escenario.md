# Pitch ARCO · Equipo 5 · A prueba de escenario

Ideación, 27-nov-2026. Equipo: líder (integración y decisiones) más dos compañeros que alcanzaron a correr: datos y UI port (este leyó el código real de `arco-wt/e2-panel` y `node/`). Los papeles de ritmo y de abogado del diablo los hizo el líder, porque la herramienta llegó a su límite de agentes simultáneos. Fuentes: el guion v4 (`origin/main:doc/pitch.md`), `pitch-analytics` v3, su verificación, `doc/pitch-research.md`, `doc/design/pitch/DISENO.md` y el código de `web/src/components/{panel,acceso,mis-datos,motion,magic}`.

## 1. Tesis

1. Un pitch en vivo se gana no fallando. Por eso son **7 escenas grandes**, cada una con **un solo gesto por beat** (el siguiente del clicker) y un **estado de reposo** que se puede dejar en pantalla un minuto sin que se vea raro: nada de bucles y todo en p = 1.
2. **Ninguna escena depende del hub.** Las UI reales se montan con controladores guionados, en modo determinista y con la etiqueta honesta *Simulación · datos sintéticos*. El sistema vivo se enseña en el Q&A, desde la otra laptop.
3. Slide o UI se decide por riesgo. Si la UI no tiene nada que salga mal con datos por props, se porta (Verificar, Finanzas, Integridad, Evidencia). Si lo que hay que mostrar es una cifra, va como slide.
4. **Caer en 3:00 aunque se vaya 15 s tarde.** El plan termina en 2:50. Cada escena tiene un beat marcado como recortable y la vista de presentador dice cuál cortar.
5. **Hallazgo que manda sobre todo lo demás: el guion v4 tiene 476 palabras, no ~395.** A 2.4 palabras/s son 198 s de voz, más 2 s de silencio, la pausa de 1.5 s y los clics: unos **3:25**. La partición sola no lo arregla: hace falta una versión de escenario de unas 365 palabras (§8, C1).

## 2. Tabla maestra

Cada ventana es plan contra reloj. La suma es 2:50 de plan + 0:10 de colchón = 3:00. Presupuesto de voz: 2.3 palabras/s.

| id | Ventana | Tipo | Qué se ve | Voz (cita corta) | Avance | Beats |
|---|---|---|---|---|---|---|
| S1 `contador` | 0:00–0:20 | SLIDE DE DATOS | Número gigante que corre; luego un PDF que se copia en 4 carpetas | "En los cinco segundos que llevo aquí parado…" | clic por beat | 3 (b0 pre-roll) |
| S2 `problema` | 0:20–0:42 | SLIDE DE DATOS | **12.6** · 1.er lugar nacional → "Un solo fallo: copiar para verificar." | "Querétaro es primer lugar nacional…" | clic | 3 |
| S3 `terminal` | 0:42–1:00 | HÍBRIDA (diagrama) | Tarjeta → terminal → banco se convierte en CURP → SEJUVE → Registro Civil, "sí · firmado" | "Funciona como una terminal bancaria…" | clic | 2 |
| S4 `consulta` | 1:00–1:30 | UI PORT | Mapa de 4 sedes, luego Verificar: folio, dos sí firmados en verde | "La funcionaria de SEJUVE captura el folio…" | clic | 4 |
| S5 `bloqueo` | 1:30–2:00 | UI PORT (mapa + `AttackPane` + Integridad) | Cerca roja en Finanzas; un eslabón borrado; la conciliación no cuadra | "…Bloqueado: SEJUVE no tiene fundamento legal…" | clic | 4 |
| S6 `valor` | 2:00–2:22 | HÍBRIDA (UI Evidencia + cifra) | `evidencia.zip` se arma; luego **USD 2.76M** | "…genera evidencia exportable con un clic…" | clic | 2 |
| S7 `cierre` | 2:22–2:50 | SLIDE DE DATOS | "1 de cada 5" · piloto 90 días → el contador regresa → logo | "En los tres minutos de este pitch…" | clic | 3 |
| — colchón | 2:50–3:00 | — | El reposo de S7 (logo con el contador congelado) | — | — | — |

Total: 7 escenas, 21 beats de clic. El reposo de S7 es también la pantalla del Q&A.

## 3. Fichas por escena

Notación por beat: **auto** = la animación corre sola al entrar al beat; **hold** = se queda quieta en p = 1 hasta el siguiente clic. Todos los beats terminan en hold: el clicker es lo único que avanza.

### S1 · `contador` (SLIDE DE DATOS) · 0:00–0:20

**Beats**
- **b0 (pre-roll, no cuenta):** fondo negro con un "0" de 240 px y la etiqueta. El reloj no corre. Es el reposo mientras el jurado se acomoda.
- **b1 (clic, auto 0.4 s y luego hold):** arranca `startedAt`. El número corre en vivo y lo demás queda quieto. Los 2 s de silencio de la pausa Rosling se hacen aquí. La vista de presentador enciende **"ya pasó 50 mil"** a t = 4.9 s: desde ese momento "más de 50 mil" es verdad.
- **b2 (clic, auto 2.2 s y luego hold):** el número se encoge y sube a la esquina superior derecha (48 px). Sigue corriendo ahí, cuantizado a 2 fps para no distraer. Un PDF `inscripcion.pdf` entra al centro y se copia en 4 carpetas: SEJUVE, Registro Civil, CEA y Finanzas. Encima, el titular **"¿Cuántas copias tiene el estado?"**. Reposo: las 4 carpetas quietas y la pregunta. "Nadie lo sabe" lo dice la voz; no se escribe.

**Datos**
- `floor(t × 10,246)`. Es 324 mil millones de intentos (Fortinet FortiGuard 2024) entre los segundos de 2024, que fue bisiesto (§8, C5).
- Etiqueta de 48 px: "intentos de ciberataque en México desde que empezó este pitch".
- Fuente de 24 px: "Estimado al ritmo de 2024 · 324 mil millones ÷ segundos del año · Fortinet FortiGuard Labs".
- No se muestra: "ataques", el 40,600 M del primer semestre de 2025, rojo, glitch, mapas de hackers.

**Ideas**
- A: número gigante solo, sobre negro.
- B: el número escrito como renglón de bitácora (`INTENTOS · 51,230`) en mono, ya con el idioma del producto.
- C: un segundo de muestra (10,246) que se repite.
- **Elijo A.** Es la que más se lee desde el fondo y aguanta cualquier silencio. C es justo el bucle que el lente prohíbe.

**Transición a S2:** las 4 carpetas se apilan en una sola columna, que se vuelve la barra de la cifra 12.6.

### S2 · `problema` (SLIDE DE DATOS) · 0:20–0:42

**Beats**
- **b1 (clic, auto 0.8 s y luego hold):** **12.6** a 200 px. Sube de 12.0 a 12.6, nunca desde 0. Etiqueta "trámites por persona al año en Querétaro", insignia "1.er lugar nacional", y debajo una fila de 13 hojas de 40 px con la última a medias.
- **b2 (clic, recortable):** tres líneas de 64 px entran a la vez: "Copias vulnerables · Trámites lentos · Miedo legal".
- **b3 (clic, auto 0.9 s y luego hold):** las tres se funden en una sola de 104 px: **"Un solo fallo: copiar para verificar."**, con "copiar" en el acento `#5B95C5`. Es el reposo.

**Datos**
- 12.6, INEGI ENCIG 2025 (mayo 2026). Población de 18 años y más en ciudades de 100 mil habitantes o más.
- No se muestra: el 9.5 nacional ni el +32.6 % (la verificación no encontró el promedio de 2025), la corrupción (§4 de higiene), ni "TI de tres personas" (no tiene fuente; solo se dice si Perea la consigue).
- `CountUp` redondea a entero y mostraría "13". Hay que usar `NumberTicker` con `decimalPlaces = 1`, controlado por `p` y no por `useInView`.

**Ideas**
- A: cifra más insignia más hojas.
- B: ranking de 32 estados en barras. Se descarta porque no hay 32 valores verificados.
- C: las 4 carpetas de S1 se llenan de 12.6 hojas cada una.
- **Elijo A.** Es una sola idea, y si hay que recortar, b2 se brinca sin que se note.

**Transición a S3:** la palabra "copiar" se tacha y, en su lugar, una tarjeta baja a la línea de suelo y se vuelve la tarjeta bancaria de S3.

### S3 · `terminal` (HÍBRIDA: diagrama, no UI) · 0:42–1:00

**Beats**
- **b1 (clic, auto 1.6 s y luego hold):** tarjeta → terminal → banco en línea plana. Del banco regresa "APROBADO" en verde: es la metáfora de la respuesta firmada, el único verde fuera de la demo.
- **b2 (clic, auto 1.4 s y luego hold):** los objetos se transforman en el mismo lugar. La tarjeta se vuelve "CURP XX…", la terminal "SEJUVE" y el banco "Registro Civil". Sobre la flecha aparece "fundamento legal" y "APROBADO" se vuelve "sí · firmado". Reposo: el diagrama ya traducido y la línea de 48 px **"El documento nunca sale de su dueño."**

**No se muestra:** "cero datos guardados" (es falso: el sí/no y la bitácora se guardan), logos de bancos, candados.

**Ideas**
- A: transformación en el mismo lugar.
- B: pantalla dividida, comercio contra SEJUVE.
- C: el ticket de la terminal se imprime y se vuelve el comprobante real de Verificar.
- **Elijo A.** Un objeto que cambia de nombre se entiende más rápido que dos columnas. C queda como transición si sobra tiempo de construcción.

**Transición a S4:** la flecha SEJUVE → Registro Civil se curva en arco y "aterriza" en el mapa: los tres nodos del diagrama se vuelven las sedes del mapa.

### S4 · `consulta` (UI PORT) · 1:00–1:30

**Componentes reales**
- `Diorama` de `web/src/components/acceso/mapa/mapa.tsx:110` (hay que exportarlo), movido por `t` desde `guion.ts`. Es función pura de `t` y no usa red.
- `VerifyForm` y `VerifyResult` de `components/panel/verificar/verify-view.tsx`, con un `ScriptedVerifyController` que implementa la interfaz `VerifyController` (`use-verify.ts:50-72`). No hace fetch y su estado se deriva de `p`.

**Estado inicial:** mapa del estado completo y, arriba al centro, la barra fija **"0 documentos recibidos por SEJUVE"**. Ese es el texto real de la UI (`kpi-strip.tsx:45`, mapa): voz y pantalla dicen lo mismo.

**Beats**
- **b1 (clic, auto 3.8 s y luego hold):** la cámara entra a la zona de las sedes, t de 0 a 4.4 en el mapa. Solo se ven las 4 dependencias; DIF, AMEQ y USEBEQ se filtran (`sedes.ts:32-34`). Etiqueta pequeña arriba a la izquierda: *Simulación · 4 nodos · sin internet*.
- **b2 (clic, auto 2.6 s y luego hold):** el mapa se corre a la izquierda al 35 % y entra el formulario de Verificar, con la cámara a ×1.8 sobre una columna. Se teclean el folio `SEJ-2026-0a1b2c3d4e5f` y la CURP `XXAA050312HQTXXXA1` a 25 ms por carácter. El cursor fantasma entra desde el borde derecho y se detiene junto a "Verificar", sin taparlo.
- **b3 (clic, auto 1.2 s y luego hold):** el botón se presiona (estado `pressing`, `:197`). `StepTrack` avanza Sellada → Enviada → Firmada por renglón (`:217-246`), Registro Civil y CEA desfasados 0.16 s. En el mapa, dos arcos salen de SEJUVE. La CURP se enmascara sola después de la respuesta (`use-verify.ts:139`); se deja visible porque es buen detalle de cámara.
- **b4 (clic, auto 0.8 s y luego hold):** llegan "Confirmado por Registro Civil" y "Confirmado por CEA" en verde, con el resumen "Requisitos de edad y residencia confirmados". La barra superior hace un pulso y sigue en **0**. Es el reposo.

**Qué se oculta:** `Quota`, "Generar folio", los sellos `font-mono text-xs`, el JWS y el `Sheet` del comprobante. El `Sheet` sale en un portal fuera del lienzo escalado, así que en el pitch no se abre.

**Riesgo:** sin red no hay nada que falle. Lo único que puede salir mal es que la tienda global lea `?fuente=hub` desde `sessionStorage` (`source.ts:31-37`). Por eso `/pitch` fuerza `mock` y lo ignora.

**Ideas**
- A: mapa más Verificar en la misma escena, con la cámara compartida.
- B: solo Verificar, a pantalla completa, sin mapa.
- C: la "partitura" de `/panel/red` (red de metadatos) con los eventos guionados.
- **Elijo A.** El mapa da el "dónde" y Verificar el "qué", y cada beat queda quieto por su cuenta. C es demasiado densa para el fondo de la sala.

**Transición a S5:** el formulario se repliega a una ficha de 40 % y la cámara regresa al mapa, ya en t = 15.8, la consulta a Finanzas.

### S5 · `bloqueo` (UI PORT: mapa, `AttackPane` e Integridad) · 1:30–2:00

**Componentes reales**
- El mismo `Diorama`, de t = 15.8 a 19.1. La cerca roja sube hacia t = 16.5 (`mapa.tsx:166-172,209`).
- `AttackPane({a})` de `components/panel/demo/demo-stage.tsx:349`. Funciona por props y es determinista.
- `ChainRibbon` y la tabla de conciliación de `components/panel/integridad/integrity.tsx:64-198`, con el ledger simulado inyectado y el tráfico de fondo apagado (como `demo-stage.tsx:88`).

**Beats**
- **b1 (clic, auto 1.5 s y luego hold):** `AttackPane` en estado `listo`, con "Pregunta a: Finanzas · Finalidad: sin política". El cursor fantasma se acerca al botón.
- **b2 (clic, auto 1.8 s y luego hold):** el arco sale hacia Finanzas, choca con la cerca roja y cae. La banda roja **"Finanzas la rechazó: no hay fundamento legal"** se queda. Es el primer rojo del pitch. Se ocultan "Cliente alterado" y `POLICY_NO_PURPOSE`.
- **b3 (clic, auto 1.5 s y luego hold):** la cinta de 11 eslabones; uno pasa a contorno punteado, "borrada".
- **b4 (clic, auto 1.5 s de barrido y luego hold largo):** "Verificar cadena" barre la cinta, aparece "Falta un eslabón" y, en la conciliación, una fila en rojo: **"Finanzas sí lo tiene · SEJUVE ya no"**. Aquí va la pausa táctica de 1.5 s, y es el reposo.

**Verdad, no solo actuación:**
- La demo actual borra la última entrada (`ledger.ts:177-178`). Si es la última de la bitácora, la cadena no se rompe: lo detecta el testigo externo o la otra dependencia. Por eso la pantalla dice "falta un eslabón" y la voz cambia (§8, C9).
- Esta ruptura no existe en el modo hub: `reconcile()` devuelve `[]` (`ledger.ts:249`). Es una razón más para guionar.

**Ideas**
- A: mapa con cerca y luego la cinta de integridad, en la misma escena.
- B: dos cadenas paralelas unidas por hilos de `tx_id` (el planteamiento de DISENO §5, d6–d7), dibujadas a medida.
- C: el portal ciudadano mostrando el intento bloqueado ("Finanzas intentó consultar…").
- **Elijo A.** Se reusan componentes reales y no hay que construir nada. B lee mejor, pero es un componente nuevo; C se guarda para el Q&A de Paulina Samperio.

**Recortable:** b3 y b4 juntos (−9 s) si se va tarde. En ese caso la voz de la cadena se pasa al Q&A (§5).

**Transición a S6:** el eslabón rojo se cierra en un candado de sello y cae dentro de la caja `evidencia.zip`.

### S6 · `valor` (HÍBRIDA: UI Evidencia y cifra) · 2:00–2:22

**Beats**
- **b1 (clic, auto 2 s y luego hold):** `EvidencePanel` compacto de `components/panel/evidencia/evidence.tsx`. `StepLine` avanza: punto de control → verificar cadena → empacar con SHA-256. Luego caen en cascada los archivos con su control. Se ven nombres y control ISO, no los hashes. `pentest_report` aparece como "no incluido", tal cual (`:31,50,213`). **No se llama a `download()`.**
- **b2 (clic, auto 0.8 s y luego hold):** la caja se encoge a la izquierda y entra **USD 2.76M**, con la etiqueta "costo promedio de una brecha en Latinoamérica" y, en 40 px, "riesgo que se contiene, no ahorro". La cifra entra justo cuando la voz la dice.

**Datos y fuente:** IBM/Ponemon, Cost of a Data Breach 2024. Los 258 días y el 60 % se van al apéndice: tres cifras en 22 s no se leen, y la voz no las dice.

**Ideas**
- A: zip y luego una cifra.
- B: las tres tarjetas cinéticas del guion (2.76M · 258 · 60 %).
- C: "USD 2.76M" contra "0 licencias".
- **Elijo A.** Una idea por pantalla, y la cifra se ve en el momento en que se dice. B se lava en el proyector.

**Recortable:** b1 (−6 s). La cifra puede salir sin el zip, que vuelve en el Q&A.

**Transición a S7:** el "2.76M" se desvanece y el contador de la esquina (que siguió corriendo desde S1) se queda solo, esperando.

### S7 · `cierre` (SLIDE DE DATOS) · 2:22–2:50 (más colchón hasta 3:00)

**Beats**
- **b1 (clic, auto 0.8 s y luego hold, recortable −8 s):** **"1 de cada 5"** queretanos tiene entre 18 y 29 años, con cinco siluetas de 120 px, una en acento. Debajo, "Piloto 90 días · SEJUVE · Registro Civil · CEA · 1 programa".
- **b2 (clic, auto 1.2 s y luego hold):** el contador vuelve al centro a 240 px con el valor real (unos 1.74–1.80 M) y corre 2 s. La voz dice **"todos estos intentos"** y no un número, así no hay choque llegue cuando llegue.
- **b3 (clic, auto 1 s y luego hold infinito):** el número se congela al 40 % de opacidad, el fondo pasa a marino `#242B57` y entra el lockup **ARCO · Verificar sin copiar**. Es el reposo del Q&A.

**Datos**
- "1 de cada 5" (INEGI Censo 2020; el 21.3 % viene de CIJ y está sin verificar, así que va al apéndice).
- X-Road se va al apéndice: la voz no lo dice.
- Si `startedAt` se perdió, se usa el tiempo del plan (170 s → 1,741,820) con la etiqueta "estimado".

**Ideas**
- A: número vivo que se congela y logo.
- B: la ecuación fija "3:00 × 10,246".
- C: el contador junto a "copias nuevas con ARCO · 0".
- **Elijo A más la línea de C** en b3, en 40 px bajo el logo: cierra los dos hilos. B pierde lo vivo.

## 4. Hilo conductor

Son dos objetos, y ninguno parpadea.

1. **El contador de intentos.** Nace en S1, vive en la esquina superior derecha de S2 a S6 y regresa al centro en S7. Arriba de la esquina no hay etiqueta ni movimiento rápido: va a 2 fps y al 60 % de opacidad. **En S4 y S5 se oculta**, porque la demo no comparte la pantalla con un número que corre. Se calcula siempre de `startedAt`, nunca de un contador local, así que recargar o saltar no lo rompe.
2. **La barra "0 documentos recibidos por SEJUVE".** Aparece en S4 b1 y no se va hasta S7 b3, donde se vuelve la línea "copias nuevas con ARCO · 0". Es estática: solo hace un pulso en S4 b4.

## 5. Plan de fallo

### Tiempo

| Situación | Señal en la vista de presentador | Qué se corta |
|---|---|---|
| +5 s al entrar a S4 | amarillo | nada; se acorta el hold de S4 b4 hablando |
| +8 s | amarillo | S2 b2 (las tres líneas): se pasa directo a la línea fundida |
| +15 s | rojo | además S7 b1 ("1 de cada 5"): la voz del piloto se dice sobre S7 b2 |
| +30 s (emergencia) | rojo fijo | además S5 b3–b4 (la cadena) y S6 b1 (el zip). Quedan 15 beats; la cadena y la evidencia se ofrecen en el Q&A |
| −10 s (adelantado) | azul | no se agrega nada: se deja respirar la pausa de S5 b4 y el congelado de S7 b2 |

Los beats recortables tienen trama en la franja de la vista de presentador. Con `S` se salta el siguiente recortable y la animación de la escena entrante empieza ya en p = 1.

### Técnico

| Falla | Qué ve el público | Qué se hace |
|---|---|---|
| Clicker manda F5 o Esc | nada | se ignoran en el lienzo |
| Clicker manda `B` o `.` | negro | segunda pulsación regresa; está ensayado |
| El clicker muere | la escena en reposo | la vista muestra "última tecla hace N s". Se usa el clicker de repuesto o las flechas de la laptop |
| Navegador cerrado o recargado | 2 s en blanco | el hash `#bloqueo-3` devuelve al beat y `startedAt` sale de `sessionStorage` y `BroadcastChannel` (con try/catch) |
| El hub cae | nada | el deck no usa el hub |
| Fuentes | nada | el paquete `geist` es local; nunca `next/font/google` |
| La laptop se traba en una animación | escena a medias | **pánico 1:** tecla `Z`, modo estático. Todo se dibuja en p = 1, sin animaciones, y el clic sigue avanzando igual |
| La laptop muere | — | **pánico 2:** laptop de repuesto con el **video de respaldo** (grabado con `?headless`, mismos `hold` que el plan; dura 2:50 y se habla encima) o el **PDF de 21 páginas**, uno por beat en reposo. Sirve en cualquier computadora |
| Solo espejo (sin pantalla extendida) | se verían las notas | no se abre la vista en el lienzo. Reloj y guion van en el celular (página `/pitch/presentador?solo-reloj`, sin sincronía) o en papel |

### Mapa de teclas

| Tecla | Acción | ¿Clicker? |
|---|---|---|
| → · PageDown · espacio · Enter | siguiente beat | sí: es el **único gesto** de los 3 minutos |
| ← · PageUp | beat anterior (la escena se revierte sola) | sí |
| `B` · `.` | negro / regresar | sí, en algunos |
| F5 · Esc | ignorados | — |
| `S` | saltar el siguiente recortable | laptop |
| `Z` | modo estático (pánico 1) | laptop |
| `V` | video de respaldo desde el tiempo del plan (pánico 2) | laptop |
| `1`–`5` | apéndice de Q&A, una escena por juez | laptop |
| `0` | regresar al reposo final (S7 b3) | laptop |
| `O` · `P` · `F` | vista general · presentador · pantalla completa | laptop |

## 6. Vista de presentador (`/pitch/presentador`, en la laptop a 1.5 m)

- **Reloj:** cuenta atrás de 120 px en Geist Mono. A su lado, el **desfase contra el plan** de la tabla maestra:
  - verde, si es ≤ +3 s;
  - amarillo, de +4 a +10 s;
  - rojo, desde +11 s;
  - azul, si va adelantado.

  El rojo aquí es aviso de presentador, nunca del lienzo.
- **Hitos de control,** en grande al llegar a cada uno:
  - S2 a ≤ 0:22
  - S4 a ≤ 1:02
  - S5 a ≤ 1:32
  - S6 a ≤ 2:02
  - S7 a ≤ 2:24
- **Centro:** la nota del beat en 44 px (lo que se dice) y, a la derecha, la miniatura del siguiente beat en reposo con sus primeras 5 palabras.
- **Señales del gancho:** "ya pasó 50 mil" (S1). Al llegar a S7, el valor que va a marcar el contador.
- **Abajo:** franja con los 21 beats proporcionales al plan, el cabezal real contra el del plan y los recortables con trama.
- **Pánico:** tres botones grandes, *Estático*, *Video* y *Logo*. Debajo, la última tecla y hace cuánto.
- **Q&A:** botonera de los 5 jueces con su nombre.

## 7. Legibilidad en un proyector malo

| Elemento | Lienzo | Real a 1920×1080 | Real a 1366×768 (×0.711) |
|---|---|---|---|
| Cifra protagonista | 200 px (contador 240) | 200 / 240 | 142 / 171 |
| Titular | 104 | 104 | 74 |
| Etiqueta de cifra | **48** | 48 | 34 |
| Lectura secundaria y UI portada | **40** (mínimo para UI: 32) | 40 | 28 |
| Línea de fuente mono | **24** (DISENO decía 22) | 24 | 17 |

- **Mínimo absoluto: 24 px de lienzo.** Lo que el jurado tiene que leer va en ≥ 48. La UI portada se lleva a 32–40 con cámara ×1.6–2 sobre una sola columna; todo lo que es `text-xs` se oculta.
- **Contraste sobre `#0A0A0B`:**
  - blanco, unos 19:1;
  - `#5B95C5`, unos 6.2:1 (solo para cifras y palabras clave);
  - `#266FB6`, unos 3.8:1 (solo trazos);
  - marino sobre negro: nunca.

  Con la sala iluminada el negro se vuelve gris y todo baja a la mitad. Nada de jerarquía hecha con grises oscuros, y `muted` ≥ `#A3A3A3`.
- **Variante `?sala=clara`** para las 7 escenas: los componentes del panel ya tienen tema claro. Se prueba en el proyector real y se decide ahí.
- **Zona segura:** 120 px a los lados y 72 px arriba. **Nada crítico por debajo de y = 820**, porque las cabezas de las primeras filas tapan la parte baja; la línea de fuente puede bajar hasta y = 940.
- **Color y daltonismo:** verde y rojo **nunca son la única señal**. Al verde lo acompaña un check y la palabra "Confirmado"; al rojo, la palabra "rechazó" y la cerca como forma.
- **Sin ámbar.** El "esto, ahora" se marca con el acento azul o con el peso de la letra.

## 8. Apéndice de Q&A (teclas `1`–`5`)

Cada escena entra ya en reposo, sin animación de entrada, y se sale con `0`. Si el juez pide ver el producto real: *"Está corriendo en esta otra laptop"*, y se abre el panel, ya sin la presión del reloj.

| Tecla | Juez | Tipo | Qué se ve |
|---|---|---|---|
| `1` | Gustavo Leal · costo e incentivo | SLIDE | **"Sin partida nueva."** · "0 licencias · 0 nube · 1 conector de solo lectura en el Centro de Datos". Segundo clic: "Deja de responder por copias ajenas" + USD 2.76M (IBM 2024) como riesgo que se contiene. No se inventa un costo anual en pesos. |
| `2` | Lucero Durán · convenio y artículos | UI PORT (`politicas-view.tsx`, estático, riesgo cero) | Tarjeta `POL-SEJUVE-RC-001`. Beat 1: "SEJUVE → Registro Civil · ¿18–29 años? · recibe solo CURP". Beat 2: cámara al fundamento (`:14`). Beat 3: firmas "2 de 3 · válida", STI ✓ y DPO SEJUVE ✓. Beat 4 (SLIDE): línea de tiempo EIPD día −30 (art. 70) → piloto días 0–90. Se oculta la `Vigencia` con fecha fija (`:83`). |
| `3` | Paulina Samperio · evidencia y perfilamiento | UI PORT, 3 beats | (a) `EvidencePanel` completo, con cámara a `audit_log.jsonl`, `reconciliation.json` y `policy_snapshot.yaml`. (b) Portal `/mis-datos` con `EJEMPLOS.conBloqueo` (`TusConsultas`): "¿Quién consultó mis datos?" muestra la consulta de SEJUVE y el intento bloqueado de Finanzas. (c) `LimitScreen`, "límite de 30 consultas por hora… se avisó a tu supervisora", con un controlador guionado `failure: limite`. |
| `4` | Héctor Suárez · legacy y nodo caído | UI PORT (Verificar, guionado) | Registro Civil "Confirmado". CEA "Enviada" con spinner y luego, en gris, **"CEA no respondió en 5 s. Revisa el comprobante de domicilio."** + "Reintentar (usa otra consulta)". Resumen: "1 confirmado, 1 a revisión documental · no rechaza la solicitud" (`verify-view.tsx:336-343,388-391`, `use-verify.ts:42-46`). Segundo clic (SLIDE): "vista SQL de solo lectura → conector → nodo". |
| `5` | Diana Taboada · soporte del piloto | SLIDE | **"90 días · 1 programa · 3 dependencias · equipo del Centro de Datos que ya existe"**. De fondo, el `Diorama` congelado con las 3 sedes del piloto encendidas y Finanzas tenue. |
| `6` *(reserva)* | cualquiera · cifras | SLIDE | 258 días (IBM 2024) · 60 % factor humano (DBIR 2025) · X-Road >1,345 años laborales al año (e-Estonia), una cifra por clic. |

**Ojo con el 4:** en el modo hub de hoy, si un nodo cae se apagan **los dos** renglones (`node/app.py:300-310` consulta en serie sin `try`). La pantalla guionada muestra la conducta de la simulación. O se arregla el nodo, o en el Q&A se dice "así lo ve la operadora en la simulación".

## 9. Lista de construcción (por valor/costo)

1. **Motor** (`web/src/pitch/engine/`): beats que siempre terminan en hold, hash, `startedAt` en `sessionStorage` y canal, mapa de teclas (F5/Esc ignorados), `S`, `Z`, `1`–`5` y `0`. Es lo que hace a prueba de fallas a todo lo demás.
2. **Escenas de datos** S1, S2, S7 y el apéndice 1, 5 y 6: `KineticText`, más `NumberTicker` o `CountUp` con decimales y controlado por `p`. Son baratas y valen mucho.
3. **`ScriptedVerifyController`** (implementa `VerifyController`, `use-verify.ts:50-72`) y el montaje de `VerifyForm`/`VerifyResult` en el lienzo: S4 y el apéndice 4.
4. **Exportar `Diorama`** (`acceso/mapa/mapa.tsx:110`) con filtro de sedes por papel: S4, S5 y el apéndice 5.
5. **`AttackPane`** por props, con el texto "Finanzas la rechazó": S5.
6. **Ledger inyectado** con el tráfico apagado, para `ChainRibbon` y `EvidencePanel`: S5, S6 y el apéndice 3.
7. **Vista de presentador** con semáforo, hitos y pánico.
8. **Diagrama de la terminal** (S3, SVG nuevo).
9. **`?headless` + `seek`**, para el video de respaldo y el PDF de 21 páginas.
10. Forzar `mock` en `/pitch`, sin leer `sessionStorage` de la fuente.

## 10. Choques con el guion y corrección mínima para Perea

| # | Choque | Corrección mínima |
|---|---|---|
| C1 | **El guion mide 476 palabras, no ~395.** Por bloque: hook 63, problema 68, solución 76, demo 93, valor 74, viabilidad 102. A 2.4 palabras/s son unos 3:25. Solución (necesita 32 s en una ventana de 20) y viabilidad (42 s en 25) no caben. | Versión de escenario de unas **365 palabras**. Solución: quitar "Arquitectura de Resguardo y Consulta Oficial" y la frase de la terminal larga (−25). Viabilidad: quitar "encima de sus sistemas actuales y sin reescribir nada" y "para medir ahorro real en horas-hombre y cero copias" (−25). Valor: quitar "reduciendo semanas de auditoría a segundos" y "menos almacenamiento duplicado" (−15). Problema: quitar "reflejo de nuestra actividad económica" (−5). Hook: quitar "Una pregunta:" (−2). Hay que ensayarlo con reloj. |
| C2 | "predial" es impuesto municipal. Además está escrito en la UI y en el nodo (`demo-stage.tsx:44,356,363`, `ledger.ts:25`, `node/app.py:322`). | "…si esta persona tiene adeudos fiscales estatales" (opinión de cumplimiento, art. 57 Bis del CFE Qro). El port lleva el texto nuevo; el código se cambia después. |
| C3 | "ningún dato salió de Finanzas": es cierto, pero la consulta sí llega con la CURP sellada. Y la UI dice "Finanzas no la contestó" (`demo-stage.tsx:371`), que es falso: contesta con un rechazo firmado. | "**Finanzas la rechazó**: no hay fundamento. No salió ningún dato." |
| C4 | "cero datos personales" no se puede decir, y la nota visual dice "cero datos guardados". | "Documentos copiados: 0". En pantalla, "0 documentos recibidos por SEJUVE" (texto real). "El dato nunca sale" pasa a "**el documento** nunca sale". |
| C5 | El contador usa 10,274/s, pero 2024 fue bisiesto: 10,246/s. | Usar 10,246 y "÷ segundos de 2024" en la fuente, o dejar de llamar "exacta" a la cuenta. |
| C6 | "más de 50 mil en 5 s" solo es cierto a partir de t = 4.9 s. "Casi 2 millones" en 3 min: a 2:50 son 1.74 M. | Se queda "más de 50 mil", con la señal en la vista de presentador. Al cierre: "**todos estos** intentos", señalando la pantalla. |
| C7 | "~3 millones de dólares" contra 2.76 M en pantalla: +8.7 % ante el Secretario de Finanzas. | "**casi 2.8 millones** de dólares". |
| C8 | "el custodio co-firma" no ocurre: firman STI y el DPO de SEJUVE, y el DPO de Registro Civil aparece como "falta" (`politicas-view.tsx:15-19`, `evidence.tsx:46`). | "La política la firman 2 de 3: STI y la dependencia que pregunta." |
| C9 | "la cadena se rompe": la demo borra la última entrada, que la cadena sola no detecta; la detecta el testigo o la otra bitácora (`ledger.ts:177-178`, `integrity.tsx:161-162`). En el modo hub no hay conciliación (`ledger.ts:249`). | "Falta un eslabón, y la bitácora de Finanzas sí lo tiene: lo detectamos al instante." O que el guion agregue una entrada después antes de borrar. |
| C10 | La bitácora no guarda el sí/no, solo `assertion_hash` (`node/client.py:57-58`). El sí/no firmado queda en el **expediente** (`client.py:56`). | En el Q&A: "la bitácora guarda la huella; el sí/no firmado queda en el expediente del trámite". |
| C11 | Q&A de Samperio, "aserción firmada + bitácora… evidencia.zip": el zip no trae aserciones, `chain_verification.signature` es `null` y `pentest_report` no está incluido (`evidence.tsx:22-47`). | Quitar "aserción firmada" de la respuesta, o agregar las aserciones del expediente al paquete. |
| C12 | "folio único por ciudadano": el código hace lo contrario, ata cada folio a una sola persona (`node/expedientes.py:50-65`, FOLIO_SUBJECT_MISMATCH). | "**Un folio, una sola persona**: no sirve para sondear a otra." |
| C13 | "alertas de anomalías": son reglas fijas (`node/alerts.py:4`: RATE_LIMIT, POLICY_NO_PURPOSE, FOLIO_SUBJECT_MISMATCH). | "Alertas por intento bloqueado, por límite o por folio cruzado." |
| C14 | "la petición es idempotente": no lo es. Cada consulta lleva un `jti` nuevo y cobra cupo (`client.py:19`, `app.py:268`). En el modo hub, si un nodo cae se tumba la verificación entera (`app.py:300-310`). | "Si un nodo no contesta en 5 s, la operadora lo ve y pasa a revisión documental. El reintento es una consulta nueva y queda registrado." Y arreglar el nodo para que falle por custodio. |
| C15 | "rate limit por operador" es cierto (`node/ratelimit.py`), pero la UI de políticas dice "30/h por persona" (`politicas-view.tsx:70`), que se lee como "por ciudadano". | Cambiar la UI a "por operadora". |
| C16 | "artículos 19 y 33" en voz, contra "arts. 16, 63, 64" en la UI (`verify-view.tsx:31`) y "16 fr. II, 63, 64 fr. II, art. 60" en políticas. El art. 63 no está en `pitch-analytics`. | Perea fija un solo juego de artículos, y voz y UI muestran el mismo. Hay que verificar el art. 63. |
| C17 | "Estas son cuatro dependencias corriendo en nuestras laptops", sobre una escena guionada. | "**Así responde ARCO** con cuatro dependencias, sin internet", con la etiqueta *Simulación*. El sistema vivo se ofrece en el Q&A. |
| C18 | Q&A de Durán, "arrancar en 90 días" con la EIPD 30 días antes: son unos 120 días desde la firma. | "90 días de piloto, después de entregar la EIPD." |
| C19 | 9.5 nacional y +32.6 %: no verificados para 2025. Los 21.3 % y ~504 mil son de CIJ y están "por confirmar". | En pantalla solo "12.6 · 1.er lugar" y "1 de cada 5". |
| C20 | "no van a encontrar nada": el dato sigue en su dueño. | "…no van a encontrar **copias**." |
| C21 | "reduciendo semanas de auditoría a segundos" no tiene fuente, y "evidencia para ISO 27001" se puede oír como "cumple". | "Genera la evidencia para controles del Anexo A con un clic." |
| C22 | El comprobante en modo mock dice "simulada: sin firma real" (`verify-view.tsx:273-274`), contra "firmado criptográficamente". | No abrir el comprobante en el pitch. Si se abre, firmarlo en el navegador con el Ed25519 real de `cs/landing-3`. |
| C23 | El mapa trae 7 sedes (DIF, AMEQ, USEBEQ). Además, el folio del panel `SEJ-2026-…` no coincide con el del portal `JUV26-00412`. | Filtrar a las 4 dependencias y usar un solo formato de folio en todo el pitch. |
| C24 | DISENO usa ámbar (puntero, HUD); la marca dice sin ámbar. | Usar el acento `#5B95C5` y el peso tipográfico. |

## 11. Plan de ensayo cronometrado

| # | Corrida | Qué se mide | Criterio para pasar |
|---|---|---|---|
| 1 | Lectura en seco de la versión de unas 365 palabras, con cronómetro, sin pantalla | segundos por bloque contra la tabla maestra | total ≤ 2:45 |
| 2 | Con el deck y el teclado, ×3 | desfase en cada hito; beats donde se habla antes de que termine el auto | desfase ≤ ±5 s en todos los hitos |
| 3 | Con clicker, de pie, a 3 m | clics de más o de menos; si alguna tecla del clicker hace algo raro | 0 clics de más en 2 corridas seguidas |
| 4 | Con falla simulada: un compañero aprieta `Z` a media demo, recarga en S5, quita el clicker en S6 | tiempo para recuperarse | recuperarse en < 5 s sin salirse del guion |
| 5 | Atrasado a propósito (+15 s al entrar a S4) | que se corten S2 b2 y S7 b1 siguiendo el semáforo | terminar ≤ 3:00 |
| 6 | En el proyector real, o el peor disponible, a 1366×768 espejado | se lee la fuente de 24 px desde la última fila; oscuro contra `sala=clara` | todo legible, y el tema queda decidido |
| 7 | Q&A: cada compañero hace de un juez; teclas `1`–`5` | segundos desde la pregunta hasta la pantalla correcta | < 3 s por juez |

Listo es: dos corridas seguidas de la 2, una de la 4 y una de la 6 sin incidentes. El video de respaldo se graba **después** de la corrida 6, con los `hold` ya calibrados.

## 12. Las 3 decisiones para Felipe

1. **Demo guionada, determinista, con la etiqueta *Simulación*,** y el sistema vivo solo en el Q&A desde la otra laptop. Esto deja atrás el modo `vivo` con compuertas de DISENO §4. Si se elige, la frase C17 tiene que cambiar.
2. **Pedir a Perea la versión de escenario de unas 365 palabras** (C1) antes de calibrar un solo `hold`. Sin ella, ninguna partición cae en 3:00.
3. **Componentes reales con controladores guionados** (`ScriptedVerifyController`, `Diorama` exportado, ledger inyectado), o redibujar a medida en versión escenario. Lo primero es más fiel y más barato; lo segundo, más legible. Mi propuesta es lo primero, con cámara ×1.6–2 y todo el `text-xs` oculto.
