# Juez de interfaz: panel A, B y C

Juicio independiente de las tres versiones del panel de ARCO, mirando las pantallas servidas con datos simulados (A en :3301, B en :3302, C en :3303). Lo que más pesa es la **limpieza**: el dueño se quejó de pantallas con demasiado texto y cosas que distraen.

Capturas en `/private/tmp/claude-502/-Volumes-Nuevo-vol-Trabajo-Proyectos-hackaton-cripto-2026/e3b2f566-f31f-4fab-9cf1-76a3354da615/scratchpad/juez-interfaz/` con el nombre `<A|B|C>-<vista>.png`. Cada vista se capturó a 1366×768 en tema claro; verificar y bitácora también a 1920×1080, en oscuro y a 390 de ancho; `-full` es la página entera.

**Nota sobre el método.** El primer intento con `foto.sh` (Firefox sin ventana) dispara la captura al terminar de cargar: B salió con el área de contenido vacía y ningún estado `?estado=` alcanzó a pintarse en ninguno de los tres (los PNG quedaron en `firefox-intento1/`, no cuentan como defecto). Las capturas válidas se tomaron con Brave sin ventana por el protocolo de depuración, esperando 4 a 9 s por página. Un segundo intento mal parametrizado está en `descartar/` y tampoco cuenta.

---

## 1. Limpieza y densidad

Conteo en **verificar vacío a 1366×768** (bloques de texto de apoyo = párrafos o notas que explican, sin contar etiquetas de campo):

| | A | B | C |
|---|---|---|---|
| Título de la vista | 1 (en el encabezado) | 3 (migas "SEJUVE / Verificar", antetítulo en mayúsculas "SEJUVE · OPERADORA DE TRÁMITE", título grande "Verificar a un solicitante") | 2 (migas y "SOLICITUD DE VERIFICACIÓN") |
| Bloques de apoyo | 4 (dos ayudas de campo, "Lo que va a salir", "Aquí aparece una fila…") | 6 (lead bajo el título, dos ayudas, "Lo que va a salir" en tabla, vacío del resultado, nota de la barra lateral "No ve la bitácora…") | 5 (dos ayudas, tarjeta de finalidad con fundamento, "Lo que va a salir" en tres filas, vacío de "CONSTANCIA") |
| Niveles tipográficos | 4 | 6 (antetítulo mono en mayúsculas, H1 de 36px, lead, etiqueta mono en mayúsculas, etiqueta, ayuda) | 5, con mayúsculas espaciadas en casi cada etiqueta ("FOLIO DEL TRÁMITE", "CURP", "CUENTA CEA") |
| ¿Se ve el botón principal sin bajar? | **Sí** (y≈600) | **No**, ni a 1920×1080 (`B-verificar-vacio-1920.png`, el botón queda bajo la tabla "Lo que va a salir") | **No** a 1366 (y≈933 en `C-verificar-si-full.png`) |

En el resto de las vistas el patrón se repite:

- **A** pone el título solo en el encabezado y entra directo al contenido (`A-equipo.png`, `A-nodo.png`, `A-integridad.png`). Le sobra poco: las pastillas ISO por fila en la bitácora (`A-bitacora.png`), las notas al pie con números de issue ("(#15)", "(#16)", "(#20)", "(C21)") y los chips "Sellada — Enviada — Firmada" en cada resultado. Para dejarla limpia habría que quitar cerca de un 15 %.
- **B** repite en **cada** vista el bloque antetítulo + H1 + lead + filete (`B-bitacora.png`, `B-equipo.png`, `B-nodo.png`, `B-evidencia.png`, `B-integridad.png`). Son 150 px y tres líneas que dicen lo mismo que la miga de pan. Se suman la nota de segregación fija en la barra lateral ("No consulta a ningún ciudadano") y notas técnicas al pie ("Falta en el backend: GET /api/node/status…"). Habría que quitar cerca de un 30 %.
- **C** mete casi todo en tarjetas con cabecera en mayúsculas espaciadas ("LIBRO DE REGISTRO · NODO SEJUVE", "PARA EL AUDITOR · ISO/IEC 27001", "MANIFIESTO DE CRUCE"), además de antetítulo + H1 + lead, sellos tipo etiqueta ("BITÁCORA SIMULADA EN ESTE NAVEGADOR", "ARMADO EN ESTE NAVEGADOR · EL PAQUETE FIRMADO POR EL NODO ES #18", "MTLS · ESTADO NO EXPUESTO (#20)" repetido cuatro veces en `C-nodo.png`) y metadatos en mono dentro del resultado ("asiento tx 5e6d7597…"). La bitácora gasta unos 300 px en una cadena decorativa antes de la tabla (`C-bitacora.png`). Habría que quitar cerca de un 30–35 %.

