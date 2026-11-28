# Equipo 4 · Un solo plano continuo

Ideación, 27-nov-2026. Aquí no hay código. Lo hicieron cinco personas:
- **Líder:** integró el trabajo, decidió y además hizo de abogado del diablo, porque el cuarto agente no pudo arrancar por el límite de concurrencia.
- **UI port y cámara:** leyó `components/acceso/mapa/*`, `panel/verificar`, `integridad`, `evidencia` y `mis-datos` en `arco-wt/e2-panel`.
- **Datos:** cotejó `pitch-analytics` con la verificación.
- **Ritmo:** cronometró el guion v4 frase por frase.

## 1. Tesis

1. Todo el pitch ocurre **en el mapa de Querétaro del login, con una cámara que no corta**. El jurado ve un solo lugar: el estado que gobierna. La pregunta viaja dentro de ese lugar, y lo único que se queda quieto es el expediente.
2. Los objetos se transforman en lugar de cortar:
   - el PDF se vuelve copias;
   - las copias, pilas sobre las sedes;
   - la huella de SEJUVE, la ventanilla real de Verificar;
   - el sello verde, la respuesta;
   - la cerca, el bloqueo;
   - el subsuelo, la bitácora;
   - la cadena, `evidencia.zip`.
3. Las cifras viven en **el cielo**, una banda fija sobre el mapa. Cuando la cámara **se detiene** y el mundo baja al 25 %, eso es una SLIDE DE DATOS. Cuando la cámara **se mueve** y encuadra un componente real, es un UI PORT. El jurado aprende la regla en los primeros 30 s.
4. Por qué gana con este jurado:
   - Para Finanzas, el mapa es el estado y no hace falta explicarlo.
   - TI ve componentes reales, con el rótulo "Simulación".
   - El cierre vuelve al mismo encuadre del arranque, con el contador corriendo.
5. Costo honesto: el zoom de estado a zona es de **27×** y hoy se traba (§7). La partición está hecha para que ese zoom ocurra **dos veces y nada más**. Si el arreglo no da, hay una versión con dos cortes (§3, al final).

## 2. Tabla maestra (suma 180.0 s)

Avance:
- **clic**: espera al presentador; `hold` es el temporizador del modo automático.
- **cadena**: avanza solo, casi siempre como continuación de un viaje que ya disparó el clic anterior.

La voz va con los recortes del §8. La v4 tiene 476 palabras y dura 3:27–3:44.

| id | ventana | tipo | qué se ve (una frase) | voz | avance | beats |
|---|---|---|---|---|---|---|
| P1 contador | 0:00–0:10 | SLIDE DE DATOS | El estado de noche y el contador de intentos corriendo en el cielo | *[2 s de silencio]* "…en México ya hubo más de 50 mil intentos…" | clic | 1 (+pre-roll) |
| P2 la copia | 0:10–0:28 | HÍBRIDA | Un PDF que se parte en copias grises que caen sobre la capital; HUD `COPIAS · ¿?` | "…subimos identificación oficial, CURP y comprobante… Nadie lo sabe." | clic | 3 |
| P3 12.6 | 0:28–0:35 | SLIDE DE DATOS | Torre de 12.6 hojas sobre la capital; cifra 12.6 en el cielo | "Querétaro es primer lugar nacional: casi 13 trámites por persona al año." | clic | 1 |
| P4 cuatro sedes | 0:35–0:52.5 | MUNDO (viaje) | Zoom del estado a la zona; la torre se reparte en cuatro pilas, una por sede | "…se quedan en carpetas de cuatro dependencias… copiar para verificar." | clic | 3 |
| P5 ARCO | 0:52.5–1:15 | MUNDO | Las pilas se congelan con "+0"; se dibujan dos arcos y ninguno hacia Finanzas; lockup | "Les presentamos ARCO… no pide documentos… recibe solo un sí firmado." | clic | 4 |
| P6 ventanilla | 1:15–1:31.5 | UI PORT | La huella de SEJUVE se levanta y es Verificar; folio, clic, dos consultas en paralelo y regreso verde | "La funcionaria de SEJUVE captura el folio… Documentos copiados: cero." | clic + cadena | 5 |
| P7 Finanzas | 1:31.5–1:48.5 | UI PORT (mapa) | La consulta llega a la frontera de Finanzas y ahí sube la cerca roja | "…preguntarle a Finanzas si tiene adeudos estatales… Bloqueado." | clic + cadena | 3 |
| P8 bitácora | 1:48.5–2:01.5 | UI PORT | Bajo el mapa, dos cadenas (SEJUVE y Finanzas); se borra un eslabón y no coinciden | "¿Y si alguien borra ese registro? La cadena se rompe…" | clic | 3 |
| P9 evidencia | 2:01.5–2:18.5 | UI PORT | El mundo sube; arts. sobre los arcos; la cadena se pliega en `evidencia.zip` | "…nadie cede su base… evidencia ISO 27001 en un clic." | clic | 3 |
| P10 2.76 M | 2:18.5–2:28.5 | SLIDE DE DATOS | Cámara quieta; "USD 2.76 M" en el cielo | "…frente a brechas que en Latinoamérica cuestan casi 3 millones de dólares." | cadena + clic | 2 |
| P11 piloto | 2:28.5–2:43 | MUNDO → SLIDE | Se abre al estado; se encienden tres postes; una de cada cinco luces | "…piloto de 90 días… más de 1 de cada 5 queretanos." | clic | 3 |
| P12 contador | 2:43–3:00 | SLIDE DE DATOS | El mismo encuadre que P1; el contador baja al cielo; lockup | "En este pitch ocurrieron más de un millón y medio… ARCO: verificar sin copiar." | clic, fin | 3 |

