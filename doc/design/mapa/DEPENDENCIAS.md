# Dependencias estatales para el mapa de ARCO

Investigación del 27-nov-2026. Los datos van en `dependencias.json` (17 registros), con fuente por campo y `null` donde no pude verificar. Todo es del Poder Ejecutivo del **Estado** de Querétaro: no incluí nada federal ni municipal. La única mención municipal es el predial, y solo para explicar por qué hay que sacarlo de la demo.

Cómo leer la confianza de las coordenadas:

- **alta**: coinciden dos fuentes independientes (el pin del sitio oficial y Nominatim).
- **media**: una sola fuente que apunta al edificio (un pin oficial, o un objeto de OSM con el mismo nombre y número).
- **baja**: aproximada por calle, colonia o parque.

Geocodifiqué con Nominatim (OpenStreetMap): una consulta cada 1.2 s, User-Agent genérico y sin datos personales.

## Tabla resumen

| id | Nombre oficial (corto) | Siglas | Tipo | Depende de | Dato que custodia | Municipio sede | Coordenada | Confianza |
|---|---|---|---|---|---|---|---|---|
| sejuve | Secretaría de la Juventud | SEJUVE | centralizada | Gobernador (LOPE art. 19-XIV, 34) | programas propios (sin padrón público) | Querétaro | 20.62041, -100.39708 | baja |
| registro-civil | Dirección Estatal del Registro Civil | — | dirección | **Secretaría de Gobierno** (LOPE art. 21-XL) | actas de nacimiento, matrimonio, defunción | Querétaro | 20.59559, -100.39338 | baja |
| cea | Comisión Estatal de Aguas | CEA | descentralizado | Ejecutivo | contratos / usuarios de agua | **Corregidora** | 20.55875, -100.41429 | baja |
| finanzas | Secretaría de Finanzas (Dir. de Ingresos) | SF | centralizada | Gobernador (LOPE art. 19-II) | padrón de contribuyentes estatal, Padrón Vehicular | Querétaro | 20.59077, -100.39643 | media |
| sti-gobierno-digital | Subsecretaría de TI (Gobierno Digital) | STI | unidad de Finanzas | Secretaría de Finanzas | ninguno ciudadano: es el "directorio" | Querétaro | null | — |
| segob | Secretaría de Gobierno | SEGOB | centralizada | Gobernador (LOPE art. 19-I, 21) | Registro Civil, notarios, Periódico Oficial | Querétaro | 20.59354, -100.39014 | media |
| contraloria | Secretaría de la Contraloría | SC | centralizada | Gobernador (LOPE art. 19-III) | sancionados/inhabilitados, declaraciones | Querétaro | 20.58419, -100.38830 | media |
| usebeq | Unidad de Servicios para la Educación Básica | USEBEQ | descentralizado | Ejecutivo (sector educación) | inscripción en educación básica pública | Querétaro | 20.56511, -100.36951 | baja |
| sedeq | Secretaría de Educación | SEDEQ | centralizada | Gobernador (LOPE art. 19-VII) | becarios estatales | Querétaro | null | — |
| seseq | Secretaría de Salud / Servicios de Salud | SESEQ | centralizada + OPD | Gobernador (LOPE art. 19-X) | atención y programas de salud | Querétaro | 20.59485, -100.37965 | **alta** |
| sedesoq | Secretaría de Desarrollo Social | SEDESOQ | centralizada | Gobernador (LOPE art. 19-XV, 35) | beneficiarios de programas sociales | Querétaro | 20.57199, -100.38117 | baja |
| ameq | Agencia de Movilidad del Estado | AMEQ | descentralizado | Ejecutivo | Tarifa Unidos, tarjetón de operador (TIO) | Querétaro | 20.58536, -100.39137 | media |
| ssc | Secretaría de Seguridad Ciudadana | SSC | centralizada | Gobernador (LOPE art. 19-XIII, 33) | licencias de conducir | Querétaro | 20.61876, -100.40616 | media |
| irceq | Instituto Registral y Catastral | IRCEQ | descentralizado | Ejecutivo | Registro Público de la Propiedad y Catastro | Querétaro | 20.59128, -100.39591 | media |
| iveq | Instituto de la Vivienda | IVEQ | descentralizado | Ejecutivo | beneficiarios de vivienda | Querétaro | 20.63690, -100.40519 | baja |
| dif | Sistema Estatal DIF | SEDIF | descentralizado | Ejecutivo | constancias de discapacidad, asistencia social | Querétaro | 20.59476, -100.39055 | baja |
| semujeres | Secretaría de las Mujeres | SEMUJERES | centralizada | Gobernador (LOPE art. 19-XVIII, 39) | beneficiarias, atención a violencia | Querétaro | null | — |

