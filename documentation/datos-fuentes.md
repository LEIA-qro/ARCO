# De dónde salen los datos sintéticos

Las personas de la demo **son inventadas** (A.8.33, LPDPPSO): ninguna CURP, fecha o cuenta es de alguien real, y todas las CURP empiezan con `XX`. Lo que sí es real es **la forma** de los datos: cuántos jóvenes hay, dónde vive la gente, qué guarda cada dependencia. Así la demo se comporta como Querétaro. Código: [`data/seed.py`](../data/seed.py). Pruebas: [`tests/test_seed.py`](../tests/test_seed.py).

## Qué se tomó de fuentes públicas

| Dato del seed | Valor | Fuente | Estado |
|---|---|---|---|
| Edades | 0–17: 29.6 %, 18–29: 21.3 %, 30–59: 38.7 %, 60+: 10.1 % | INEGI, Censo 2020, Querétaro, presentación de resultados ("Distribución de la población por grupos de edad") | ✅ leído del PDF |
| Sexo | 48.8 % hombres (1,156,820), 51.2 % mujeres (1,211,647) | Mismo documento | ✅ leído del PDF |
| Población de los 18 municipios | Querétaro 1,049,777 … San Joaquín 8,359; suman 2,368,467 | Mismo documento ("Población por municipio") | ✅ leído del PDF y la suma cuadra |
| Municipios de la CEA | 17: todos menos San Juan del Río | San Juan del Río tiene su propio organismo, la JAPAM (Ley estatal de servicios de agua; avisos de licitación de la JAPAM en el DOF, 2026) | ✅ varias fuentes |
| Cuentas de la CEA por municipio | Proporcionales a la población del municipio | Censo 2020 | ✅ (supuesto: una cuenta por hogar, en proporción) |
| Finanzas guarda el refrendo vehicular, no el predial | Tabla `refrendo` | El predial lo cobran los municipios (Ley de Hacienda de los Municipios del Estado de Querétaro; lineamientos de colaboración estado–municipios en predial, 2025). El refrendo es del Padrón Vehicular Estatal, que lleva la Secretaría de Finanzas | ✅ para el predial municipal · ⚠️ no leí el artículo exacto de la Ley de Hacienda del Estado |
| Quién debe refrendo | 20 % | "Alrededor de 200 mil vehículos… cerca del 20 % del parque vehicular" con adeudo de refrendo: Gustavo Leal Maya, secretario de Finanzas, Publimetro, 29 oct 2025 | ✅ de prensa |
| Monto del refrendo | $1,018 por año (9 UMA, 2025) | Publimetro, citando la Ley de Hacienda del Estado | ⚠️ de prensa; otra nota da $1,056 para 2026 |
| CURP: posiciones 1-16 | Se construyen del nombre, los apellidos, el sexo, la fecha y el estado con los casos especiales 1.1–1.18 (Ñ → X, nombres compuestos, MARÍA/JOSÉ, partículas DE/DEL/LA…, sin vocal o consonante interna → X) | Instructivo Normativo para la Asignación de la CURP (DOF 18-06-2018, texto vigente con la reforma del 18-10-2021), art. TERCERO; "Reglas para la ejecución de los procedimientos para la asignación de la CURP" (SEGOB), §5 | ✅ leído de los PDF oficiales. `data/curp.py` reproduce 36 ejemplos oficiales (pruebas en `tests/test_seed.py`) |
| CURP: posiciones 1-2 | Siempre `XX` | Cambio nuestro, a propósito: así ninguna CURP sintética puede ser real | — |
| CURP: entidad | `QT` | ACUERDO de SEGOB, DOF 23-10-1996: "se tomará la penúltima consonante (QT), para evitar confusiones con Quintana Roo (QR)" | ✅ |
| CURP: posición 17 | 0–9 si nació hasta el 31/12/1999, **A–J** desde el 1/01/2000. Un valor distinto de 0 / A marca un homónimo | Instructivo, art. TERCERO, y Reglas §5.2 | ✅ |
| CURP: posición 18 | Pesos 18…2 sobre los primeros 17 caracteres, `(10 − suma mod 10) mod 10` | Las Reglas solo dicen que es "asignado por la aplicación de un algoritmo"; **SEGOB no lo publica**. Es la fórmula de los validadores públicos, y da el dígito correcto en el ejemplo publicado (`RACW050729MMCSHNA2`) | ⚠️ no oficial |
| CURP: palabras altisonantes (regla 1.8) | La 2.ª letra pasa a X | El Anexo 1 vigente no viene en el PDF de las Reglas. Se usa la lista de los validadores públicos | ⚠️ no oficial; en nuestras CURP no aplica, porque empiezan con `XX` |
| Nombres y apellidos | 50 apellidos en el orden de los rankings públicos (peso 1/lugar), nombres por generación | RENAPO no publica frecuencias. Las listas coinciden en el orden, no en las cifras | ⚠️ supuesto |

## Supuestos sin fuente (dilo así si preguntan)