Hay **30 beats**, y 23.9 s son viajes de cámara (13 %). Todos van debajo de una frase puente: ningún viaje ocurre en silencio.

## 3. Fichas por escena

Convenciones:
- Beat = `delay/dur/hold → T`.
- Las coordenadas son del lienzo 1920×1080.
- Los zooms están en px por unidad del plano del mapa (`queretaro.ts`: 1000×1079 u, 5.6 u/km).

Encuadres reales, calculados de `mapa.tsx:camaraDe`:

| Encuadre | Zoom | Giro |
|---|---|---|
| `estado` | 1.34 | −3° |
| `zona` (las 4 sedes) | 35.8 | −82° |
| `par(RC)` | 51.8 | |
| `par(CEA)` | 22.5 | |
| `par(Finanzas)` | 44.4 | |
| `sede` (nuevo) | 140 | |

En `zona`, de izquierda a derecha, las sedes caen más o menos en x ≈ 270 (SEJUVE), 830 (RC), 930 (Finanzas) y 1650 (CEA). La cerca solo se lee en `par`.

**Regla de slide en plano continuo:**
- velocidad de cámara 0 desde 0.5 s antes de que aparezca la cifra hasta 1 s después de que se dice;
- el mundo al 25 % y sin blur;
- la cifra de 200 px (240 px el contador, nunca menos de 160 px), quieta ≥ 3 s;
- etiqueta de ≤ 8 palabras a 40 px;
- la fuente en un riel fijo: Geist Mono 22 px, x = 120, línea base 1020, formato `Institución · estudio · año · universo`;
- sale **hacia un objeto o hacia el HUD**, nunca a la nada.

### P1 · contador · SLIDE DE DATOS · 10 s
- **Beats.**
  - b0 `0/0/∞` (pre-roll, no cuenta): el estado de noche, el cielo vacío.
  - b1 `0/1.2/8.8` → 10: clic, el contador arranca **en 0 con este clic** (no al abrir la página: hoy la fórmula de analytics usa el tiempo desde que se abre).
- **Cifra.** 10,274 intentos/s → **324 mil millones** en 2024, **México**. Fuente: Fortinet FortiGuard Labs. Etiqueta: *"intentos de ciberataque en México · al ritmo promedio de 2024"*.
- **Cómo se ve.**
  - Geist 600 a 240 px, `tabular`, en una caja fija de 9 dígitos.
  - Se actualiza 10 veces por segundo, no en cada cuadro.
  - Los tres últimos dígitos en `muted`, para que el ojo fije los miles.
  - La cámara está en `estado` con zoom 1.20, quieta (sin deriva ni puntero).
- **Qué no se muestra:** rojo, puntos de ataque sobre el mapa (el dato es nacional y no se geolocaliza), "/s" grande, `324,000M` (se confunde con *billion*).
- **Ideas.**
  - **A · el horizonte:** el número es el cielo sobre el estado.
  - B · HUD de esquina desde el segundo 0.
  - C · lluvia de puntos sobre el país.
  - **Elijo A:** es la única que se lee como slide sin salir del mundo. B no se lee desde el fondo y C geolocaliza impactos que no son de Querétaro.
- **Transición a P2.** En 0.8 s (`ease.inOut`) el número se encoge al HUD en (1800, 72), 56 px, *"INTENTOS · MX"*, y **sigue corriendo** todo el pitch.

### P2 · la copia · HÍBRIDA · 18 s
- **Beats.**
  - c1 `0.1/1.4/4.3` → 5.8: el PDF.
  - c2 `0/1.6/4.2` → 5.8: las copias.
  - c3 `0/0.8/5.6` → 6.4: "¿?" y la fuga.
- **c1.** Un PDF abstracto (220×280, "MUESTRA", sin imitar credenciales) entra por la izquierda a y = 540. Tres fichas (ID, CURP, domicilio) caen y se funden en él.
- **c2.** El PDF se parte en 4 rombos **grises sin sello**: son copias, no consultas, así que no son azules. Vuelan por `salto()` hasta el punto de la capital. A escala de estado, las 7 sedes son un punto, y eso es lo que pasa de verdad. Empuje de cámara 1.20 → 1.6 en 1.6 s.
- **c3.** El HUD agrega la línea `COPIAS · ¿?`. Una copia se separa y sale del cuadro con una estela **marino, no roja**: una fuga no es una consulta bloqueada.
- **Cifra propia opcional:** 5 × 3 = 15 documentos del equipo, en el riel *"formulario de inscripción del equipo, nov. 2026"*.
- **Ideas.**
  - **A · el PDF se clona sobre el mapa.**
  - B · la slide aburrida de DISENO, que luego se rompe y deja ver el mapa. Es un corte disfrazado.
  - C · el formulario real del hackatón. Se descarta: señala al organizador.
  - **Elijo A:** la copia nace dentro del mundo y en el mismo sitio donde después nace la consulta, así que se pueden comparar.
- **Transición.** Las copias encimadas sobre la capital crecen en z y se vuelven la torre de P3.

