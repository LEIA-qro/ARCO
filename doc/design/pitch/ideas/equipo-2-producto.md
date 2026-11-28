# Equipo 2 · El producto lleva el pitch

Ideación, 27-nov-2026. Lente: el pitch se cuenta casi todo con producto real actuado en el lienzo de 1920×1080. Solo hay una slide de datos y tres cifras externas visibles.

- **Fuentes leídas:** el BRIEF común, `origin/main:doc/pitch.md` (v4), `pitch-analytics*.md`, `doc/pitch-research.md`, `doc/design/pitch/DISENO.md` y el código real de `arco-wt/e2-panel/web/src` y de `arco-wt/l1…l5`.
- **Cómo se hizo:** tres compañeros (UI port A, UI port B y ritmo). El cuarto (abogado del diablo) no arrancó por el límite de agentes en paralelo y el líder hizo ese papel contra el backend en `origin/main`.
- **Rutas:** las rutas de componentes son relativas a `web/src/`.

---

## 1. Tesis de la partición

1. **Un solo mundo de principio a fin: el mapa del login.** El `Diorama` de `components/acceso/mapa/mapa.tsx` sale de una sola variable `t` (mismo `t`, mismo cuadro), así que ya es un actor de guion. El hook pone las copias sobre las sedes, la solución traza el arco, la demo lo comparte con Verificar y el cierre vuelve a él.
2. **El producto muestra sus propias cifras:** la franja `KpiStrip` (`0` documentos recibidos, `2` sí/no firmados, `1` bloqueada, `1` alteración) acompaña de S4 a S7. Las cifras de afuera (contador Fortinet, `12.6`, `USD 2.76M`) van en una capa del lienzo con su fuente y nunca dentro de un componente, para que no parezca que ARCO las midió.
3. **Demo actuada y determinista**, con los componentes reales y un controlador falso. Así se puede retroceder, sale igual cada vez y no depende de la red. El clic del presentador dispara cada acción. El producto con clics en vivo va al Q&A.
4. **Con este jurado gana por dos razones.** Finanzas ve un trámite que funciona, no una arquitectura. TI ve los textos y códigos reales de la UI (`POLICY_NO_PURPOSE`, "Ruptura en seq 24", "2 de 3"), comprobables después en el panel.
5. **El precio es honestidad visible.** Hay un rótulo fijo, "Interfaz real · datos de prueba", y la voz cambia de "corriendo en vivo" a "la pantalla real".

## 2. Tabla maestra

El guion corto está en §8, choque 1.

| id | ventana | tipo | qué se ve | voz (cita corta) | avance | beats |
|---|---|---|---|---|---|---|
| S1 hook | 0:00–0:27 | HÍBRIDA | el mapa del estado en penumbra, el contador vivo en la capa del lienzo y un PDF que se clona en 4 copias, cada una sobre su sede | "…más de 50 mil intentos…" / "¿cuántas copias…? Nadie lo sabe." | clic ×4 y 1 auto (sello 5 s) | 4 |
| S2 problema | 0:27–0:51 | SLIDE DE DATOS | `12.6` gigante, luego "copiar para verificar" | "primer lugar nacional: casi 13 trámites…" | clic ×4 | 4 |
| S3 solución | 0:51–1:17 | UI PORT | el mismo mapa: la cámara entra a la capital y el arco SEJUVE→Registro Civil regresa con un "sí" sellado | "…le pregunta a quien tiene el dato… y recibe un 'sí' firmado." | clic ×3 y 2 auto | 5 |
| S4 verificar | 1:17–1:36 | UI PORT | pantalla partida: `VerifyForm`/`VerifyResult` reales a la izquierda y el mapa a la derecha; llegan dos "sí" y la KPI marca `0` | "La funcionaria… captura el folio… Documentos recibidos: cero." | clic ×2 y 1 auto | 3 |
| S5 bloqueo | 1:36–1:51 | UI PORT | `AttackPane` real y la cerca roja sobre Finanzas en el mapa | "…tiene adeudos fiscales… Bloqueado…" | clic ×1 y 1 auto | 2 |
| S6 integridad | 1:51–2:03 | UI PORT | bitácora → `DELETE` → `IntegrityPanel`: eslabón partido y la conciliación "Ya no la tiene" | "¿Y si alguien borra ese registro?… lo detectamos." | clic ×1 y 1 auto | 2 |
| S7 valor | 2:03–2:26 | HÍBRIDA | `EvidencePanel` real arma el paquete; después `USD $2.76M` en la capa del lienzo | "…evidencia para ISO 27001, con un botón… casi 3 millones…" | clic ×2 y 1 auto | 3 |
| S8 cierre | 2:26–3:00 | HÍBRIDA | el mapa con el piloto (3 sedes) → el contador vuelve → `Contraste` "suponer que roban el servidor" → lockup | "Proponemos un piloto de 90 días… no van a encontrar ni una copia… ARCO: verificar sin copiar." | clic ×4 | 4 |

- **Totales:** 27 beats, 172.7 s planeados y 7.3 s de holgura.
- **Proporción:** 5 escenas UI PORT o HÍBRIDAS con producto (S1, S3–S8), unos 150 s, contra una sola slide pura (S2, 24 s).

### Candidatos que no entran en los 3 minutos (y por qué)

| Candidato | Veredicto |
|---|---|
| Formulario del login ("Entrar a ARCO", selector de rol) | **Fuera.** Del login solo se usa el mapa. El formulario no dice nada y anticiparía la marca antes del nombre (S3). |
| Portal ciudadano `/mis-datos` (`TusConsultas`) | **Fuera del pitch, beat oculto para el Q&A.** El guion v4 no lo menciona; meterlo cuesta unos 6 s de voz y obliga a dejar visible el rótulo "Demostración con datos de ejemplo. El servicio real aún no está conectado." Responde a Paulina (perfilamiento) y Lucero (derechos ARCO): se salta a él con `O`. |
| Comprobante con firma Ed25519 real (`cs/landing-3`, l3) | **Q&A.** Es lo mejor para TI ("Firma no válida: se cambió «sí» por «no»"), pero es una idea más por pantalla. Además, el comprobante del panel en mock dice "Firma: simulada: sin firma real": **no se abre en el pitch**. |
| `/panel/politicas` (quórum 2 de 3) | **Q&A.** Muestra `STI ✓ · DPO SEJUVE ✓ · DPO Registro Civil · falta`: el custodio no firma (ver choque 12). |
| `/panel/red`, `/panel/nodo`, `/panel/demo` | `/panel/demo` (con `?paso=N`) es **la demo en vivo del Q&A** sobre `python run_all.py`. Las otras dos se quedan fuera. |
| Partitura del panel (`components/panel/partitura/partitura.tsx`) | **Fuera.** Corre con `Date.now()` y no se puede retroceder. |