LOPE = Ley Orgánica del Poder Ejecutivo del Estado de Querétaro. Las fracciones vienen del prontuario 2019 que publica queretaro.gob.mx y de la reforma del 27-IX-2024 (Secretaría de las Mujeres). No encontré un texto consolidado posterior a 2024, así que la numeración puede haber cambiado.

## Hallazgos

### 1. "Adeudo de predial" está mal planteado: el predial es municipal

- El impuesto predial lo cobran los municipios. La Ley de Hacienda de los Municipios del Estado de Querétaro, art. 18, dice: "Los municipios percibirán el ingreso generado por este Impuesto, respecto de los predios ubicados dentro de su territorio."
- La Secretaría de Finanzas solo presta la ventanilla en línea (Recaudanet), que los 18 municipios habilitaron con ella (Publimetro, dic-2023). El 26-sep-2025 se publicaron unos *Lineamientos para la Colaboración Administrativa en materia del Impuesto Predial* entre el Ejecutivo y los 18 municipios. Finanzas cobra por cuenta de ellos, pero el tributo y el padrón siguen siendo del municipio.
- Lo que sí es estatal y está en Finanzas:
  - **Padrón de contribuyentes estatal**, que la LOPE (art. 22 fr. IX) asigna a Finanzas. Cubre el Impuesto sobre Nóminas (ISN), Hospedaje, impuestos ecológicos, IEPS a alcoholes, ISAN y rifas y sorteos (todos con trámite propio en asistenciaspf.queretaro.gob.mx).
  - **Padrón Vehicular Estatal**: tenencia estatal y refrendo/control vehicular. El 2026 mantiene "Cero Tenencia" para vehículos de hasta $800,000.
- **Recomendación para la demo:** cambia `adeudo_predial` por `adeudo_vehicular` (¿el vehículo/persona tiene adeudo de tenencia o refrendo en el Padrón Vehicular Estatal?) o por `adeudo_isn`. El ataque del funcionario curioso funciona igual: SEJUVE no tiene fundamento para preguntar eso, y ahora el dato sí es de Finanzas. Si quieren hablar del catastro, el dueño estatal es el **IRCEQ**, no Finanzas.

### 2. La CEA no está en la capital, y su domicilio está cambiando

- Los avisos de privacidad de la CEA de 2025 ubican la sede en **Prolongación Zaragoza 10, local 12, Plaza Pabellón Campestre, Villas Campestre, Corregidora** (C.P. 76902). La CEA renta ese local (unos 10 millones de pesos al año, según El Congresista).
- La dirección clásica (Av. 5 de Febrero 35, Las Campanas) sigue en OSM y en avisos viejos, pero ya no es la sede.
- Hay un proyecto ejecutivo para mudarse a Pie de la Cuesta esquina Bernardo Quintana, al edificio que dejó la SSC. Publimetro (mar-2026) daba octubre de 2026 para terminar el proyecto. No encontré confirmación de que la mudanza ya ocurrió.
- El portal estatal la llama a veces "Comisión Estatal del Agua", pero su dominio y sus avisos dicen **Comisión Estatal de Aguas**.
- ceaqueretaro.gob.mx bloquea la lectura automática (403), así que no pude ver su logo ni su mapa.

### 3. Registro Civil depende de la Secretaría de Gobierno

- La LOPE (art. 21 fr. XL) da a la Secretaría de Gobierno la facultad de "Organizar, dirigir y vigilar el ejercicio de las funciones del Registro Civil".
- El nombre que usan las fuentes recientes es **Dirección Estatal del Registro Civil**. La ley de creación la llamaba "Dirección Estatal Coordinadora del Registro Civil".
- Las oficialías municipales la usan como autoridad cuando aplican el Código Civil. Es un buen dato para el pitch: es un solo dueño estatal de las actas.

### 4. Nombres que ya no son vigentes

