# Cumplimiento: ISO/IEC 27001:2022 y ley estatal de protección de datos

ARCO no "cumple" ISO 27001 por sí solo, ya que la norma certifica el sistema de gestión de seguridad (SGSI) de una organización y no un producto. Lo que hace es generar evidencia de operación para controles del Anexo A dentro del SGSI de cada dependencia, y aplicar en código varios principios de la ley estatal. Ninguna de las dos cosas sustituye una revisión jurídica.

## Controles del Anexo A

El estado de cada control es el mismo que declara `soa_extract.html` dentro de `evidencia.zip` (`evidence/export.py`).

| Control | Qué hace el código | Evidencia | Estado |
|---|---|---|---|
| **A.5.3** Segregación de funciones | Roles disjuntos (operador, supervisor, oficial de datos, administrador de nodo) exigidos en cada endpoint | `soa_extract.html`, bitácoras | Implementado |
| **A.5.14** Transferencia de información | Sobre cifrado de extremo a extremo bajo una política, con `policy_id` en la bitácora | Bitácoras | Implementado |
| **A.5.15** Control de acceso | Negar por omisión, el custodio decide, políticas firmadas 2 de 3 y folios ligados a un ciudadano | Bitácoras, `incidentes.json` | Implementado |
| **A.5.17 / A.8.5** Autenticación | Argon2 + TOTP, bloqueo de 5 minutos tras 5 fallos y llaves por nodo | `soa_extract.html`, `incidentes.json` | Implementado |
| **A.5.18** Derechos de acceso | Rol ligado a sus propósitos autorizados. Falta el reporte de revisión periódica de accesos | `soa_extract.html` | Planificado |
| **A.5.28** Recolección de evidencia | `evidencia.zip` determinista con manifiesto SHA-256 y verificación en vivo | `manifest.json`, `verify_report.json` | Implementado |
| **A.5.31** Requisitos legales | Campo `legal_basis` obligatorio en cada política. El convenio y las reglas de operación están en blanco en la política de demo | `soa_extract.html` | Parcial |
| **A.5.34** Privacidad y datos personales | Predicados booleanos, cero CURPs y cero resultados en bitácoras, sin copias nuevas de la CURP | Bitácoras | Implementado |
| **A.8.3** Restricción de acceso a la información | Base del custodio abierta en solo lectura y catálogo cerrado de predicados | `soa_extract.html` | Implementado |
| **A.8.11** Enmascaramiento de datos | Seudónimos HMAC con llave distinta por nodo en bitácoras y eventos | Bitácoras | Implementado |
| **A.8.12** Prevención de fuga de datos | Respuestas mínimas (un booleano) con vigencia corta (600 s) y ligadas al sujeto por `subject_commit` | Bitácoras | Implementado |
| **A.8.15** Registro de eventos | Cadena SHA-256 firmada con Ed25519 por entrada, conciliación entre dependencias y testigo | `verify_report.json`, bitácoras, `testigo/checkpoints.jsonl` | Implementado |
| **A.8.16** Monitoreo | 30 consultas por hora por funcionario y alertas deterministas | `incidentes.json` | Implementado |
| **A.8.17** Sincronización de reloj | Marcas de tiempo UTC y ventanas `iat`/`exp` con tolerancia de 30 s. NTP del Centro de Datos en producción | Bitácoras | Parcial |
| **A.8.20 / A.8.22** Seguridad y segregación de redes | API entre nodos con mTLS separada de la API local en `127.0.0.1` | `soa_extract.html` | Implementado |
| **A.8.24** Uso de criptografía | Suite documentada (X25519 + ML-KEM-768, AES-256-GCM, Ed25519) con campo `alg` | Llaves públicas en `audit_logs/*.pub`, `verify_report.json` | Implementado |
| **A.8.26** Requisitos de seguridad en aplicaciones | IDs aleatorios, sin oráculo de existencia, cabeceras de seguridad y CSP estricta | `soa_extract.html` | Implementado |
| **A.8.28** Codificación segura | Validación estricta antes de la criptografía y la base, y SQL parametrizado | `soa_extract.html` | Implementado |
| **A.8.29** Pruebas de seguridad | Suite de ataques con resultado esperado contra observado | `pentest_report.html` / `.json` | Implementado |
| **A.8.33** Información de prueba | Solo datos sintéticos (CURPs que empiezan con `XX`) | `manifest.json`, `soa_extract.html` | Implementado |

El SoA también declara A.5.24 (planificación de la gestión de incidentes) como parcial: los rechazos y alertas quedan registrados como lo pide el Art. 33 de la ley estatal, pero el plan de respuesta y notificación le corresponde al SGSI de cada dependencia.

## Contenido de `evidencia.zip`

`python -m evidence.export` genera `evidencia_<fecha>.zip` con:
- `manifest.json`: el SHA-256 de cada archivo del paquete.
- `verify_report.json`: el resultado de `verify.py` al momento de exportar.
- `audit_logs/<nodo>.json` y `audit_logs/<nodo>.pub`: la bitácora de cada nodo y la llave pública con la que se verifica.
- `testigo/checkpoints.jsonl`: los puntos de control del testigo.
- `incidentes.json`: la bitácora de vulneraciones del Art. 33.
- `soa_extract.html`: el extracto de la declaración de aplicabilidad.
- `pentest_report.html` y `.json`, si se corrió `attacks.run`.