---

## 3. Fichas por escena

### Convenciones de todas las fichas

- **Beats:** `delay / dur / hold → T` en segundos.
- **Tiempo del mapa:** "tc" es la `t` del Diorama (reloj real del mapa, de `guion.ts` y `FASE` ×1.8): estado 0–1.4 · zoom a la zona 1.4–3.8 · el arco a Registro Civil sale a 5.4, llega a 6.39, el sello vuelve a 8.71 · CEA sale a 10.61 · la cámara va a Finanzas desde 14.82 · la cerca sube 16.51–16.81 · la cerca baja 18.01–18.61.
- **Lente:** cada pieza se renderiza a un ancho lógico chico y se escala con `transform: scale(s)` (no `zoom`).

### Las cinco técnicas de legibilidad a 10 m

| # | Técnica | Detalle |
|---|---|---|
| L1 | Render chico y escalado | El Diorama pinta marcas y rótulos en px constantes (`fs = clamp(17..26, w/50)`). Renderizado a 960×540 y escalado 2×, las siglas suben de 29 a 42 px y los custodios de 26 a 38 px. Los paneles van a s = 2.0–2.2: 15 px → 33 px, `text-2xl` → 53 px. |
| L2 | Piezas interiores, nunca shells | Se montan `Diorama`, `VerifyForm`, `VerifyResult`, `AttackPane`, `IntegrityPanel compact`, `EvidencePanel`. Nunca `pantalla.tsx` ni `verify-page.tsx`: usan `h-dvh`, `vw` y `clamp(…vw…)`, que dentro de un lienzo escalado se miden contra la ventana y a 1366×768 se encogen dos veces. Sin `Sheet` ni `Tooltip`: sus portales se montan en `body` y quedan fuera de la transformación. |
| L3 | Ocultar por dato | Se usan `compact`, `scripted: null` (quita "capturado por el guion") y atributos `data-*` (`data-file` en `EvidencePanel`, 1 línea) para atenuar al 30 % lo que no se dice. Se cortan las columnas Hora, Funcionario, Seudónimo y Hash. |
| L4 | Rótulo superpuesto solo cuando lo nativo no llega | Regla: si lo que la voz nombra mide menos de 32 px en el lienzo después de L1, se pone encima un rótulo de 36–48 px con el **mismo texto de la UI**. Casos: "Bloqueada" (topa en 28 px por `Math.max(14, fs*0.72)`) y el sello de respuesta (unos 11 px). |
| L5 | Cámara con tope ×1.6 | Zoom a una región con tween `ease.inOut`. Lo que no se nombra baja al 35 %. Todo lo que mida menos de 24 px en el lienzo es textura: nunca carga significado (hashes, "vence…", StepTrack). |

### S1 · Hook · 0:00–0:27 · HÍBRIDA

**Beats** (T total 27.2 s)

| beat | delay / dur / hold → T | qué pasa |
|---|---|---|
| s1.0 | pre-roll, fuera del reloj | Mapa en penumbra, contador en 0 |
| s1.1 | clic · 0 / 2.0 / 7.8 → 9.8 | El contador arranca. Los 2 s de silencio son el `dur`. A los 5.0 s, por reloj, se fija un sello chico `5 s · 51,370` y el contador grande sigue corriendo. |
| s1.2 | clic en "Y para inscribirnos" · 0.2 / 1.2 / 5.6 → 7.0 | Cae el chip del PDF sobre la capital |
| s1.3 | clic en "¿Cuántas copias…" · 0.3 / 2.4 / 2.0 → 4.7 | Zoom real a la zona; el PDF se divide en 4 |
| s1.4 | clic en "Nadie lo sabe" · 0 / 0.8 / 4.9 → 5.7 | "¿?" en cada sede; hold |

**Componente:** `Diorama` (`components/acceso/mapa/mapa.tsx`, hoy sin exportar).
- Props: `w=1100 h=620 t rx=46 ry=-4`, con `rx`/`ry` fijos (`REPOSO`) para que el puntero no lo incline.
- Estado inicial: tc 0.7, encuadre del estado, solo late la Capital (`verSedes = 0`).
- Encuadre: lienzo completo a escala 1.75×.

**Guion de actuación**
1. **0–2 s.** Negro. Entra el Diorama al 35 % de opacidad. Contador en la capa del lienzo en (120, 90), 140 px, `tabular`. Fuente de 22 px debajo: "Intentos de ciberataque en México desde que empezamos · ritmo 2024 · FortiGuard Labs".
2. **9 s (s1.2).** Un PDF de 120 px cae sobre la Capital, en (820, 700) aproximadamente.
3. **s1.3.** tc avanza de 1.4 a 3.8. Es el zoom real del producto: `cerca` de 0 a 1 y `verSedes` aparece pasado 0.55. El PDF se divide en 4 y cada copia viaja en arco a la cabeza de SEJUVE, Registro Civil, CEA y Finanzas. Las copias aterrizan cuando la voz dice "estado".
4. **s1.4.** Las copias se apagan a gris y sale un "¿?" de 48 px junto a cada una. Hold.

**Se oculta:** la columna del formulario, el lockup (el nombre llega en S3), el rótulo "Simulación" (lo sustituye el rótulo de honestidad global, §4) y el pie "0 documentos" (se guarda para S4). Las sedes DIF, AMEQ y USEBEQ quedan en `opSede = 0`: el mapa tiene 7 sedes y la voz dice cuatro.

**Dato:** ninguno sintético. El contador es la tasa de Fortinet (10,274/s) por el tiempo real desde el primer clic.

**Ideas**
- **A. Las copias caen mientras la cámara real entra a la zona.** El zoom revela que hay cuatro.
- **B. El login completo en penumbra** (mapa más formulario "Entrar a ARCO" a 32 px) con el contador encima. Anticipa "esto es un producto".
- **C. El contador tipográfico puro a pantalla completa.** El mapa entra solo en s1.3, cuando las copias convergen en el punto de la Capital.
- **Elijo A:** pone el problema (las copias) en el mismo espacio donde S3 resolverá, sin texto nuevo. B gasta la marca y C deja al producto fuera del hook.