- **Instituto Queretano de las Mujeres → Secretaría de las Mujeres** (reforma a la LOPE del 27-IX-2024).
- **Instituto Queretano del Transporte → Agencia de Movilidad del Estado de Querétaro (AMEQ)**. Su sitio sigue en iqt.gob.mx, con el certificado TLS vencido.
- **Secretaría de Planeación y Finanzas → Secretaría de Finanzas** (P.O. 30-IX-2021).
- **Registro Público de la Propiedad y Catastro → Instituto Registral y Catastral del Estado de Querétaro (IRCEQ)**, un organismo descentralizado.
- No existe una "Catastro del estado" aparte del IRCEQ.

### 5. El "directorio" tiene un dueño real

La **Subsecretaría de Tecnologías de la Información de la Secretaría de Finanzas** opera Querétaro Digital, a través de su Dirección de Gobierno Digital e Innovación. Su titular es Secretario Técnico de la Comisión Estatal de Gobierno Digital (Ley de Gobierno Digital, art. 13). Su tablero público tiene un proyecto "T10 Plataforma de Interoperabilidad" al 50 %. Presentar el directorio como "lo que operaría la STI" es defendible y conecta con un proyecto que ya existe. No encontré su oficina física, así que no tiene coordenada.

### 6. Todo se amontona en la capital

Las 14 sedes con coordenada caen en la zona metropolitana. 13 están en el municipio de Querétaro y 1 (la CEA) en Corregidora:

- **Caja envolvente:** lat 20.55875 a 20.63690, lon -100.41429 a -100.36951. Eso es unos **8.7 km norte-sur por 4.7 km este-oeste**.
- **Distancias entre pares:** la mediana es 3.1 km y la máxima 8.8 km (USEBEQ–IVEQ). La mínima es 80 m: Finanzas (Madero 105) y el IRCEQ (Madero 68) son prácticamente vecinos.
- **Alrededor del Palacio de Gobierno:** 6 sedes quedan a menos de 1 km (SEGOB, DIF, Registro Civil, IRCEQ, Finanzas, AMEQ) y 8 a menos de 1.5 km (más Contraloría y SESEQ).
- **Comparado con el estado:** las oficinas regionales verificadas quedan lejos del Palacio. Colón está a 41 km, San Juan del Río a 47, Amealco a 52, Tequisquiapan a 53, Cadereyta a 60 y Jalpan a 119. Entre Amealco y Jalpan hay unos 134 km en línea recta.
- **Qué significa para el dibujo:** en un mapa del estado completo, toda la red es un solo punto de menos de 9 km. Hay tres maneras honestas de dibujarla:
  - (a) un mapa de la **zona metropolitana / Centro Histórico** a escala de calle, donde los saltos sí se ven (3 a 9 km);
  - (b) el estado completo con un **recuadro ampliado** de la capital;
  - (c) el estado con **oficinas regionales reales** como nodos de "ventanilla", con los saltos regresando a la sede central.

**Oficinas regionales reales fuera de la capital** (detalle y fuentes en el JSON):

| Dependencia | Municipio | Domicilio | Calidad de la fuente |
|---|---|---|---|
| IRCEQ | Colón (Soriano) | Prol. Carlos Rovirosa 8, desde el 3-nov-2025 | **oficial** (aviso en el Periódico Oficial) |
| SSC (licencias) | San Juan del Río | Av. Juárez 91-93 Pte., Centro | terceros (guías y prensa) |
| SSC (licencias) | Jalpan de Serra | Carr. Fed. 120 km 184, Piedras Anchas | terceros |
| SSC (licencias) | Ezequiel Montes | calle Heroico Colegio Militar | terceros |
| SSC (unidades móviles) | Tequisquiapan, Pinal de Amoles | itinerantes | prensa 2026 |
| USEBEQ | San Juan del Río, Cadereyta, Jalpan | Departamentos de Servicios Regionales (existen por decreto) | oficial la existencia; **sin domicilio** |
| CEA | Tequisquiapan, Amealco, Cadereyta | ver JSON | directorio comercial (baja) |
| SESEQ | Cadereyta, Jalpan (jurisdicciones sanitarias) | ver JSON | directorio comercial (baja) |
| Finanzas | Huimilpan | Reforma 130, Centro | terceros |

Solo la del IRCEQ en Colón tiene fuente oficial y fecha. Para repartir puntos por el estado sin inventar, la combinación más sólida es IRCEQ Colón + SSC San Juan del Río + SSC Jalpan, avisando que las dos de la SSC vienen de fuentes secundarias.