### P3 · 12.6 · SLIDE DE DATOS · 7 s
- **Beat.** d1 `0.2/1.4/5.4` → 7. Cámara quieta y mundo al 25 %.
- **Cifra.** **12.6** trámites por persona al año, **1.er lugar nacional**. Fuente: INEGI, ENCIG 2025 (publicada en mayo de 2026); universo: personas de 18 años o más en localidades urbanas de 100 mil habitantes o más. CountUp de 0 a 12.6.
- **Cómo se ve.** Torre de 12 hojas enteras más una cortada al 60 % (cada una de 120×14 px en z) sobre la capital. El decimal se entiende sin leerlo.
- **Qué no se muestra:** el 9.5 nacional ni el "+32.6 %". La verificación dice: *"no encontré el promedio nacional 2025"*.
- **Ideas.**
  - A · hojas que caen en las cuatro sedes. Falsea la unidad, porque 12.6 es por persona, no por sede.
  - B · la cámara sale al mapa de México con una columna por estado. Rompe el mundo y faltan 31 cifras verificadas.
  - **C · la torre sobre la capital.**
  - **Elijo C.**
- **Transición a P4.** La cifra sale en 0.5 s y la torre se queda para el viaje.

### P4 · cuatro sedes · MUNDO (viaje) · 17.5 s
- **Beats.**
  - e1 `0/3.2/4.4` → 7.6: el viaje.
  - e2 `0/1.2/3.0` → 4.2: las pilas.
  - e3 `0.3/1.5/3.9` → 5.7: la fusión.
- **e1, el viaje caro.** `mezclar(estado → zona)`: zoom 1.34 → 35.8, giro −3° → −82°.
  - Entre `cerca` 0.35 y 0.5 se cruzan el bitmap del estado y el parche de la capital (§7).
  - Desde `cerca` 0.55 aparecen las sedes (`verSedes`); DIF, AMEQ y USEBEQ quedan al 0.25.
  - Debajo va la frase puente: *"Cada trámite pide los mismos documentos…"*.
  - Aterriza en **"cuatro dependencias"**.
- **e2.** La torre se reparte en cuatro pilas, de unas 3 hojas cada una, que viajan a SEJUVE, RC, CEA y Finanzas. Ya no son la cifra: son copias, y van en gris.
- **e3.** Titular en la caja fija (x = 120, y = 112): **"Copiar para verificar."**. Tres pictogramas (copia, reloj, candado) se funden en uno, sobre la voz *"No son tres problemas: es un solo fallo"*.
- **Ideas.**
  - **A · el zoom continuo con LOD.**
  - B · paneo lateral por las cuatro sedes ya en `zona`, con un cruce desde el estado.
  - C · la cámara pasa de una sede a otra en `par` cuatro veces. Marea y cuesta 8 s.
  - **Elijo A:** es el plano que justifica la tesis. B es su plan B.
- **Transición.** Las pilas se quedan en su sitio y P5 las congela.

### P5 · ARCO · MUNDO · 22.5 s
- **Beats.**
  - f1 `0/1.8/0.8` → 2.6: lockup.
  - f2 `0/1.2/5.0` → 6.2: la analogía (**recortable R1**).
  - f3 `0/2.2/7.3` → 9.5: los arcos.
  - f4 `0/1.0/3.2` → 4.2: el sí.
- **f1.** El lockup ARCO entra en la caja del titular (desde `doc/brand/final/`, sin redibujar). Las pilas bajan al 40 % y cada una recibe un rótulo **"+0"**.
  - Las pilas **no desaparecen**: ARCO no borra las copias que ya existen, evita las nuevas.
- **f2.** Inserto en el cielo, a 120 px: tarjeta → terminal → "aprobado". Va en trazo marino, sin palabras salvo "aprobado".
- **f3.** Se dibujan las rutas SEJUVE→RC y SEJUVE→CEA (`pathLength`, 4 px, `brand-3`). Debajo, la etiqueta `POL-SEJUVE-RC-001 · art. 64 fr. II` en mono 22 px. **Entre SEJUVE y Finanzas no hay ruta.** La cámara baja medio paso hacia SEJUVE (zoom 35.8 → 60, 2.2 s) en *"cuando SEJUVE necesita saber…"* y aterriza en **"no pide documentos"**.
- **f4.** Un sello verde con palomita sube un instante desde RC y regresa en **"sí"**. Es solo un adelanto: el flujo completo es P6.
- **Ideas.**
  - **A · arcos sobre el mapa real.**
  - B · el glifo de ARCO se abre en acueducto sobre la capital (la metáfora de DISENO), y sus arcos caen y se vuelven las rutas.
  - C · un diagrama abstracto de 4 nodos. Es otro mundo, así que es un corte.
  - **Elijo A, con un guiño a B:** el glifo del lockup se dibuja trazo a trazo y su arco central "cae" sobre la ruta SEJUVE→RC (1.2 s extra, solo si hay holgura).
- **Transición a P6.** La cámara sigue bajando hacia la huella de SEJUVE.

### P6 · ventanilla · UI PORT · 16.5 s
- **Componentes reales:**
  - `components/panel/verificar/verify-view.tsx` → `VerifyForm({c, compact})`, `PurposeHeader` (en main también pide `codigos`), `VerifyResult`, `ResultRow`, `StepTrack`.
  - Interfaz `VerifyController` en `use-verify.ts:50`.