**Notas:** A 4 · B 2 · C 2.

## 2. Jerarquía y lectura

- **A:** un solo foco por pantalla. En verificar, el formulario va a la izquierda con un botón grande y la respuesta a la derecha, encabezada por un veredicto en una frase (`A-verificar-si.png`, `A-verificar-no.png`). En equipo y nodo, cuatro cifras grandes y una tabla. Se entiende en 3 segundos.
- **B:** el H1 de 36px se lleva toda la atención en todas las vistas, aunque en una herramienta de trabajo diaria no aporta. El resultado sí está bien jerarquizado: una banda con el veredicto y luego una fila por dependencia con su riel de pasos (`B-verificar-si.png`). Es el resultado mejor resuelto de los tres, pero queda debajo de un encabezado que lo empuja.
- **C:** hay varias cajas con cabecera compitiendo (solicitud, lo que va a salir, constancia), y como todo lo secundario está en mayúsculas, nada destaca. El veredicto se lee bien, pero el ojo se pierde entre los rótulos.

**Notas:** A 4 · B 3 · C 3.

## 3. Pantallas de trabajo real

| Vista | A | B | C |
|---|---|---|---|
| **Verificar** (operadora) | La mejor: todo en una pantalla y el botón siempre visible. Los estados están bien escritos: "no" lleva al CTA "Marcar para revisión documental" (`A-verificar-no.png`). En el estado de política, el chip "✓ Firmada" en rojo junto a "Bloqueado" confunde (`A-verificar-politica.png`) | El resultado es el más claro. El botón queda fuera de la pantalla a 1366 y a 1920, un fallo grave en la vista que más se usa. El estado sin respuesta está bien ("Reintentar (cuenta como otra consulta)", `B-verificar-sinresp.png`) | Constancia bien armada, pero el botón queda fuera de la pantalla a 1366. Buen estado "falta la cuenta" (`C-verificar-falta.png`) |
| **Mis trámites** | Vacío limpio con CTA (`A-tramites.png`). Se pierde al recargar | La mejor tabla: hora, folio, CURP enmascarada, resultado y "Marcar" en la misma fila (`B-tramites.png`). Ojo: guarda en `sessionStorage` y en la captura conservó los trámites de pestañas anteriores | Vacío correcto, pero con antetítulo + H1 + lead |
| **Bitácora** (DPO) | Tabla densa con filtros arriba, pero a 1366 desborda: la columna "Controles" se corta (`A-bitacora.png`). A 1920 cabe y suma un panel de controles con evidencia (`A-bitacora-1920.png`) | También desborda (la columna Hash se corta y el texto de ayuda del buscador queda truncado) | La tabla con menos columnas y la única que cabe, con contadores en los filtros y "Cadena íntegra · 1-45 / Verificar y conciliar" en línea. Pero la cadena decorativa y la caja de sellos se comen la primera pantalla |
| **Integridad / evidencia** | Directa: botón arriba y lista de archivos con el control ISO (`A-evidencia.png`). Un fallo: "A.5.24 · A.5.24" sin nombre | Parecida a A, más aireada. Pone "Restaurar la base de demo" en una pantalla de trabajo (`B-integridad.png`) | Evidencia en tres pasos numerados y huella SHA-256 por archivo (`C-evidencia.png`): la más completa, también la más cargada |
| **Equipo** (supervisor) | Cifras y gráfica de consultas por minuto, pero la tabla muestra una sola persona con "0 / 30" mientras arriba dice "12 respuestas firmadas" (`A-equipo.png`) | La mejor: cuatro cifras y una tabla con barra de cuota por funcionario, limpia (`B-equipo.png`) | Buena tabla con barra de cuota. Tarjetas de KPI con borde y nota "(falta #15 para guardarlos)" |
| **Nodo** (admin) | Limpia y honesta: versión, vencimiento, firmas y pares (`A-nodo.png`) | Muestra "vence en 90 días" y "Alcanzable: sí" y abajo aclara que esa API no existe: dato inventado que contradice su propia nota (`B-nodo.png`) | La más útil: configuración, pares, incidentes técnicos recientes y la acción "Refrescar configuración" (`C-nodo.png`). Le estorban los sellos "(#20)" |

**Notas:** A 4 · B 3 · C 3.

## 4. Estructura y navegación

Los tres usan la misma base (barra lateral de shadcn, nav por rol, selector de rol en el pie, buscador ⌘K, banda "MODO DEMO" arriba). Las diferencias:

- **A:** tarjeta "NODO SEJUVE / Oficial de Protección de Datos" arriba y persona con nombre ("Marta Ríos") abajo. En demo y red la barra lateral se pliega a riel de iconos (`A-red.png`); B y C hacen lo mismo en su escenario. El encabezado solo lleva el título y el estado.
- **B:** "NODO SEJUVE" con filete azul y migas "SEJUVE / Verificar". Suma la nota "No ve…" fija en el pie de la barra lateral.
- **C:** tarjeta de dos campos "NODO SEJUVE | ROL Operadora", la más compacta y explícita. Migas con la dependencia. El grupo de nav se titula con el nombre largo del rol en mayúsculas.

**Notas:** A 4 · B 3 · C 4.

## Con la matriz de 8 roles

La matriz (`docs-arco-matriz-permisos-roles.md` §2, §4, §5, §9) agrega cibersec/red team, firmantes 2-de-3, auditor/testigo externo y ciudadano, y hace que el alcance cambie por dependencia: hay un DPO por dependencia y operadores de cualquier dependencia.

- **Los tres modelan la nav igual:** un registro `rol → lista de entradas` (`e1-panel/web/src/components/panel/lib/model.ts` `NAV`, `e2-panel/.../lib/roles.ts` `ROLES[].nav`, `e3-panel/.../lib/roles.ts` `NAV`). Como cada persona ve solo su lista (2 a 6 entradas), pasar a 8 roles **no** alarga el menú de nadie. Ninguno necesita rehacer su navegación. Lo que hay que rehacer en los tres es **la dependencia fija**: A la lleva en los `officer: "sejuve:…"` y los títulos, B la tipa como literal (`nodo: "sejuve"`), C la tiene en una constante (`NODE_HOME`). B es el más rígido porque la fija en el tipo.
- **"Quién soy, en qué dependencia y qué puedo hacer":** el patrón más claro es la tarjeta **NODO | ROL** de C. Escala a "CEA | DPO" o "Finanzas | Cibersec" sin texto extra y se puede volver el selector de dependencia. A lo dice casi igual de bien (tarjeta de nodo + persona). B lo dice con una frase de "no ve" por rol: con 8 roles son 8 frases más, justo lo contrario de lo que se pidió.
- **Roles que no caben en este armazón:** el **ciudadano** (rastreador público, sin sesión institucional) y el **auditor/testigo externo** (fuera de la dependencia, solo integridad sin contenido) no deberían entrar por esta barra lateral. Cualquiera de los tres los resuelve igual: una superficie aparte (ciudadano) y un rol de solo lectura con integridad y evidencia (auditor). El **firmante** sí cabe como rol con una sola vista ("Políticas por firmar") y **cibersec** como rol con "Ataques", "Incidentes" y "Reporte de pentest".
- **Selector de rol en demo:** los tres lo tienen como menú en el pie de la barra lateral. Con 8 roles un menú sigue bastando. Conviene agruparlo por dependencia (SEJUVE: operadora, supervisor, DPO, admin; Finanzas: DPO; Estado: cibersec, firmante, auditor). A y C ya muestran nodo y rol juntos y lo adaptan con menos esfuerzo.
- **Buscador ⌘K:** en los tres sirve para saltar a las vistas del rol actual. No es un problema con más roles.

Conclusión para este eje: **ninguno se rompe**. C trae el mejor indicador (NODO | ROL) y B el que peor escala (nota por rol y nodo fijado en el tipo). A aguanta bien si adopta la tarjeta de C.

## 5. Consistencia del sistema

- **A:** un solo idioma visual: tablas con el mismo radio, cifras grandes con etiqueta debajo, insignias pequeñas. Tropieza con los chips "Sellada/Enviada/Firmada" y con la caja ámbar "Intento" del estado alterado, que parecen de otro sistema. En oscuro, el botón principal se vuelve azul pálido (`A-verificar-si-oscuro.png`) y pierde peso.
- **B:** muy coherente: siempre el mismo encabezado, las mismas tablas y el mismo riel de pasos. Es el más "una sola herramienta", aunque esa coherencia la pone justo el bloque que sobra.
- **C:** mezcla tarjetas con cabecera y sin ella, cifras con caja (equipo) y sin caja (demo), insignias rectangulares tipo sello y redondas. La demo ignora `?tema=oscuro` y sale en claro (`C-demo-paso2-oscuro-1920.png`; puede ser intencional para el proyector, pero no está dicho en pantalla). En oscuro, la banda superior sigue en azul marino, cuando el brief pide fondos negros neutros (también pasa en A).