**Transición a S2:** las 4 copias grises suben y se apilan en el centro. La pila se convierte en el "12.6" (el mapa se funde a negro detrás).

### S2 · Problema · 0:27–0:51 · SLIDE DE DATOS (la única)

**Beats** (T total 24.2 s)

| beat | delay / dur / hold → T | qué pasa |
|---|---|---|
| s2.1 | 0.6 / 1.6 / 3.0 → 5.2 | `CountUp` de 0 a **12.6** a 200 px |
| s2.2 | 0.2 / 1.4 / 7.9 → 9.5 | El 12.6 baja a la esquina; entran 4 carpetas con el mismo PDF y "TI · 3" |
| s2.3 | 0.1 / 2.7 / 2.0 → 4.8 | "Copias vulnerables · trámites lentos · miedo legal", escalonadas 0.9 s |
| s2.4 | 0.3 / 1.2 / 3.2 → 4.7 | Las tres palabras se funden en **"copiar para verificar"** |

Todos los beats avanzan con clic.

**Cifra exacta:** `12.6` trámites, pagos o solicitudes por persona al año. Querétaro, 1.er lugar nacional.
- Línea de fuente: "INEGI · ENCIG 2025 (pub. mayo 2026) · población de 18+ en áreas urbanas de 100 mil hab. o más".
- La voz redondea a "casi 13", en el mismo instante en que el contador se detiene en 12.6.

**No se muestra:**
- `9.5` nacional y `+32.6 %`: la verificación no encontró el promedio nacional 2025.
- "TI de tres personas" como cifra con fuente: no tiene fuente (ver choque 16). Si Perea no la consigue, s2.2 dice solo "cuatro dependencias".

**Ideas**
- **A. Número gigante y luego las carpetas** (arriba).
- **B. Ranking de estados** en barras horizontales: Querétaro en azul, Sonora 12.4 y los demás grises.
- **C. El `Contraste` de l5 en modo "Copiar"**, con n = 12.6 trámites, cada uno con 3 documentos llenando la pantalla. Producto en lugar de slide.
- **Elijo A:** una idea por pantalla. B pide leer cinco números a 10 m, y C gasta en S2 la pieza que el cierre necesita.

**Transición a S3:** las 4 carpetas caen en las 4 sedes del mapa, que vuelve a encenderse. "Copiar para verificar" se tacha y se queda arriba a la izquierda como "Verificar sin copiar".

### S3 · Solución · 0:51–1:17 · UI PORT (mapa)

**Beats** (T total 26.1 s)

| beat | delay / dur / hold → T | qué pasa | tc del mapa |
|---|---|---|---|
| s3.1 | clic · 0.4 / 1.2 / 0.4 → 2.0 | `ArcoLockup` real a 200 px, arriba a la izquierda. Debajo, la sigla desarrollada a 32 px. | 4.0, zona fija |
| s3.2 | clic · 0 / 2.4 / 4.0 → 6.4 | La cámara del pitch va de 1.0 a 1.15× sobre el par SEJUVE–Registro Civil, región (700–1300 × 300–750) | 4.4 → 5.4 |
| s3.3 | clic en "Cuando SEJUVE" · 0.2 / 1.2 / 6.0 → 7.4 | Tarjeta de pregunta junto a SEJUVE: "¿18–29 años? · ¿vive en Qro?" a 36 px | 5.4, quieto |
| s3.4 | auto · 2.0 / 3.3 / 1.2 → 6.5 | El rombo sellado vuela por el arco y Registro Civil "decide" (anillo que se completa). La cabeza se pone verde con palomita, el sello regresa y SEJUVE destella. El sello sale en "con fundamento legal" y el "sí" llega cuando la voz dice "sí". | 5.4 → 8.71, con `DUR` real de 3.31 s |
| s3.5 | auto · 0 / 1.2 / 2.6 → 3.8 | El PDF de Registro Civil intenta seguir al "sí", avanza 40 px y regresa. "El dato nunca sale de su dueño." | 8.71, quieto |

**Componente:** `Diorama`, con los estados reales de las cabezas: `destino` (anillo punteado), `decidiendo`, `si` (verde con palomita) y `destello`. Las copias de S1 en SEJUVE, CEA y Finanzas se disuelven: cada PDF se queda solo en su dueño.

**Legibilidad:** rótulo superpuesto (L4) "sí · firmado", 40 px, verde, junto a SEJUVE, porque el sello real mide unos 11 px. No hay más texto en pantalla. La analogía bancaria es solo voz.

**Ideas**
- **A. Continuidad pura con S1** en el mismo Diorama, más un rótulo.
- **B. Pictograma tarjeta → terminal → "APROBADO"** que se convierte en el poste de SEJUVE. Traduce la analogía.
- **C. `FiguraConsulta` de l1** ("viaja la pregunta, el expediente se queda", función pura de `escena(t)`) como plano abstracto.
- **Elijo A:** cero piezas nuevas y la misma geometría que la demo. B suma una segunda idea a la pantalla y C rompe el mundo único.

**Transición a S4:** el mapa se encoge a la mitad derecha del lienzo (x 1000–1920) y por la izquierda entra la pantalla de Verificar. Es el mismo mapa, ahora como "lo que pasa detrás".

### S4 · Verificar · 1:17–1:36 · UI PORT (pantalla partida)

**Beats** (T total 16.3 s; reserva de 2.7 s)

| beat | delay / dur / hold → T | qué pasa |
|---|---|---|
| s4.1 | clic · 0.3 / 3.0 / 4.4 → 7.7 | El cursor entra y teclea solo la CURP; queda sobre "Verificar" |
| s4.2 | clic en "captura el folio…" · 0 / 3.2 / 2.1 → 5.3 | Se oprime el botón y llegan las dos respuestas |
| s4.3 | auto · 0.2 / 1.0 / 2.1 → 3.3 | La CURP se enmascara y la KPI marca 0 |