- **Estado inicial.** Un controlador **guionado**, que es un objeto calculado a partir de `p`: `folio = F.slice(0, n(p))`, `pressing`, `phase`, `rows`. No se usa `useVerify`, porque su `setTimeout` no se puede adelantar ni regresar.
- **Datos sintéticos:** folio `SEJ-2026-3f9a1c7e5b2d` (`FOLIO_RE`); CURP `XXAA050312HQTXXXA1` (`lib/arco/mock.ts`, `MOCK_APPLICANTS.elegible`).
- **Beats.**
  - g1 `0/2.4/0.6` → 3: entrar.
  - g2 `0/2.0/1.5` → 3.5: tecleo y clic.
  - g3 `0/2.2/0` → 2.2, cadena: salir.
  - g4 `0/1.5/1.6` → 3.1: regreso verde.
  - g5 `0/0.8/1.7` → 2.5: el cero.
- **g1, la losa se endereza.**
  - Cámara a `sede`: zoom 60 → 140 sobre `ANCLA.sejuve` (164.1, 677.8). El resto de las sedes queda al 0.2.
  - La tarjeta HTML nace **acostada en la huella de SEJUVE**: su transform es la matriz de la placa `P.m(grosor)`, trasladada a la huella y escalada a unas 3×2 u.
  - Se interpolan los 6 términos de la matriz hasta la identidad en (120, 160), con un tamaño de 1100×760 y escala interna ×1.8.
  - El mapa queda detrás con un velo sólido `bg-background` al 85 % (sin blur).
- **g2.**
  - El cursor fantasma, que es nuevo (`<Pointer>`; no existe en el repo), entra por la izquierda hasta el folio en 0.6 s, espera `ACTION_GAP` (0.7 s) y teclea a 25 ms por carácter.
  - La CURP **ya viene precargada y enmascarada** ("CURP · en el expediente"), porque teclearla no aporta nada y la deja en pantalla.
  - Clic en *Verificar*: `pressing` 180 ms y luego `phase: "consultando"`.
- **g3.** La inversa de g1: la tarjeta se acuesta en la huella y la cámara regresa a `zona`.
- **g4.**
  - **Dos rombos azules sellados salen en paralelo** a RC y CEA. El mapa del login los manda en serie; el producto los manda en paralelo (`panel/lib/api.ts`).
  - Usa las fases reales de `guion.ts` (bajada 0.99, decide 1.62, vuelta 2.61) comprimidas a 1.5 s.
  - Los sellos verdes regresan punteados.
  - La losa vuelve a levantarse 0.9 s con `VerifyResult compact`: dos renglones, *"Confirmado por Registro Civil · firmado 14:02"* y *"Confirmado por CEA"*.
- **g5.** Debajo de `INTENTOS` el HUD agrega **`DOCUMENTOS COPIADOS · 0`** (`foreground`, no verde). Es la misma redacción que el pie de `/acceso/` ("0 documentos recibidos por SEJUVE").
- **Qué se oculta de la UI real:**
  - `Quota` y la pista (`compact` ya lo hace);
  - el link "Generar folio";
  - la etiqueta "capturado por el guion" de 11 px, que se sustituye por el rótulo global "Simulación";
  - el renglón "Trámite…" de 12 px;
  - "Nuevo trámite";
  - el comprobante en `Sheet`: hace portal a `body`, fuera del lienzo escalado. Si se muestra, va en línea.
- **Ideas.**
  - **A · la losa:** el piso se levanta y es la ventanilla.
  - B · un letrero que crece desde la cabeza del poste, de frente (escala 0.04 → 1). Más barato.
  - C · atravesar la huella con `clip-path: circle()` hasta que llena la pantalla.
  - **Elijo A:** es la única que dice "la ventanilla vive en el mapa". B es su plan B y cuesta la mitad.
- **Transición a P7.** La losa se acuesta otra vez y la cámara va a `par(Finanzas)`.

### P7 · Finanzas · UI PORT (mapa) · 17 s
- **Componentes reales:**
  - `marcas.tsx` → `Cerca`: cilindro rojo de radio 26 px alrededor de la base de Finanzas, que sube hasta la cabeza + 14 px y luego baja al 28 %.
  - `escena.ts:salto` con `tope = 1 − u(26)/d`.
  - Opcional: `AttackPane` de `components/panel/demo/demo-stage.tsx`, que no se exporta y dice "predial", así que hay que corregirlo.
- **Beats.**
  - i1 `0/2.4/3.4` → 5.8: viaje.
  - i2 `0/1.2/0.3` → 1.5, cadena: llegada.
  - i3 `0/0.6/9.1` → 9.7: rótulo y pausa táctica.
- **i1.** Cámara de `zona` a `par(Finanzas)`, zoom 44.4, sesgo −0.16 → +0.16. Sobre la huella de SEJUVE aparece un rótulo chico: *"cliente alterado · SEJUVE → Finanzas · adeudos fiscales estatales"*. Sale el rombo.
- **i2.** **El rombo llega a la frontera de Finanzas**. A 0.7 de la bajada se levanta la cerca. El rombo choca contra el tope y cae. La cabeza de Finanzas pasa a disco con barra. Es **el primer rojo del pitch**.
- **i3.** Ruta roja discontinua. `POLICY_NO_PURPOSE` en mono 24 px junto a la cerca. Rótulo **"Bloqueado por Finanzas · sin fundamento"**. Pausa táctica dentro del hold.
- **Verdad:** la consulta **sí llega** a Finanzas (con la CURP sellada) y es Finanzas quien la rechaza. La cerca está en su frontera, no a medio camino. No usar el estado `politica_local` de Verificar: dice "Bloqueado en SEJUVE", que es el caso contrario.
- **Ideas.**
  - **A · cerca en la frontera.**
  - B · la losa de P6 otra vez, con un renglón de bloqueo en Verificar. Cuesta otra losa y repite.
  - C · Finanzas cierra su poste como un candado. Es menos legible: el candado ya significa "cifrado".
  - **Elijo A:** ya existe y es la idea del login.
