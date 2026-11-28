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
| CURP | XX + 2 letras, AAMMDD, sexo, `QT`, 3 consonantes, diferenciador, dígito verificador | Estructura de RENAPO. Posición 17: dígito si nació antes de 2000, letra desde 2000. Posición 18: pesos 18…2 sobre los primeros 17 caracteres, `(10 − suma mod 10) mod 10` | ⚠️ el instructivo oficial de SEGOB no se pudo descargar (sitios caídos). El algoritmo da el dígito correcto en el ejemplo publicado (`RACW050729MMCSHNA2`) |

## Supuestos sin fuente (dilo así si preguntan)

- **90 % de cuentas activas en la CEA.** No hay cifra pública.
- **La mitad de los adultos tiene un vehículo en el padrón estatal.** No encontré la cifra.
- **Todas las CURP son de Querétaro (`QT`).** En la realidad, parte de la población nació en otro estado.
- **El rango de 18 a 29 años del programa** viene de nuestra política firmada. La definición de "joven" en la ley estatal es de **12 a 29** (Ley del Instituto Queretano de la Juventud). Las reglas de operación del programa real todavía no se citan (`Reglas de Operación Programa __` en `config/global_config.yaml`).
- Los dos solicitantes fijos de la demo (`DEMO_ACTAS`) no cambian, para no romper la web ni las pruebas. `XXAB900101MQTXXXA2` no sigue la regla de la posición 17 (nació en 1990 y lleva letra), ni su dígito verificador cuadra.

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
- [Wikipedia — CURP (estructura y ejemplo)](https://es.wikipedia.org/wiki/Clave_%C3%9Anica_de_Registro_de_Poblaci%C3%B3n)
- Investigación previa de Felipe: [`doc/design/mapa/dependencias.json`](design/mapa/dependencias.json) (Finanzas: el predial no es estatal, art. 18)