**Componentes**
- `VerifyForm` y `VerifyResult` de `components/panel/verificar/verify-view.tsx`, con `compact` (oculta Quota, la pista de la cuenta y "Nuevo trámite").
- Reciben `c: VerifyController`, una interfaz pura (`folio, curp, cuenta, scripted, errors, phase, rows, failure, summary, curpMasked, tramiteId, reviewMarked, pressing`). Se le pasa **un controlador falso derivado de `p[i]`**.
- Dependencias globales que hay que neutralizar: `usePanelState()` (Quota, `locked`) y `getPanelStore().source`.
- Lente: render a 500×540 y escala 2×, en x 0–1000. El Diorama a la derecha.

**Tamaños a 2×**

| elemento | tamaño a 2× | ¿se lee? |
|---|---|---|
| encabezado | 24 → 48 px | sí |
| etiquetas | 15 → 30 px | sí |
| inputs mono | 16 → 32 px | sí |
| título de fila | 18 → 36 px | sí |
| resumen | 20 → 40 px | sí |
| "Firmado…vence", StepTrack | 12 → 24 px | no, es textura |

**Datos sintéticos (validan con el código real)**
- Folio: `SEJ-2026-a41c09e7b25f` (`FOLIO_RE = /^[A-Z]{3}-\d{4}-[0-9a-f]{12}$/`). No se usa el del placeholder para que no se confunda con el texto guía.
- CURP: `XXAA050312HQTXXXA1`, que es `MOCK_APPLICANTS.elegible`. Cualquier otra CURP inventada da "Registro Civil no pudo confirmar la edad".
- Cuenta CEA: `100200300`. Sin cuenta, CEA no se consulta y no hay dos "sí".

**Guion de actuación**
1. **s4.1.** Folio y cuenta llegan prellenados "del trámite". El cursor entra desde la derecha a 0.6 s y enfoca la CURP a 1.3 s. Teclea solo la CURP a 55 ms por carácter (1.0 s): es lo legible y lo que después se enmascara. A 3.0 s el cursor queda sobre "Verificar", en (260, 760) aproximadamente. Teclear los 48 caracteres a velocidad humana tomaría unos 7 s y no cabe.
2. **s4.2 [clic].**
   - `pressing` dura 180 ms (es el anillo real `ring-3`). Luego `phase: "consultando"`: botón "Consultando…" y filas "Consultando a Registro Civil…", "Sellada" y a +0.32 s "Enviada".
   - A la vez, el Diorama corre Registro Civil y CEA **en paralelo**, sin cámara de seguimiento, con `ESTIRA` 1.1.
   - A +1.6 s: "Confirmado por Registro Civil". A +2.0 s: "Confirmado por CEA". El mock tarda 0.7 y 0.86 s; se estira para que se lea, y "en segundos" sigue siendo cierto.
   - A +2.4 s: resumen "Requisitos de edad y residencia confirmados".
3. **s4.3.** La CURP pasa a `XX····A1 · consultada`. Arriba entra la `KpiStrip`. El zoom de cámara ×1.4 va a la KPI "Documentos o datos fuente recibidos por SEJUVE **0**" junto a "Sí/no firmados recibidos **2**". La etiqueta se ajusta para el pitch (choque 4).

**Se oculta:** "capturado por el guion" (`scripted: null`), la línea legal de 14 px, "Generar folio", "Ver comprobante" (en mock dice "simulada") y "Lo que va a salir" (lo sustituye el mapa).

**Ideas**
- **A. Verificar sola a 2×**, con paneo de cámara del formulario al resultado (1.9× y luego 1.6×).
- **B. Pantalla partida: Verificar y el Diorama sincronizados.**
- **C. Primero "Lo que va a salir"** de la UI real a 34 px ("solo la CURP, cifrada · ¿tiene entre 18 y 29 años?" / "SEJUVE recibe dos sí/no firmados") y después el clic.
- **Elijo B:** "viaja la pregunta" se ve y no hay que narrarlo, y S5 reutiliza el mismo encuadre. C es el texto más honesto del producto: lo guardo como frase de Q&A.

**Transición a S5:** el panel izquierdo hace un cruce de 0.3 s de Verificar a `AttackPane`. La KPI strip se queda.

### S5 · Bloqueo · 1:36–1:51 · UI PORT

**Beats** (T total 13.8 s)

| beat | delay / dur / hold → T | qué pasa |
|---|---|---|
| s5.1 | clic en "Ahora," · 0.2 / 4.8 / 0.6 → 5.6 | La consulta a Finanzas sale con retraso y choca con la cerca |
| s5.2 | auto · 0.3 / 1.4 / 6.5 → 8.2 | El texto real del rechazo y las dos bitácoras |

**Componente:** `AttackPane({ a, onFire })` de `components/panel/demo/demo-stage.tsx`. Hay que exportar `AttackPane` y el tipo `Attack {status:"listo"|"enviando"|"bloqueado"|"error", tx_id?, code?}`. Se muestra a 2× con su `RoleHeader` "Cliente alterado · SEJUVE" (48 px) y la etiqueta "Intento". El Diorama va de tc 14.82 a 18.61.

**No se usa `/panel/verificar?estado=politica`:** bloquea a **CEA**, no a Finanzas, y su variante local dice "no salió ninguna pregunta", que contradice la escena.

**Guion de actuación**
1. **s5.1.**
   - La ficha entra a 30 px: Pregunta a **Finanzas** · "¿Esta persona tiene adeudos fiscales estatales?" (texto corregido, choque 5) · Recibiría "la CURP, cifrada" (resaltada) · Finalidad "Juventudes 2026 (sin política con Finanzas)".
   - El mapa abre el par SEJUVE→Finanzas y las otras sedes bajan.
   - El clic ocurre en "Ahora,". El cursor oprime "Consultar… a Finanzas" a los 2.2 s y `status` pasa a `enviando`. El rombo sale.
   - La cerca roja sube de 4.4 a 5.0 s, cuando la voz dice "Bloqueado". La consulta choca y cae.
2. **s5.2.**
   - `status: bloqueado`: "**Consulta rechazada**" a 48 px en rojo y "Finanzas no la contestó: no hay fundamento legal." a 34 px.
   - A +1.7 s: "Quedó en las bitácoras de SEJUVE y Finanzas." a 30 px.
   - La KPI "Consultas bloqueadas" pasa de 0 a 1 en rojo.
   - Rótulo superpuesto "Bloqueada" a 36 px junto a la cerca. La cerca baja a cerco y se queda.

**Dato:** la misma CURP sintética. El código `POLICY_NO_PURPOSE` no está en el `AttackPane`; para TI se agrega en mono 24 px bajo la ficha, porque es el código real.