- **Transición a P8.** La cerca baja y el mundo entero se desliza hacia arriba.

### P8 · bitácora · UI PORT · 13 s
- **Componentes reales:**
  - `components/panel/integridad/integrity.tsx` → `ChainRibbon({node, result, sweeping, max})`;
  - `panel/lib/ledger.ts` → `tamperDelete`, `verifyChain`, `reconcile` (SHA-256 real).
- **Datos:** el ledger se arma con eventos fijos con `getPanelStore().inject(events, 0)`. Ninguna entrada muestra el valor del sí/no, porque la bitácora no lo guarda.
- **Beats.**
  - j1 `0/2.2/0.8` → 3: bajada.
  - j2 `0/1.0/2.0` → 3: borrado.
  - j3 `0/1.2/5.8` → 7: ruptura (incluye la pausa táctica de 1.5 s).
- **j1, el subsuelo.**
  - Todo el mundo se traslada −1080 px en Y con un solo transform.
  - Por debajo del canto de la placa aparece una banda oscura con **dos `ChainRibbon max={11}`**: SEJUVE en y 420–540 y Finanzas en y 600–720, de x 120 a 1800.
  - Un hilo fino une las entradas con el mismo `tx_id`.
  - Un poste fino baja desde la huella de cada sede hasta su cinta.
- **j2.** El cursor entra por la derecha y selecciona el eslabón del intento bloqueado (rojo, porque es un bloqueo). Se ejecuta `tamperDelete`.
- **j3.** Barrido `sweeping` de 1.2 s. El eslabón siguiente se parte con `spring.snappy` y aparece *"Ruptura en seq N"*. Del lado de Finanzas, el hilo queda suelto: *"1 entrada sin pareja"*.
  - **La ruptura no va en rojo** (el rojo es solo para el bloqueo): va como grieta en blanco/marino con hueco visible.
- **Qué se oculta:** `BitacoraView`, que es una tabla densa con filtros (no se porta), y el testigo externo (`compact`).
- **Ideas.**
  - **A · el subsuelo con un translate.**
  - B · el mapa se inclina de canto (rx 46° → 88°) y las 7 copias del canto se ven como estratos. Es frágil y caro.
  - C · la cámara sigue el poste hacia abajo.
  - **Elijo A:** se entiende como "debajo del mapa" y cuesta un translate.
- **Transición a P9.** El eslabón íntegro más cercano se pliega en un paquete.

### P9 · evidencia · UI PORT · 17 s
- **Componentes reales:** `components/panel/evidencia/evidence.tsx` → `EvidencePanel`, `FILES`, `IsoControlList` (`panel/lib/zip.ts` arma el zip con sha reales).
- **Beats.**
  - k1 `0/1.6/4.6` → 6.2: subida (**recortable R3**).
  - k2 `0/1.2/4.6` → 5.8: artículos.
  - k3 `0/1.4/3.6` → 5: el zip.
- **k1.** El mundo sube +1080 hasta `zona` y cada sede conserva su pila congelada. Voz: *"nadie cede su base ni su padrón"*.
- **k2.** Un sello de goma marino cae sobre cada ruta con *"art. 19 · proporcionalidad"* y *"art. 64 fr. II"*. El 33 queda pendiente de Perea (§8).
- **k3.** Las dos cintas, plegadas, entran a un ícono `FileArchive` de 160 px: `evidencia.zip`, con 3 nombres de `FILES` y los chips `A.8.15 · A.8.24` a 26 px.
- **Ideas.**
  - **A · la cadena se pliega en zip sobre el mapa.**
  - B · un acuse de papel que sale de la huella de RC (el acuse de DISENO).
  - C · un clic en el botón real de `EvidencePanel`, a pantalla completa.
  - **Elijo A:** el objeto viene de la escena anterior. C sirve para Q&A.
- **Transición a P10.** El zip se encoge al HUD y la cámara se queda quieta.

### P10 · 2.76 M · SLIDE DE DATOS · 10 s
- **Beats.**
  - l1 `0/2.2/0` → 2.2, cadena: la cámara se aleja a media altura (zoom 35.8 → 12).
  - l2 `0/1.4/6.4` → 7.8: conteo.
- **Cifra.** **USD 2.76 M**, costo promedio de una brecha en Latinoamérica. Fuente: IBM/Ponemon, *Cost of a Data Breach* 2024. La voz dice "**casi** 3 millones".
- **Qué no se muestra:** 258 días ni 60 % (la voz no los dice, y junto a la cifra de LATAM parecerían latinoamericanos), la palabra "ahorro" ni la cifra de corrupción.
- **Ideas.**
  - A · etiqueta de precio colgada sobre la pila de una sede. Atribuye el costo a esa dependencia.
  - **B · el cielo, sobre todo el estado.**
  - C · una pila se dispersa y sus hojas forman el número. Es otra fuga dramatizada y +3 s.
  - **Elijo B:** las cifras de amenaza y de costo no se le cuelgan a ninguna sede.
- **Transición a P11.** La cifra sube y sale; la cámara sigue abriendo.