**Notas:** A 4 · B 4 · C 3.

## 6. Defectos visibles

Comunes a los tres: el texto de los datos simulados dice "**póliza**" donde debe decir "política" ("No hay póliza para ese propósito", "Una consulta se bloqueó por póliza" en B, "por póliza" en C). Además, a 390 todas las tablas de bitácora se recortan a la derecha sin aviso (`*-bitacora-390.png`).

- **A:** bitácora desbordada a 1366. El texto del panel de demo sale partido en columnas: "Con ? fuente=hub corre contra los nodos reales" (`A-demo-1920.png`). Chip "✓ Firmada" en un bloqueo. Equipo incoherente. "A.5.24 A.5.24". En la demo oscura dice "2 detenidas" en Finanzas cuando la cifra de arriba dice 1 bloqueada (`A-demo-paso2-oscuro-1920.png`).
- **B:** botón Verificar fuera de la pantalla (1366 y 1920). Bitácora desbordada. En red, los rótulos de carril ("500 actas de nacimiento · se quedan en este carril") quedan encima de las líneas del gráfico y hay un fantasma de etiqueta en el carril SEJUVE (`B-red.png`). Datos de certificados inventados en nodo. A 390, verificar no muestra nada útil sin bajar: título, lead y finalidad (`B-verificar-si-390.png`).
- **C:** botón Verificar fuera de la pantalla a 1366. Una línea divisoria suelta cuelga junto al botón de la barra lateral en el encabezado (`C-verificar-vacio.png`, x≈308; `C-verificar-si-390.png`). En la demo, el aviso emergente tapa los controles de paso (`C-demo-paso2-oscuro-1920.png`). La columna HASH queda pegada al borde. A favor: a 390 pone **el resultado primero** (`C-verificar-si-390.png`), lo mejor resuelto en móvil.

**Notas:** A 3 · B 2 · C 3.

## 7. Vista de demostración y red

- **A (`A-demo-1920.png`, `A-red.png`):** mapa de "edificios" con bandeja de respuestas firmadas y cifras arriba (0 documentos copiados, 0 datos personales). Se entiende, pero los textos internos de las tarjetas son de 12–14 px y no se leen desde el fondo. El pie con la frase del paso es grande y legible.
- **B (`B-demo-1920.png`, `B-demo-paso2-oscuro-1920.png`):** carriles por dependencia con el tiempo en horizontal. Las cifras son las más grandes de las tres, el bloqueo sale en una etiqueta roja dentro del carril de Finanzas y la frase del paso va a 32 px. En oscuro es la que mejor se lee desde lejos. En reposo, los carriles vacíos son mucho espacio sin nada.
- **C (`C-red.png`, `C-demo-1920.png`):** "La frontera", con preguntas que cruzan una garita y un "Registros que cruzaron: 0" enorme. Como idea es la que mejor cuenta el producto. Las cifras de arriba son pequeñas (una línea de 14 px), hay mucha mono en mayúsculas pequeña y el escenario mete el formulario completo de la operadora a la izquierda, que a esa distancia es ruido.

**Notas:** A 3 · B 4 · C 4.

---

## Tabla de notas

| Eje | A | B | C |
|---|:-:|:-:|:-:|
| 1. Limpieza y densidad (pesa doble) | **4** | 2 | 2 |
| 2. Jerarquía y lectura | **4** | 3 | 3 |
| 3. Pantallas de trabajo real | **4** | 3 | 3 |
| 4. Estructura y navegación (con matriz de 8 roles) | 4 | 3 | 4 |
| 5. Consistencia del sistema | 4 | 4 | 3 |
| 6. Defectos visibles | 3 | 2 | 3 |
| 7. Demo / red | 3 | 4 | 4 |
| **Promedio ponderado (limpieza ×2)** | **3,75** | **2,75** | **3,0** |

## Los 5 defectos más graves de cada una

**A**
1. La bitácora desborda a 1366 y corta la columna Controles; las pastillas ISO por fila sobran (`A-bitacora.png`).
2. El texto del panel de escenario sale partido ("Con ? fuente=hub…") (`A-demo-1920.png`).
3. Equipo incoherente: una sola persona con 0/30 contra 12 respuestas firmadas (`A-equipo.png`).
4. Chip "✓ Firmada" en un resultado bloqueado; los chips de pasos sobran en general (`A-verificar-politica.png`).
5. Referencias internas en pantalla: "(#15)", "(#16)", "(#20)", "(C21)", y "A.5.24 A.5.24" en evidencia.