**Ideas**
- **A. `AttackPane` y el mapa sincronizados.**
- **B. El mapa a pantalla completa** con una sola tira inferior: la fila real de `TxList`, "SEJUVE → Finanzas · Bloqueada · No hay política para ese propósito".
- **C. `Bloqueo` de l5** ("POLICY_NO_PURPOSE · No existe política firmada (2 de 3) para este propósito").
- **Elijo A:** el panel dice palabra por palabra lo que dice la voz, y la cerca da el rojo del clic. C nombra el quórum, que abre la pregunta del custodio (choque 12).

**Transición a S6:** el mapa se va a la izquierda y se apaga al 20 %. El panel crece a la bitácora: la fila roja de Finanzas queda arriba, en el mismo lugar del lienzo donde estaba "Consulta rechazada".

### S6 · Integridad · 1:51–2:03 · UI PORT

**Beats** (T total 10.9 s)

| beat | delay / dur / hold → T | qué pasa |
|---|---|---|
| s6.1 | clic al empezar la pregunta · 0.2 / 2.1 / 0.8 → 3.1 | Se borra la entrada en la bitácora |
| s6.2 | auto · 0 / 4.0 / 3.8 → 7.8 | Verificación, ruptura y conciliación; el hold incluye la pausa táctica de 1.5 s |

**Componentes**
- `BitacoraView` (`components/panel/bitacora/bitacora-view.tsx`), recortada a 4 filas.
- `IntegrityPanel({c, compact})` (`components/panel/integridad/integrity.tsx`), con su cinta `ChainRibbon`.
- La `KpiStrip`.
- Lente s = 2.2.

**Datos:** el almacén mock con `setAmbient(false)` y `resetDemoSession()`, con el mismo patrón de `demo-stage.tsx:85-200`. El historial usa `seededRandom(2026)`, así que los seq son estables. El controlador falso entrega `verifyChain("sejuve")`, que es el resultado real calculado sobre el ledger, en el tiempo del beat.

**Requisito de guion:** inyectar **una consulta permitida más después del ataque**. Si se borra la última entrada, quien la detecta es el testigo ("el testigo externo la tenía registrada"), no la cadena, y no coincide con "la cadena se rompe".

**Guion de actuación**
1. **s6.1.**
   - Encuadre ×1.3 en la fila "Entrada · Finanzas · Bloqueada [ALERTA] · No hay política para ese propósito".
   - Overlay `magic/terminal` en la esquina inferior derecha que teclea `DELETE FROM audit WHERE seq = 23;` a 40 ms por carácter.
   - `tamperDelete("sejuve", tx)`: la fila se colapsa. La KPI no cambia, porque nadie lo ha notado.
2. **s6.2.**
   - Corte a `IntegrityPanel`. El cursor da clic en "Verificar cadena" (botón h-12 → 106 px), con `pressing` de 180 ms. Sale el barrido "recorriendo seq 1 → 31".
   - A +1.2 s, el eslabón 24 se parte en dos mitades rojas (±8°, `spring.snappy`) y el 23 queda punteado "23 borrada". Entra "**Ruptura en seq 24**" (unos 85 px con zoom ×1.6 en la región (300,280)–(1500,700)).
   - La KPI "Alteraciones detectadas" pasa de 0 a 1 en rojo.
   - Pausa de 1.5 s.
   - Paneo a la tabla "Conciliación", región (120,700)–(1800,1000), ×1.5: "Finanzas · Bloqueó: No hay política para ese propósito · **Ya no la tiene**".

**Se oculta:** las columnas Hora, Funcionario, Seudónimo y Hash; las pestañas; la búsqueda; la columna `tx_id` de la conciliación.

**Ideas**
- **A. Borrar → verificar → ruptura → conciliación** (arriba). Es el producto tal cual.
- **B. `Cadena` de l5:** editar en vez de borrar ("Alterar seq 5: deny → allow" → "ROTA en seq 5"). El bloqueo se disfraza de permitido. Pero no tiene conciliación y la firma es "relleno sintético".
- **C. Dos bitácoras lado a lado**, SEJUVE con hueco y Finanzas intacta, unidas por un hilo de `tx_id`. Es la mejor lectura a 10 m, pero es un componente nuevo y deja de ser port.
- **Elijo A:** la voz coincide frase por frase con textos reales. C queda como plan B si A no se lee en el ensayo con proyector.

**Transición a S7:** la KPI roja "Alteraciones detectadas 1" queda fija y el panel se desliza a la izquierda. Entra `EvidencePanel`, cuyo paso 2 dirá esa misma ruptura.

### S7 · Valor · 2:03–2:26 · HÍBRIDA

**Beats** (T total 22.5 s)

| beat | delay / dur / hold → T | qué pasa |
|---|---|---|
| s7.1 | clic · 0.6 / 1.2 / 2.0 → 3.8 | `EvidencePanel` aparece |
| s7.2 | auto · 4.6 / 2.0 / 2.3 → 8.9 | Se arma el paquete; el cursor oprime el botón bajo la voz |
| s7.3 | clic en "Y en presupuesto" · 0.2 / 1.6 / 8.0 → 9.8 | Entra la cifra de dinero |

**Componente:** `EvidencePanel({c, compact:false})` (`components/panel/evidencia/evidence.tsx`), sin `compact` para que se vea la columna "qué prueba". Lente s = 2.0. El estado `chainChecks` con `breakAt: 24` ya viene de S6.

**Guion de actuación**
1. **s7.2.**
   - El cursor oprime "Generar Paquete de Evidencia" a los 6.3 s, cuando la voz dice "con un botón".
   - Pasos: "Emitir un punto de control" → "Verificar la cadena: **ruptura en seq 24**" → "Empacar y calcular SHA-256" (1.9 s). El paquete incluye la propia ruptura: es lo que convence a un auditor.
   - Se quedan al 100 % `audit_log.jsonl · … · A.8.15`, `reconciliation.json`, `policy_snapshot.yaml` e `incidentes.json · … · art. 33`. El resto baja al 30 % con `data-file`.
   - `pentest_report.html` aparece honesto: "no incluido: lo genera Robótica".
   - Termina en el botón `⬇ evidencia_2026-11-27.zip`, con zoom ×1.8. No se descarga en escena.