La página `/auditoria` de la web carga el zip y recalcula los hashes, el encadenado y el último punto de control sin depender del nodo.

## Ley estatal de protección de datos

La ley que se usa es la Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Querétaro (LPDPPSO Qro), en el texto publicado por la biblioteca de la Legislatura (publicación original del 26/01/2018 en *La Sombra de Arteaga*, última reforma del 30/09/2021). Solo la versión impresa del periódico oficial es oficial, y no se ha confirmado si la ley estatal ya está armonizada con la Ley General de 2025 (DOF 20/03/2025).

| Principio u obligación | Artículos | En el código |
|---|---|---|
| Licitud | 11 | Sin política con fundamento legal no hay consulta |
| Finalidad | 12 | El `purpose_code` va firmado y el custodio lo revisa |
| Lealtad | 13 | Ninguna consulta oculta: cada una queda en las dos bitácoras y el ciudadano la puede ver |
| Consentimiento y sus excepciones | 14 a 16 (16 fr. II) | Cada política guarda la excepción en la que se apoya |
| Calidad | 17 | La fuente es la dependencia que tiene el dato, y la respuesta lleva `data_as_of`. El plazo de conservación y la purga de bitácoras todavía no están definidos (Art. 18) |
| Proporcionalidad | 19 | De regreso solo viajan booleanos, los parámetros van fijos y cada custodio recibe solo los campos de su predicado |
| Responsabilidad, privacidad por diseño y por omisión | 23 y 24 | Bitácoras firmadas, paquete de evidencia y minimización como comportamiento por omisión |
| Medidas de seguridad y sistema de gestión | 25 a 28 | mTLS, cifrado de extremo a extremo, MFA y llaves por nodo. El Art. 28 pide documentarlas en un sistema de gestión, que es donde entra el SGSI de ISO 27001 |
| Documento de seguridad | 29 y 30 | El paquete de evidencia alimenta su inventario, análisis de riesgo y monitoreo |
| Vulneraciones | 31 a 35 | `incidentes.json` es la bitácora del Art. 33. Recalcular el HMAC sobre la base del custodio, o cruzar el seudónimo con el folio en `expedientes.db` de SEJUVE, permite saber a quién avisar según el Art. 34 |
| Derechos ARCO | 37 a 51 | Acceso con el rastreador ciudadano (hoy con datos de ejemplo). La rectificación se hace en la dependencia que tiene el dato, y la cancelación y la oposición siguen por el proceso de cada dependencia |
| Transferencias | 59 a 64 (60 convenio, 61 deber del receptor, 63 aviso, 64 fr. II) | Cada consulta queda registrada como una transferencia con su fundamento |
| Evaluación de impacto (EIPD) | 68 a 72 (69 fr. III, 70) | Un sistema con transferencias es tratamiento intensivo, por lo que la EIPD se presenta 30 días antes de arrancar. El diseño y las bitácoras son su insumo |

El fundamento de las dos políticas de la demo es el Art. 64 fr. II (transferencia entre responsables para facultades propias, compatibles o análogas, sin consentimiento), con los Arts. 16 fr. II y 63. El Art. 60 pide formalizar la transferencia con un convenio, salvo cuando se ejercen facultades expresamente conferidas.

## Ley Nacional para Eliminar Trámites Burocráticos

La ley nacional de trámites (DOF 16/07/2025, en vigor al día siguiente) aplica también a estados y municipios. Tres artículos tocan directamente a ARCO:
- **Art. 6 fr. VI:** pide que los sistemas de los sujetos obligados intercambien información de forma segura para que, previa autorización de su titular, los datos que ya tienen se consulten y no se vuelvan a pedir. Esto implica que, en producción, la solicitud debe incluir la autorización expresa del ciudadano (hoy la pantalla no la tiene).
- **Art. 78:** prohíbe pedir información disponible en el Expediente Digital Ciudadano o documentos digitales que la autoridad ya tenga.
- **Art. 76:** si un estado tiene un expediente digital local o un mecanismo análogo, debe asegurar su interoperabilidad con el Expediente Digital Ciudadano y con Llave MX. La integración de ARCO con ambos no está diseñada todavía.

## Pendiente para producción

- Llenar el convenio y las reglas de operación en la política (hoy `Programa __` y `Convenio __`) y volver a firmar el documento. La versión de la demo vence el 4 de diciembre de 2026.
- Confirmar con jurídico el fundamento, el órgano garante vigente y la armonización de la ley estatal.
- Definir el plazo de conservación y el procedimiento de purga de las bitácoras.
- Agregar la autorización del titular en la solicitud (LNETB Art. 6 fr. VI) y el aviso de privacidad por propósito.
- Presentar la EIPD 30 días antes de arrancar el piloto.