### P11 · piloto · MUNDO → SLIDE · 14.5 s
- **Beats.**
  - m1 `0/2.5/2.9` → 5.4: apertura (**recortable R4**).
  - m2 `0/1.2/3.3` → 4.5: los tres postes.
  - m3 `0/1.4/3.2` → 4.6: una de cada cinco.
- **m1.** `mezclar(→ estado)`: zoom 12 → 1.34, giro −82° → −3°, cruce del parche al bitmap del estado. Sobre la capital aparece un pequeño rótulo *"Centro de Datos del estado"*, sin ubicarlo: no sabemos dónde está.
- **m2.** Se encienden los postes de SEJUVE, RC y CEA y aparece una barra de 90 días en y = 980. Finanzas se queda apagada.
- **m3, la slide.** La cámara se detiene.
  - Dentro de la silueta, una rejilla de 1,000 puntos (12 px, paso de 26 px). Se encienden 213 con un patrón **visiblemente regular** (filas) y explícitamente no geográfico.
  - Cifra en el cielo: **"más de 1 de cada 5"**, y debajo *"queretanos tiene de 18 a 29 años"*.
  - Riel: *"CIJ, diagnóstico con base en el Censo 2020 (INEGI)"*.
  - Los 504 mil no se muestran: la verificación los deja en "plausible, sin verificar".
- **Ideas.**
  - **A · la rejilla de luces.**
  - B · cinco siluetas de persona, una encendida. Se lee muy bien, pero dice 20 % y saca personas del mapa.
  - C · "504 mil" subiendo desde la capital. Usa la cifra sin verificar.
  - **Elijo A.**
- **Transición a P12.** Las luces se apagan y la cámara vuelve al zoom 1.20 de P1.

### P12 · contador · SLIDE DE DATOS · 17 s
- **Beats.**
  - n1 `0/1.0/7.0` → 8: el contador.
  - n2 `0/1.2/3.8` → 5: la rima.
  - n3 `0/1.0/3.0` → 4: fin.
- **n1.** El HUD `INTENTOS` crece de vuelta al cielo a 240 px **con el número vivo**, que hacia las 2:46 marca unos 1.70 M. Nunca un 1.85 M fijo.
- **n2.** Las cuatro pilas congeladas con "+0" se ven sobre la capital. Voz: *"…no van a encontrar copias"*.
- **n3.** Lockup blanco y *"Verificar sin copiar."*. El contador **sigue corriendo** debajo: ARCO no detiene intentos, y mostrarlo frenando sería falso.
- **Ideas.**
  - **A · rima con P1.**
  - B · el contador se queda en el HUD y entra el logo. No tiene pico.
  - C · los dígitos caen sobre las sedes y rebotan en los arcos. Dice que ARCO detiene ataques, y es falso.
  - **Elijo A.**

### Versión "con dos cortes"
1. **Corte 1 en 1:48.5** ("¿Y si alguien borra…?"): corte seco del mapa a `IntegrityPanel compact` a pantalla completa. El propio corte hace de golpe de "borrado". P8 y P9 suceden en esa pantalla real.
2. **Corte 2 en 2:18.5:** de esa pantalla al encuadre `estado` idéntico al de P1. P10, P11 y P12 suceden ahí.

Qué cambia:
- Se ahorran la capa del subsuelo con dos cintas, la subida de k1, el alejamiento de l1 y el segundo zoom de 27× de m1. Ese zoom ya no existe, porque el corte cae directo en `estado`.
- Devuelve unos 8.5 s de viaje. Como los viajes iban debajo de la voz, el pitch real solo baja 1.5–2 s, pero las frases puente quedan libres y se pueden subir los `hold` de las cifras.
- **No se corta en la ventanilla:** la losa es lo que da sentido a que el arco salga del mismo lugar.
- Queda **un solo zoom de 27×** (P4), y es el que se mide en §7.

## 4. Hilo conductor

**El cielo, con el contador de intentos** (P1 → HUD → P12): nace en el primer clic, nunca se detiene y vuelve a su tamaño al final. Le acompañan dos hilos más:
- **Las pilas de copias:** nacen en P2, se reparten en P4, se congelan con "+0" en P5 y siguen ahí en P12. Nunca desaparecen, porque ARCO no borra lo que ya está copiado.
- **`DOCUMENTOS COPIADOS · 0`:** nace en P6 y se queda en el HUD hasta el final.

El mundo no cambia nunca: la misma placa, el mismo giro y la misma luz. Lo único que cambia es la cámara.

## 5. Plan de fallo

**Si el presentador se adelanta** (clic a mitad de un viaje):
- No se salta al encuadre final, porque eso sería un corte.
- Lo que queda del viaje se comprime a `min(restante, 0.6 s)` con `ease.out`, y el clic se encola.
- Dos clics en menos de 0.4 s cuentan como uno.

**Si se atrasa:**
- `hold` infinito en manual; solo avanzan los beats de cadena.
- El mundo sigue vivo durante la espera (el contador corre, las rutas laten) pero **la cámara no se mueve**.
- La tecla `A` activa el modo automático con los `hold` de la tabla.

**Hacia atrás (←):** la cámara vuelve por el mismo camino a 2.4× (motor de DISENO).

**Recortables** (oraciones completas, tecla `S`):

| Recorte | Ahorro |
|---|---|
| R1 analogía (f2) | −6.2 s |
| R2 la regla de tres de P4 (e3 corto) | −5.5 s |
| R3 "nadie cede su base" (k1) | −6.2 s |
| R4 "Centro de Datos" (m1, se pasa a Q&A con Suárez y Taboada) | −5.4 s |
| R5 j3 corto ("…se rompe y lo detectamos") | −3 s |