2. **s7.3.**
   - El panel baja al 40 % y en la capa del lienzo entra **`USD $2.76M`** a 160 px. Debajo, a 36 px: "costo promedio de una brecha de datos · Latinoamérica · IBM/Ponemon 2024".
   - Junto, en 40 px: "0 licencias · 0 nube". Son hechos del producto, no ahorro.

**No se muestra:** `258 días`, `60 %`, X-Road y `4.88M` global. Nunca un "0" pegado al 2.76M: se leería "ahorramos 2.76M", que la regla de higiene prohíbe.

**Ideas**
- **A. Paquete real y luego la cifra en la capa del lienzo** (arriba).
- **B. El zip "se abre":** cuatro fichas grandes a 40 px salen volando; `incidentes.json` lleva dentro la entrada 23 borrada.
- **C. Sin cifra de dinero:** un reloj medido con `performance.now`, "Paquete listo en 1.9 s", y el 2.76M solo en la voz.
- **Elijo A:** Finanzas necesita ver el dinero una vez. C es el producto más puro, pero pierde a medio jurado.

**Transición a S8:** el botón del zip se encoge hasta el glifo ARCO y viaja a la esquina inferior derecha. El mapa vuelve a encenderse detrás.

### S8 · Cierre · 2:26–3:00 · HÍBRIDA

**Beats** (T total 31.9 s)

| beat | delay / dur / hold → T | qué pasa |
|---|---|---|
| s8.1 | clic · 0.4 / 1.4 / 4.0 → 5.8 | "Corre en el Centro de Datos que el estado ya paga": el mapa con las sedes. **Recortable.** |
| s8.2 | clic en "Proponemos" · 0.2 / 1.2 / 8.4 → 9.8 | El piloto en el mapa |
| s8.3 | clic · 0.2 / 1.0 / 4.2 → 5.4 | Vuelve el contador |
| s8.4 | clic · 0.2 / 1.6 / 6.2 → 8.0 | "Suponer que roban el servidor" |
| s8.5 | clic · 0.2 / 1.2 / ∞ | Lockup final; el modo automático se detiene |

**Guion de actuación**
1. **s8.2.** El Diorama en la zona con los arcos SEJUVE→Registro Civil y SEJUVE→CEA dibujados y quietos, y Finanzas al 30 % con su cerco. Rótulo del lienzo a 48 px: "Piloto · 90 días · SEJUVE · Registro Civil · CEA". "1 de cada 5" queda solo en la voz.
2. **s8.3.** El mismo contador de S1 vuelve a su posición en grande. Muestra el valor real, unos 1.66M a las 2:42. Debajo, a 22 px: "a las 3:00 → 1,849,320".
3. **s8.4.**
   - Entra `Contraste` de l5 (`l5/.../inicio/contraste.tsx`, rama `cs/landing-5`), con `n` y `fuga` como props controladas y sin `useInView`, n = 40.
   - El interruptor "Suponer que roban el servidor de SEJUVE" se enciende. El lado Copiar se invierte a "**80 documentos expuestos en SEJUVE**" y el lado Verificar queda en **`0`** (96 px).
   - Se deja visible la línea honesta "80 respuestas sí/no firmadas. Ningún acta ni recibo…", porque dice exactamente qué sí encontrarían.
4. **s8.5.** El glifo de la esquina crece en círculo marino (`seal`). `ArcoLockup` blanco a 240 px y "Verificar sin copiar." a 104 px. "Overfitters" abajo.

**Ideas**
- **A. Mapa con el piloto → contador → `Contraste` con el robo → lockup.**
- **B. Portal ciudadano `TusConsultas`**, todo por props, con la fila "SEJUVE intentó preguntar a Finanzas… Se bloqueó: no tenía permiso. No se entregó nada."
- **C. Piloto sobre `PoliticasView`**, con las dos tarjetas "2 de 3 · válida".
- **Elijo A:** el remate "no van a encontrar ni una copia" se vuelve **un interruptor del producto**, no una frase. B cuesta 6 s y C muestra "DPO Registro Civil · falta".

---

## 4. Hilo conductor

Tres elementos persisten, cada uno con su papel:

1. **El mapa (el `Diorama`)** está en S1, S3, S4, S5 y S8: el escenario nunca cambia de mundo. En S1 tiene 4 copias sobre las sedes. En S3 las copias se disuelven y el dato se queda en casa. En S4 y S5 es "lo que pasa detrás" de la pantalla de la funcionaria. En S8 muestra el piloto sin copias. Lo que cambia es **qué hay encima de cada sede**: PDF, "¿?", "sí", cerca, nada.
2. **El contador vivo de intentos** (capa del lienzo, Fortinet) aparece en S1 y regresa en S8: es el call-back del guion. Entre los dos queda minimizado arriba a la derecha (22 px, al 40 %) y sigue corriendo.
3. **La `KpiStrip` del producto** va de S4 a S7. `0` recibidos, `2` sí/no, `1` bloqueada y `1` alteración se van encendiendo con cada escena. Son las únicas cifras dentro del producto y las cuatro son verdad medida por la demo.

**Rótulo de honestidad fijo**, abajo a la izquierda en mono 22 px, de S3 a S8: "Interfaz real de ARCO · datos de prueba". Sustituye al "Simulación" del mapa y al "EN VIVO" de `DISENO.md`, que aquí no se usa.

---

## 5. Plan de fallo

| Falla | Qué pasa | Respuesta |
|---|---|---|
| **El presentador se adelanta** (clic en un beat `auto`) | El beat salta a p = 1; no se brinca el siguiente | Antirrebote de 400 ms. La vista de presentador muestra "AUTO ▸ no hagas clic". |
| **El presentador se atrasa** | Los holds esperan | Desfase visible desde +3 s. Orden de recorte (abajo). |
| **Clic de más o "atrás"** | Todo se revierte, porque es determinista | Gratis: Diorama, controladores falsos y almacén con semilla fija. Ningún `setTimeout`. |
| **El hub no arranca o no hay red** | Nada cambia | La demo no depende del hub. El hub solo hace falta para el Q&A en vivo (`/panel/demo`). |
| **Una pieza no monta** (p. ej. `Contraste` de l5 sin cherry-pick) | Esa escena usa su respaldo | S6: `/panel/integridad?estado=alterada`. S7: `/panel/evidencia?estado=generado`. S8: sin s8.4, el lockup sigue. |
| **Proyector con negros lavados** | La demo se ve gris | El panel tiene tema claro (`.dark` y `:root` en `globals.css`): `?sala=clara` monta las piezas en claro. El mapa va en claro siempre que la sala lo pida. |
| **1366×768** | El lienzo queda al 71 % | Con L1–L5 el texto que se lee (≥32 px en el lienzo) llega a unos 23 px reales. Las piezas no usan vw ni dvh (L2). |
| **Se cuelga el navegador** | Se pierde la vista | El hash `#s5-1` devuelve al beat y el reloj se recupera de `startedAt`. |
| **Muere la laptop** | — | Video de respaldo de 172.7 s con `?headless` + `seek`, grabado con el mismo guion. Es exacto porque todo es determinista. |