- **90 % de cuentas activas en la CEA.** No hay cifra pública.
- **La mitad de los adultos tiene un vehículo en el padrón estatal.** No encontré la cifra.
- **Todas las CURP son de Querétaro (`QT`).** En la realidad, parte de la población nació en otro estado.
- **El rango de 18 a 29 años del programa** viene de nuestra política firmada. La definición de "joven" en la ley estatal es de **12 a 29** (Ley del Instituto Queretano de la Juventud). Las reglas de operación del programa real todavía no se citan (`Reglas de Operación Programa __` en `config/global_config.yaml`).
- Los dos solicitantes fijos de antes (`DEMO_ACTAS`) no cambian, para no romper la web ni las pruebas. `XXAB900101MQTXXXA2` no sigue la regla de la posición 17 (nació en 1990 y lleva letra), ni su dígito verificador cuadra. Los solicitantes nuevos, uno por resultado, sí salen de las reglas: [demo-personas.md](demo-personas.md).
- **Cuatro ejemplos oficiales se contradicen con su propia regla** y no están en las pruebas. "J RICARDO LÓPEZ BLANCA → LOBM": por la regla 1.3 se usa RICARDO, o sea LOBR. "JUAN ANGEL DE LAS LOMAS GARCES → LOGA" debería dar LOGJ. "MARIA JOSE ESTRADA LOPEZ → SPJ" debería dar SPS (1.16: primera consonante interna de JOSE). "JOSE MARIA HERNANDEZ LUGO → RGM" debería dar RGR. Parecen erratas del documento.
- **Cuentas de la CEA:** una por hogar (668,771 viviendas habitadas para 2,368,467 personas, Censo 2020), a nombre de un adulto del municipio.
- **Registro Civil de Querétaro solo tiene actas registradas en Querétaro**, así que todas las CURP llevan `QT`. Quien nació en otro estado no estaría en esta base; en producción esa pregunta iría a RENAPO.

## Para el pitch / Q&A

- "¿Son datos reales?" → "No. Las personas son inventadas, pero la mezcla de edades, sexo y municipios es la del Censo 2020, y cada dependencia guarda lo que le toca por ley."
- "¿Por qué Finanzas y refrendo?" → "Es un padrón estatal de verdad. El predial no: es municipal."

## Fuentes

- [INEGI — Censo 2020, Querétaro, presentación de resultados](https://www.inegi.org.mx/contenidos/programas/ccpv/2020/doc/cpv2020_pres_res_qro.pdf)
- [INEGI — Censo 2020, comunicado de Querétaro](https://www.inegi.org.mx/contenidos/saladeprensa/boletines/2021/EstSociodemo/ResultCenso2020_Qro.pdf)
- [Ley de Hacienda de los Municipios del Estado de Querétaro (Justia)](https://mexico.justia.com/estatales/queretaro/leyes/ley-de-hacienda-de-los-municipios-del-estado-de-queretaro)
- [Publimetro — 1 de cada 5 vehículos tiene adeudo de refrendo (29 oct 2025)](https://www.publimetro.com.mx/queretaro/2025/10/29/1-de-cada-5-vehiculos-en-queretaro-tiene-adeudos-de-refrendo/)
- [Ley estatal de servicios de agua potable, alcantarillado y saneamiento (copia en Corregidora)](https://corregidora.gob.mx/ecologia/wp-content/uploads/2022/06/Ley-Estatal-de-los-Servicios-de-agua-potable-alcantarillado-y-saneamiento.pdf)
- [La Jornada — solo San Juan del Río tiene su propia junta de agua (2021)](https://www.jornada.com.mx/2021/12/20/estados/024n1est)
- [Ley del Instituto Queretano de la Juventud (Justia)](https://docs.mexico.justia.com/estatales/queretaro/ley-instituto-queretano-de-la-juventud.pdf)
- [SEGOB — Instructivo Normativo para la Asignación de la CURP, texto vigente (reforma DOF 18-10-2021), copia de la SRE](https://sre.gob.mx/component/phocadownload/category/2-marco-normativo?download=1116%3Ainstructivo-normativo-para-la-asignacion-de-la-clave-unica-de-registro-de-poblacion-dof-18-10-2021-texto-vigente)
- [SEGOB — Instructivo Normativo, DOF 18-06-2018 (gob.mx)](https://www.gob.mx/cms/uploads/attachment/file/337251/Instructivo_Normativo_para_la_Asignacion_de_la_CURP.pdf)
- [SEGOB — Reglas para la ejecución de los procedimientos para la asignación de la CURP (gob.mx)](https://www.gob.mx/cms/uploads/attachment/file/681698/reglas_para_la_ejecucion_de_los_procedimientos_asignacion_de_la_curp.pdf)
- [DOF 23-10-1996 — Acuerdo para la adopción y uso de la CURP, con el catálogo de entidades (copia del Registro Civil del Edomex)](https://registrocivil.edomex.gob.mx/sites/registrocivil.edomex.gob.mx/files/files/curp.pdf)
- [Wikipedia — CURP (ejemplo con dígito verificador)](https://es.wikipedia.org/wiki/Clave_%C3%9Anica_de_Registro_de_Poblaci%C3%B3n)
- Catálogo de dependencias del mapa: [`web/src/components/mapa/dependencias.json`](../web/src/components/mapa/dependencias.json) (Finanzas: el predial no es estatal, art. 18)