Si va +10 s en el minuto 2: R5 + R3 + R4 = −14.6 s. Disparadores automáticos en la vista de presentador: más de +5 s al entrar a P4 → R2; más de +5 s al entrar a P5 → R1. **Nunca se recortan** P1, P7, P10 ni P12.

**Si algo no carga o se traba:**
- El chequeo previo mide fps durante un barrido de prueba del zoom de P4. Si da menos de 45 fps, el pitch arranca en **modo B** (bitmap) o **modo C** (video por tramos, §7) sin que se note en el escenario.
- Si muere la laptop: video de respaldo completo (`?headless`, el mismo método de `pitch-research.md` §2).

**Demo:** actuada por guion y determinista (decisión 2). No hay compuertas de red que congelen la cámara a mitad de un viaje.

## 6. Vista de presentador

- Cuenta atrás de 120 px y el desfase contra el plan ("+4 s").
- Plano x/12 · beat x/30.
- **Indicador de viaje en curso**: una barra que se llena mientras la cámara se mueve, para no hacer clic encima de ella.
- La nota del beat actual a 44 px, con la **palabra de aterrizaje subrayada**.
- La siguiente nota.
- Recortables tachados en cuanto se activan.
- El fps del mundo y el modo (A vector / B bitmap / C video).
- La última tecla recibida y hace cuánto.
- Sincronía por `BroadcastChannel`, como en DISENO.

## 7. Lista de construcción (por valor/costo)

**Por qué se traba hoy el zoom** (código de `components/acceso/mapa/`):
- La cámara no es CSS: es una proyección afín hecha en JS (`escena.ts:proyector`).
- En cada cuadro, el contorno (905 puntos) se pinta **9 veces**: la sombra, 7 copias del canto (`placa.tsx`) y la cara, más un `clipPath` y los 1,122 puntos de los límites. Son unos 10 mil vértices re-teselados por cuadro.
- De cerca, la placa mide decenas de miles de px de ancho, hasta unos 86 mil con el tope de `par`. Skia procesa el path entero antes de recortarlo. Con `non-scaling-stroke` y una GPU integrada de Windows, probablemente cae a ráster por CPU.
- Además, nunca hay un cuadro quieto: la deriva y el resorte de rx/ry, el re-render de React a 45 Hz y `rotulos.ts:colocar` corren en cada cuadro.
- `doc/design/mapa/MAPA.md` §4 ya lo advertía, y el PR #66 dice "no probado: animación continua".

**Cómo se evita, en orden:**
1. **Modo A, vector con LOD:**
   - rx/ry fijos en el pitch (sin puntero ni deriva);
   - un **parche vectorial de la capital** recortado offline (unos 150 vértices) que sustituye a la placa con `cerca` > 0.45, con un cruce de 0.4 s;
   - de cerca, solo la cara y una copia del canto;
   - la placa en su propio `<svg>`, actualizada por ref sin re-render de React;
   - las marcas en otro `<svg>` en coordenadas de pantalla.
2. **Modo B, bitmap con un transform único:**
   - Como la proyección es afín, `P.m(z)` es un `matrix()` de CSS válido.
   - La cara del estado se pre-rasteriza a 2048 px y el parche de la capital a 4096 px, como `<img>` en un `div` con `transform: matrix(...)` y `will-change: transform`. Todo lo hace el compositor.
   - El canto sale de 2–3 siluetas desplazadas en Y.
   - Las líneas finas van en vector y solo dentro del parche.
3. **Modo C, video por tramos:** `guion.ts` es una función pura de `t` y `?t=` ya existe. Con playwright se graba un tramo de 1080p60 por viaje, y el video va de fondo, pausado en su último cuadro durante el `hold`. La UI real va encima en el DOM. Sigue siendo honesto, porque el mapa ya está rotulado "Simulación".
4. **Plan D, sin zoom continuo:** tres cuadros fijos (estado, zona, par) con cruce y un dolly CSS de ×1.3. Equivale a "dos cortes" más dos cortes.

**Orden de construcción:**

| # | Pieza | Valor | Costo |
|---|---|---|---|
| 1 | **Spike del zoom de P4 en la laptop de la sala** (modos A y B, medido con CPU ×4 y `chrome://gpu`): decide todo lo demás | crítico | 1 día |
| 2 | Exportar `Diorama` y aceptar `cam?: Camara` y las consultas como datos (`SOLICITUDES`, `CLAVES`), en lugar de `guion.ts` (`mapa.tsx`) | crítico | bajo |
| 3 | Factor de escala para `ALTURA`/`RADIO` (`marcas.tsx:30`) y para el tope de rótulo de 26 px (`mapa.tsx:112`), ×1.5 | alto | bajo |
| 4 | HUD y cielo: contador con `CountUp` sobre un `MotionValue`, riel de fuente | alto | bajo |
| 5 | Controlador guionado de `VerifyController` y `<Pointer>` nuevo | alto | medio |
| 6 | Losa (interpolación de matriz) para P6, con plan B "letrero" | alto | alto |
| 7 | Consultas en paralelo y `Cerca` con rótulo nuevo; exportar y corregir `AttackPane` si se usa | alto | bajo |
| 8 | Pilas, torre y rejilla de luces (SVG en coordenadas de pantalla sobre `P.p()`) | medio | medio |
| 9 | Subsuelo con dos `ChainRibbon` y el ledger inyectado (solo en el plano único) | medio | medio |
| 10 | `evidencia.zip` plegado (`EvidencePanel` recortado) | medio | bajo |
| 11 | Grabación por tramos (modo C) y video completo de respaldo | seguro | medio |