### 7. Logos: se pueden enlazar, usarlos tiene reglas

- Registré la URL del logo de 12 de las 17 (ver JSON). Solo el de Querétaro Digital y la heráldica de ese sitio son **SVG**. El resto son PNG o JPG servidos por el CMS (Liferay en queretaro.gob.mx). Solo el de AMEQ declara tamaño en el HTML (132 × 64 px). No descargué ningún archivo.
- **Ningún sitio publica condiciones de uso** de su identidad gráfica.
- **Existe un manual de identidad del Poder Ejecutivo (PEEQ), pero no es público.** Lo citan los Lineamientos para sitios web (P.O. 30-jun-2023, arts. 24 y 25): la imagen institucional la valida la **Unidad de Comunicación Social del PEEQ**. La SSC tiene además su propio manual (CEMER 52/2023).
- **El escudo/heráldica tiene una restricción legal expresa.** La Ley del Escudo, la Bandera y el Himno del Estado de Querétaro, art. 11, solo permite su uso en papelería y vehículos oficiales de los poderes, órganos autónomos y municipios. Queda "prohibido utilizarlo para actos de los particulares, salvo que se trate de actividades culturales, educativas y deportivas, sin fines de lucro". Para cualquier otro uso se necesita "autorización previa". Reproducirlo sin autorización es infracción (art. de infracciones, fr. IX).
- **Recomendación:** no pongan el escudo ni los logos oficiales en el prototipo. Usen las siglas en texto con un marcador neutro y digan en una línea que el uso de identidad gráfica requiere autorización de Comunicación Social. Si la organización del hackatón (el Gobierno del Estado) da permiso por escrito, entonces sí, con las URL del JSON.

## Recomendación: 7 nodos para el mapa

Criterio: dueño estatal claro, dato que de verdad custodia, pregunta de sí/no con fundamento que se explica en una frase, y datos poco sensibles para una demo pública.

| # | Nodo | Papel en la demo | Pregunta que se puede defender |
|---|---|---|---|
| 1 | **SEJUVE** | quien pregunta (ya está en la demo) | — |
| 2 | **Registro Civil** (Secretaría de Gobierno) | dueño de la edad | ¿tiene entre 18 y 29 años? |
| 3 | **CEA** | dueño del domicilio | ¿tiene contrato de agua activo en el municipio X? |
| 4 | **Finanzas** (Dir. de Ingresos) | dueño del adeudo **vehicular** (no predial) | blanco del ataque: SEJUVE pregunta por adeudos y se bloquea |
| 5 | **USEBEQ** | dueño de la inscripción escolar | AMEQ/SEDESOQ: ¿está inscrito en una escuela pública? |
| 6 | **AMEQ** | segundo consumidor (Tarifa Unidos) | pregunta a USEBEQ (estudiante) y al DIF (discapacidad) |
| 7 | **DIF estatal** | dueño de la constancia de discapacidad | ¿tiene constancia vigente? (la Ley de Hacienda ya pide esa constancia al DIF) |
| + | **STI / Gobierno Digital** | el directorio, dibujado fuera del mapa o como nodo central sin ubicación | — |

Opcional como octavo: **IRCEQ**, con su sede real en Colón. Su pregunta: el IVEQ le pregunta ¿es titular de algún inmueble? Es útil si eligen dibujar el estado completo.

Lo que dejaría fuera:

- **SEMUJERES**, **SSC** y **SESEQ**, por la sensibilidad de sus datos (violencia, seguridad, salud) ante un jurado.
- **SEDEQ**, porque su domicilio no se pudo verificar y USEBEQ cubre mejor la educación básica.
- **SEGOB** como nodo aparte de Registro Civil, porque duplicaría el mismo punto (están a 400 m).

Con estos 7, el mapa metropolitano tiene un recorrido visible:

- SEJUVE (norte, Querétaro 2000) → Registro Civil (centro): unos 2.8 km.
- SEJUVE → CEA (Corregidora, sur): 7.1 km.
- AMEQ (centro) → USEBEQ (sureste): 3.2 km.
- Finanzas y DIF en el centro.

## Lo que no pude verificar