**B**
1. Botón Verificar fuera de la pantalla a 1366 **y** a 1920 (`B-verificar-vacio-1920.png`).
2. Antetítulo + H1 de 36 px + lead + filete en todas las vistas, repitiendo la miga de pan.
3. Bitácora desbordada (columna Hash cortada, ayuda del buscador truncada) (`B-bitacora.png`).
4. Nodo muestra datos de certificados inventados que su propia nota desmiente (`B-nodo.png`).
5. Red: rótulos encimados sobre los carriles y fantasma de etiqueta en SEJUVE (`B-red.png`); nota "No ve…" fija en la barra lateral.

**C**
1. Botón Verificar fuera de la pantalla a 1366 (`C-verificar-si-full.png`).
2. Mayúsculas espaciadas en mono en casi todas las etiquetas y cabeceras de tarjeta.
3. Cadena decorativa y caja de sellos antes de la tabla de bitácora (`C-bitacora.png`, `C-integridad.png`).
4. Sellos con códigos internos: "MTLS · ESTADO NO EXPUESTO (#20)" ×4, "#18", "C21", "asiento tx …" (`C-nodo.png`, `C-evidencia.png`).
5. La demo ignora el tema oscuro, el aviso emergente tapa los controles de paso y hay una línea divisoria suelta en el encabezado.

## Veredicto

**Base: A.**
1. Es la única donde el trabajo diario cabe en una pantalla: el formulario, el botón y la respuesta de verificar se ven sin bajar a 1366 y a 1920.
2. Es la más limpia: el título vive en el encabezado, sin antetítulos, leads ni cabeceras en mayúsculas. Lo que sobra (pastillas ISO, chips de pasos, números de issue) se quita en un día.
3. Su estructura (tarjeta de nodo, nav por rol) aguanta la matriz de 8 roles sin rehacer nada, sobre todo si adopta el indicador NODO | ROL de C.
4. B y C tienen piezas mejores, pero las dos cometen el mismo pecado de fondo: un bloque de encabezado explicativo en cada pantalla que empuja el trabajo hacia abajo.
5. Es más barato quitar a A cinco detalles que quitarle a B o a C su sistema de encabezados y rótulos.

## Qué traer de B y C a la base

**De C**
- La tarjeta **NODO | ROL** de la barra lateral, como indicador y futuro selector de dependencia.
- La vista de **nodo** completa: configuración + pares + incidentes técnicos recientes + "Refrescar configuración", sin los sellos "(#20)".
- En la bitácora: los contadores en los filtros ("Bloqueadas 1") y el par "Cadena íntegra · 1-45 / Verificar y conciliar" en línea, **sin** la cadena dibujada ni la caja de sellos. También su tabla con menos columnas (folio, hora, asiento, decisión, funcionario), que cabe a 1366.
- **Resultado primero en móvil** (`C-verificar-si-390.png`).
- Para la vista de red, el concepto de "La frontera" con el **0 grande de registros que cruzaron**, sin el formulario a la izquierda.

**De B**
- La **banda de veredicto + fila por dependencia con riel fino** del resultado (`B-verificar-si.png`), en lugar de los chips de A.
- La tabla de **Mis trámites** (`B-tramites.png`) y la de **Equipo** con barra de cuota (`B-equipo.png`).
- El **escenario de demo en oscuro**: cifras grandes, frase de paso a 32 px y etiqueta de bloqueo dentro del carril (`B-demo-paso2-oscuro-1920.png`), con los rótulos de carril corregidos.

**Quitar de la base (A) al adoptarla:** las pastillas ISO por fila de la bitácora, los chips Sellada/Enviada/Firmada, toda referencia "#nn" o "Cnn" en pantalla, la nota técnica del panel de escenario y "póliza" en los textos simulados.

## Confianza

**Media-alta.** La diferencia en limpieza y en verificar (botón visible o no) es clara y está en varias capturas a dos resoluciones. Las notas de demo y red son más subjetivas.

## Lo que no pude ver

- Nada interactivo: no abrí el selector de rol, el buscador ⌘K, los menús ni "Ver comprobante". Juzgué la navegación por capturas y por el código de `roles.ts` / `model.ts`.
- No recorrí los cinco o seis pasos completos de la demo; solo el reposo y el paso 2.
- Alertas, incidentes y políticas se capturaron (`*-alertas.png`, `*-incidentes.png`, `*-politicas.png`), pero no las revisé con detalle.
- Todo es con datos simulados: no vi ninguno contra el hub real.
- No probé con proyector ni a distancia real; la legibilidad desde el fondo de la sala es una estimación por tamaño de letra.