**Datos:** `MOCK_APPLICANTS.elegible`, folio `SEJ-2026-3f9a1c7e5b2d`, una lista fija de eventos para el ledger y `EJEMPLOS` en `lib/rastreador/simulado.ts` si se quiere un guiño a `/mis-datos/` en el cierre.

## 8. Choques con el guion y corrección mínima (para Perea)

| # | Choque | Corrección mínima |
|---|---|---|
| 1 | **El guion tiene 476 palabras, no ~395, y dura 3:27–3:44.** Solución va +11–14 s y Viabilidad +19–22 s; la demo es lo único que sobra | Quitar unas 85 palabras: "Arquitectura de Resguardo…" (lo dice el lockup), "reflejo de nuestra actividad económica", "equipos de TI de tres personas" (no tiene fuente), y acortar la oración de SEJUVE, "Cada consulta aplica…", "Corre como software libre…" y "Proponemos un piloto…" |
| 2 | "En los **cinco segundos**… más de 50 mil": cuando se dice (t ≈ 8 s) el contador marca unos 82 mil | "En los segundos que llevo aquí parado…" |
| 3 | El ritmo de 10,274/s es de **2024**; la misma fuente da unos 2,596/s en el 1S 2025 | La etiqueta y la voz dicen "al ritmo de 2024", o se cambia al ritmo de 2025 (decisión de datos) |
| 4 | "Casi 2 millones" al cierre: a las 2:46–2:50 el contador marca 1.70–1.75 M | "Más de un millón y medio", o leer el número vivo |
| 5 | "Predial" es impuesto municipal; además `AttackPane` dice "¿debe predial?" y la función se llama `unauthorizedPredial` | "Adeudos fiscales estatales" (opinión de cumplimiento, art. 57 Bis CFE Qro), en el guion y en el componente |
| 6 | "Ningún dato salió de Finanzas" es cierto, pero la consulta sí llega con la CURP sellada | "Finanzas la rechazó: no hay fundamento, y no entregó nada"; en pantalla, la cerca en su frontera |
| 7 | "Cero datos guardados" (visual) y "cero datos personales": el sí/no es dato personal y la bitácora existe | "Documentos copiados: 0" y "cero documentos guardados" |
| 8 | La bitácora no guarda el valor del sí/no | Ninguna línea de bitácora visible lleva "sí" |
| 9 | "El custodio co-firma" no ocurre | En la demo firman STI y el DPO de SEJUVE, quórum 2 de 3; no decir co-firma |
| 10 | Demo "en vivo": aquí es actuada por guion | Rótulo "Simulación · corre en 4 laptops sin internet"; el producto real se muestra en Q&A |
| 11 | **Nuevo del plano continuo:** el mapa sugiere que la consulta viaja por la ciudad, y las sedes están en lat/lon de confianza "baja o media" (`DEPENDENCIAS.md`) | Rótulo de la escena: "ubicaciones aproximadas"; la voz nunca dice "viaja por la ciudad" |
| 12 | "~1 de cada 5" se atribuye a "INEGI Censo 2020", pero es de CIJ sobre el Censo; 504 mil está sin verificar; "alcance potencial" dentro de un piloto de un programa exagera | "Más de 1 de cada 5 queretanos tiene de 18 a 29 años", atribuido a CIJ; separar el piloto del alcance estatal |
| 13 | 9.5 nacional y +32.6 % no están verificados | Fuera de pantalla hasta citar la página del PDF de la ENCIG |
| 14 | "~3 millones" por 2.76 M; las tarjetas de 258 días y 60 % no se dicen | "Casi 3 millones"; quitar 258 y 60 de la pantalla |
| 15 | "Arts. 19 y 33": el 33–34 es notificación de vulneraciones, y ARCO no notifica | Confirmar el 33 o usar "19 y 64 fr. II" |
| 16 | "Semanas de auditoría a segundos" no tiene fuente | "Exportable con un clic" |
| 17 | "No van a encontrar nada": quedan la bitácora y las copias que ya existían | "No van a encontrar copias nuevas" o "…no van a encontrar copias" |
| 18 | La ruptura de la cadena en rojo choca con la marca (rojo solo para el bloqueo); DISENO usa ámbar y el brief dice sin ámbar | Ruptura como grieta en blanco/marino; cursor blanco, sin ámbar |

## 9. Las 3 decisiones que Felipe tiene que tomar para arrancar

1. **Motor del mapa, decidido con el spike de un día en la laptop real:**
   - modo A (vector con LOD);
   - modo B (bitmap con un transform único);
   - modo C (video por tramos con la UI encima).

   Propuesta: A + B construidos y C siempre grabado como respaldo. Si B no pasa de 45 fps, el pitch va en "dos cortes" con C.
2. **Demo actuada por guion (determinista, rotulada "Simulación"), o vivo con compuertas.** En plano continuo, una compuerta congela la cámara a mitad del viaje y se ve como un error. Propuesta: guion en el pitch y producto real en el Q&A.
3. **Plano único completo, o dos cortes desde el inicio.** Propuesta: construir primero la versión de dos cortes (P1–P7 continuos, con un solo zoom de 27×) y sumar el subsuelo y el segundo zoom (P8–P11) solo si el spike y el tiempo alcanzan. Las dos versiones comparten el 85 % de las piezas.