**Orden de recorte** (tecla `S`; la nota marca qué línea se omite)

| orden | beat | libera |
|---|---|---|
| 1 | s8.1, Centro de Datos ("cero licencias, cero nube" ya se dijo en S7) | 5.8 s |
| 2 | s7.1 | 3.8 s |
| 3 | segunda mitad de s1.4 | 3.6 s |
| 4 | s3.2, el zoom con la analogía (último recurso) | 6.4 s |

**S4–S6 nunca se recortan.**

**Si va adelantado:** se alargan los holds (3 s de silencio inicial, 1 s tras "cero"). Se puede reponer "reflejo de nuestra actividad económica".

---

## 6. Vista de presentador

- **Arriba:** cuenta atrás de 3:00 en mono 120 px; desfase contra el acumulado planeado (ámbar desde +3 s, **solo aquí**, nunca en el lienzo); escena x/8 · beat x/27; la última tecla y hace cuánto.
- **Centro:** la línea corta del beat a 44 px, con **▸clic** marcado en la palabra exacta. "AUTO ▸ no hagas clic" mientras corre un beat encadenado. A la derecha, el siguiente beat a escala 0.25.
- **Contador:** su valor en vivo, para que el call-back de S8 se diga con el número que está en pantalla.
- **Recorte:** la sugerencia ya armada ("salta s8.1 · −5.8 s").
- **Abajo:** franja de 27 segmentos proporcionales a T, con los recortables rayados.
- **Ensayo** (fuera del lienzo): *Reiniciar demo* (`resetDemoSession`), *Reiniciar reloj*, *Sala clara*.

---

## 7. Lista de construcción (por valor/costo)

| # | Pieza | Archivo | Estado | Costo |
|---|---|---|---|---|
| 1 | Exportar `Diorama` (o prop `t` en `MapaAcceso`) | `components/acceso/mapa/mapa.tsx` | existe, privada | XS |
| 2 | Tabla beat → tc del mapa (deformación de tiempo por escena) | nueva, `pitch/scenes/mapa-tiempo.ts` | nueva | S |
| 3 | Lente: render chico × `scale` y región de cámara con tween (compartida) | nueva | nueva | M |
| 4 | Cursor fantasma con `pressing` (el anillo `ring-3` ya existe) | nueva | nueva | S |
| 5 | Contador vivo con fuente y sello `5 s · 51,370` | `components/motion/count-up` | existe | XS |
| 6 | `VerifyController` falso desde `p[i]`; neutralizar `usePanelState` y `getPanelStore().source` | `components/panel/verificar/verify-view.tsx` | interfaz existe | M |
| 7 | Exportar `AttackPane` y `Attack` | `components/panel/demo/demo-stage.tsx` | existe, privada | XS |
| 8 | `useScriptedIntegrity` / `useScriptedEvidence` sobre el ledger mock (`setAmbient(false)`, consulta extra después del ataque) | `components/panel/integridad/integrity.tsx`, `components/panel/evidencia/evidence.tsx` | interfaz existe | S |
| 9 | `KpiStrip` sin vw; etiqueta del pitch "Documentos recibidos por SEJUVE" | `components/panel/red/kpi-strip.tsx` | ajuste | S |
| 10 | Rótulos superpuestos L4 ("sí · firmado", "Bloqueada") | nueva | nueva | S |
| 11 | PDF que se clona en 4 y cae sobre las sedes (proyección con la geometría del Diorama) | nueva | nueva | M |
| 12 | `data-file` en `EvidencePanel` (1 línea) y CSS de atenuado | `components/panel/evidencia/evidence.tsx` | ajuste | XS |
| 13 | Overlay `DELETE…` | `components/magic/terminal` | existe | S |
| 14 | Slide `12.6` con `KineticText` y `CountUp` | `components/motion/*` | existe | S |
| 15 | `Contraste` con `n`/`fuga` controlados (cherry-pick de `cs/landing-5`) | `l5/web/src/components/inicio/contraste.tsx` | otra rama | M |
| 16 | Etiquetas de UI "predial" → "adeudos fiscales estatales" (5 lugares; el predicado `adeudo_predial` no se toca) | `demo-stage.tsx`, `politicas-view.tsx`, `red/tx-list.tsx`, `lib/api.ts` (caption), partitura | ajuste | S |
| 17 | Beats ocultos de Q&A: `TusConsultas` (solo props) y `Comprobante` de l3 | `components/mis-datos/tus-consultas.tsx`, `l3` | existen | S |
| — | **No construir:** reloj inyectable en la partitura del panel (L), `Escenario` de l4 (M-L; el Diorama ya hace su trabajo) | | | |

---

## 8. Choques con el guion y corrección mínima para Perea

1. **El guion no cabe.**
   - Tiene **477 palabras** contando cifras y siglas, no ~395. A 2.4 p/s, con sus pausas, dura **3:38**.
   - Las escenas que más se pasan: cierre +20.7 s, solución +13.7 s, valor +8 s, hook y problema +10.9 s. La demo es lo único con holgura.
   - Corrección: bajar a ~370 palabras sin cambiar cifras. Recortes principales:
     - "Les presentamos ARCO." (la sigla desarrollada solo en pantalla)
     - "Ninguna dependencia cede su base ni su padrón."
     - "Corre en el Centro de Datos que el estado ya paga, sin reescribir nada."
     - "Proponemos un piloto de 90 días: SEJUVE, Registro Civil y CEA, un programa, con alcance potencial a 1 de cada 5 queretanos."
     - "Querétaro es primer lugar nacional: casi 13 trámites por persona al año."
   - La tabla frase por frase de la versión corta la tiene el compañero de ritmo; se le pasa completa a Perea.