- **Texto consolidado vigente de la LOPE.** Usé el prontuario 2019 de queretaro.gob.mx y la reforma de 2024. Las fracciones del art. 19 pueden estar renumeradas.
- **Sectorización** de CEA, USEBEQ, AMEQ, IRCEQ, IVEQ y DIF (el acuerdo del 5-sep-2025 existe, no lo leí).
- **Coordenadas a nivel edificio** de SEJUVE, Registro Civil, CEA, USEBEQ, SEDESOQ, IVEQ y DIF (todas "baja"). La del Registro Civil tiene dos ubicaciones en conflicto en OSM, a unos 580 m.
- **Domicilio de la oficina del titular** de Finanzas y de la Contraloría. Uso la Dirección de Ingresos y el Departamento de Registro Patrimonial y de Sanciones, que son quienes custodian los datos.
- **Domicilio de SEDEQ** (el portal da una dirección contradictoria) y de SEMUJERES (solo publica centros de atención). Ambos van con coordenada `null`.
- **Oficina física de la STI** (el directorio).
- **Si la CEA ya se mudó**, y qué municipios atiende (San Juan del Río tiene su propio organismo, que no verifiqué).
- **Siglas oficiales del Registro Civil.** El dominio dercqro.gob.mx sugiere "DERC", pero no lo confirmé.
- **Logos** de Registro Civil, CEA, SEGOB y Contraloría: no tienen sitio propio accesible (CEA bloquea, Contraloría rechaza la conexión, SEGOB solo tiene Facebook).
- **El manual de identidad del PEEQ**: existe, pero no encontré una versión pública.
- **Domicilios oficiales de las oficinas regionales** de SSC, USEBEQ, CEA, SESEQ y Finanzas. Todos vienen de prensa o directorios comerciales, salvo el del IRCEQ en Colón.
- **El rango exacto de "joven"** (12 a 29 años) en el texto vigente de la Ley para el Desarrollo de los Jóvenes. Lo tomé de la convocatoria del Premio Estatal de la Juventud 2026.

## Fuentes principales

- Ley Orgánica del Poder Ejecutivo (prontuario 2019, queretaro.gob.mx): https://queretaro.gob.mx/documents/20121/945882/2.LEY+ORGANICA+DEL+PODER+EJECUTIVO+DEL+ESTADO+DE+QUERETARO.pdf/613d06b9-e524-8fbf-182b-8d9afb4cfd26?t=1729102458528
- Reforma LOPE que crea la Secretaría de las Mujeres (P.O. 27-IX-2024): https://municipiodequeretaro.gob.mx/municipio/repositorios/transparencia/a66/4T25/sgob/LeyOrgPoderEjecEdoQroRef.pdf
- Directorio del gabinete: https://www.queretaro.gob.mx/web/guest/directorio-gabinete · Directorio general: https://www.queretaro.gob.mx/web/guest/dir · Dependencias: https://www.queretaro.gob.mx/web/guest/gobierno
- Ley del Escudo, la Bandera y el Himno del Estado de Querétaro: https://pedroescobedo.gob.mx/wp-content/uploads/2019/03/34-Ley-de-Escudo.pdf
- Lineamientos para sitios web del PEEQ (P.O. 30-VI-2023): https://queretarodigital.queretaro.gob.mx/documentos/11_lineamientos_sitios_web.pdf
- Ley de Hacienda de los Municipios (predial, art. 18): https://vlex.com.mx/vid/ley-hacienda-municipios-queretaro-575247754
- Lineamientos de colaboración en predial (26-IX-2025): https://vlex.com.mx/vid/lineamientos-colaboracion-administrativa-materia-1092193762
- Predial en Recaudanet, 18 municipios: https://www.publimetro.com.mx/queretaro/2023/12/28/habilitan-pago-del-predial-en-linea
- CEA, domicilio 2025 y mudanza: https://www.ceaqueretaro.gob.mx/wp-content/uploads/2025/09/APICO.pdf · https://elcongresista.mx/politica/queretaro/comision-estatal-de-aguas-mudanza-2026
- IRCEQ sede Colón: https://vlex.com.mx/vid/aviso-publico-usuario-servicios-1093840353
- AMEQ, convocatoria Tarifa Unidos 2026: https://www.iqt.gob.mx/wp-content/uploads/2026/04/Convocatoria_Tarifa_Unidos_2026__ZMQ.pdf
- Geocodificación: Nominatim / OpenStreetMap, https://nominatim.openstreetmap.org/ (datos © colaboradores de OpenStreetMap, ODbL)