2. **"Estas son cuatro dependencias corriendo en nuestras laptops"** contra una demo actuada por guion: dicho así, es falso. Corrección: "Esta es la pantalla real de la funcionaria, con datos de prueba; al final se la mostramos corriendo en vivo." (También se puede ver la decisión 1.)
3. **"captura el folio"**: la UI pide folio, CURP y cuenta CEA; sin cuenta no se consulta a CEA. Corrección: "captura folio y CURP".
4. **"Documentos copiados: cero"**: el producto dice "Documentos o datos fuente recibidos por SEJUVE: 0" (KPI) o "0 documentos recibidos por SEJUVE" (mapa). Corrección: la voz dice "Documentos recibidos: cero" y la KPI del pitch usa esa etiqueta. "Cero datos personales" no se dice: el sí/no también es dato personal.
5. **"predial"** es un impuesto municipal. Corrección: "si esta persona tiene adeudos fiscales estatales" (art. 57 Bis del Código Fiscal del Estado). Hay que cambiar 5 textos de la UI; el predicado `adeudo_predial` se queda.
6. **"ningún dato salió de Finanzas"**: la UI dice "Recibiría: la CURP, cifrada" y "Finanzas no la contestó". Corrección: "Bloqueado: sin fundamento legal, Finanzas la rechaza y no entrega nada; el intento queda en las dos bitácoras."
7. **"lo detectamos al instante"**: la detección ocurre al verificar (botón o al armar el paquete); no hay verificación periódica en la web. Corrección: "…y en cuanto se verifica, lo detectamos."
8. **"la bitácora de la otra dependencia no coincide"**: la conciliación existe **solo en modo mock**. En modo hub la UI dice "Desde la web solo se lee la bitácora de SEJUVE." Es verdad en la demo actuada, pero en el Q&A en vivo no se puede enseñar desde la web: `verify.py` debe estar a mano.
9. **"La cadena se rompe"**: solo si hay una entrada después de la borrada. Si no, quien la detecta es el testigo. Corrección de guion de UI, no de voz: una consulta extra después del ataque.
10. **"En los tres minutos de este pitch ocurrieron casi 2 millones"**: se dice hacia las 2:42, cuando el contador marca unos 1.66M. Corrección: "En estos tres minutos **van a ocurrir** casi 2 millones…", y el contador muestra la meta `3:00 → 1,849,320`.
11. **"más de 50 mil en cinco segundos"**: cuando termina la frase (unos 9.8 s), el contador ya marca unos 100 mil. Corrección visual, sin cambiar la voz: el sello fijo `5 s · 51,370`.
12. **"el custodio co-firma"** (`pitch-analytics`, Beat 4): firman `sti` y `dpo_sejuve` (`config/global_config.yaml:83-89`) y la UI muestra "DPO Registro Civil · falta". Corrección: "cada política la firman 2 de 3: STI, SEJUVE y el custodio". Riesgo en el Q&A con Lucero: hoy STI más SEJUVE autorizan sin el custodio.
13. **"no van a encontrar nada"**: encontrarían sí/no firmados y seudónimos (`Contraste` lo dice). Corrección: "**no van a encontrar ni una copia de sus documentos.**"
14. **"software libre"**: `origin/main` no tiene archivo `LICENSE` y el README no menciona licencia. Corrección: agregar una licencia (p. ej. Apache-2.0 o MPL-2.0; lo decide el equipo) antes del pitch, o decir "código abierto que el estado puede auditar" solo cuando exista.
15. **"reduciendo semanas de auditoría a segundos"**: no está verificado. Corrección: "el paquete de evidencia se arma en segundos".
16. **"equipos de TI de tres personas"**: no tiene fuente en `pitch-analytics`. Corrección: conseguir la fuente (mentores de STI) o quitar el "tres".
17. **Visual del guion en 2:10–2:35 y 2:35–3:00**: tres tarjetas (2.76M, 258 días, 60 %), el badge X-Road y "1 de cada 5" en pantalla rebasan las tres cifras. Corrección: en pantalla solo 2.76M. 258 días, 60 %, X-Road y 21.3 % solo en voz o en el Q&A.
18. **"artículos 19 y 33"**: la UI solo muestra `art. 33` (`incidentes.json`). Se puede decir; no se pinta "art. 19" dentro del producto.
19. **"firmado criptográficamente"**: es real en el backend (`common/crypto.py`: `seal` híbrido X25519 + ML-KEM-768; JWS EdDSA). Pero el comprobante del panel en mock dice "simulada: sin firma real": **no se abre en el pitch**. La firma real se enseña con `Comprobante` de l3 en el Q&A.
20. **Q&A con Paulina, "jurídicamente vinculante"**: `chain_verification.json` lleva `signature: null` y el zip va solo con SHA-256. Corrección: "evidencia íntegra y verificable: hashes encadenados y conciliación entre dependencias".
21. **"cuatro dependencias"** contra las 7 sedes del mapa (más DIF, AMEQ y USEBEQ): corrección visual, se ocultan las tres extra. La voz no cambia.

---

## 9. Las 3 decisiones que Felipe tiene que tomar para arrancar

1. **Demo actuada y determinista (componentes reales y controlador falso), con el rótulo "Interfaz real · datos de prueba" y el producto en vivo en el Q&A.**
   - La alternativa es el producto real con clics en vivo, que reintroduce el reloj de pared, folios aleatorios (`FOLIO_SUBJECT_MISMATCH` al repetir), portales fuera del lienzo y el comprobante "simulada".
   - Elegir la actuada obliga a cambiar la voz de "corriendo en nuestras laptops" (choque 2).
2. **El Diorama del login como el mundo único del pitch** (S1, S3–S5 y S8).
   - Requiere exportarlo junto con `AttackPane` y escribir los controladores falsos de Verificar, Integridad y Evidencia (§7, piezas 1–8).
   - La alternativa es el `Escenario` de l4 (otra rama, más pesado) o un mundo distinto por capítulo, como en `DISENO.md`.
3. **Tres cifras externas visibles** (contador Fortinet, `12.6`, `USD $2.76M`), siempre en la capa del lienzo, más la `KpiStrip` del producto como hilo.
   - Esto exige que Perea entregue el guion recortado a ~370 palabras y con los choques 2–13 corregidos.
   - Sin ese recorte, ninguna partición cabe en 3:00.
