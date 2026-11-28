# ARCO — Matriz de permisos y análisis por rol

**Autor:** Diego Pasaye (@shapelessrodent, robótica / sistemas). Integrada y actualizada al repo el 27-nov-2026.
**Proyecto:** ARCO (Arquitectura de Resguardo y Consulta Oficial) · *Verificar sin copiar* · Equipo Overfitters · Hackathon Querétaro Digital 2026
**Estado del código revisado:** `origin/main` en `e4cd09c` (27-nov-2026, 19:27), con el PR #58 "Acceso con TOTP, sesiones y permisos por rol" ya fusionado.
**Fuentes:** `BLUEPRINT.md` (§1, §2.Q3, §2.Q5–Q7, §4), `WORKPLAN.md`, `CONTRIBUTING.md`, `doc/registry.md`, `doc/rate-limit.md`, [`doc/qa/politica-legal-seudonimos.md`](politica-legal-seudonimos.md), `node/app.py`, `node/auth.py`, `hub/app.py`, `registry/app.py`, `registry/trust.py`, `registry/sign_config.py`, `common/audit.py`, `common/schemas.py`, `config/global_config.yaml`, `config/trust_roots.json`, `attacks/`.

> **Cómo leer este documento.** Las secciones 2 a 6 son el diseño de Diego: dicen qué *debe* poder hacer cada rol. **La matriz manda** (decisión de Felipe, §10): donde el backend no coincide, se anota como desfase del backend, no se corrige la matriz. El estado real del código está en §5.1 (por acción) y §7 (brechas), siempre con `archivo:línea` sobre `origin/main`. Las líneas pueden moverse con PRs posteriores.

---

## 1. Contexto y regla general

ARCO es un conector federado de verificación de mínima divulgación entre dependencias del estado de Querétaro. Un funcionario (p. ej. de SEJUVE) necesita verificar que una persona cumple los requisitos de un programa; en lugar de pedir copias de documentos, pregunta a la dependencia que ya tiene el dato y recibe **solo una respuesta firmada sí/no** (predicado). El dato crudo nunca sale del custodio.

Reglas que condicionan toda la matriz:

1. **Negar por default** (A.5.15): nada se puede preguntar sin una política firmada 2 de 3 que diga *quién → a quién → para qué → qué predicado exacto* (`config/global_config.yaml`).
2. **El custodio es autoridad** (`node/policy.py`): ambos lados verifican la política, pero quien tiene el dato tiene la última palabra.
3. **Conocimiento, no datos:** cada rol recibe la mínima información necesaria para su función, nunca el dato crudo, salvo el custodio que ya lo tenía.
4. **Todo atribuido:** cada consulta lleva `officer_ref`, `folio`, `purpose_code` y `tx_id`, y queda en la bitácora encadenada de ambos nodos (A.8.15).
5. **Segregación de funciones** (A.5.3): operar, auditar, administrar y firmar son roles distintos que no deben coincidir en la misma persona (ver §6).

La matriz se lee en dos modos:

- **Demo (hoy):** lo que el código de `main` ya permite o no permite (§5.1 y §7).
- **Producción (diseño):** lo que el BLUEPRINT promete y la matriz exige para que el sistema sea defendible ante un auditor (ISO 27001 Anexo A y LPDPPSO Qro).

---

## 2. Catálogo de roles

Ocho roles de personas (R1–R8) y dos actores de sistema (R9 hub, R10 nodo par). La columna "Quién es" traduce el lenguaje coloquial al rol del sistema. Los identificadores del backend están en §2.1.

| ID | Rol | Quién es | Dónde actúa |
|---|---|---|---|
| R1 | **Ciudadano** (sujeto de datos) | La persona a la que se consulta. En producción usa el *rastreador ciudadano* (#26) "¿Quién consultó mis datos?" | Hub, endpoint público de consulta propia |
| R2 | **Operador de trámite** | Quien atiende una convocatoria (p. ej. SEJUVE-JUVENTUDES-2026) y verifica los requisitos de sus aspirantes. También el funcionario de cualquier dependencia que ejecuta un trámite | UI del funcionario vía hub → API local de su nodo (`/api/verify`) |
| R3 | **Supervisor de área** | Jefe inmediato del operador; revisa la actividad de su equipo sin operar consultas | UI de supervisión (vista agregada) |
| R4 | **Oficial de Protección de Datos (DPO)** | Del lado del solicitante (DPO SEJUVE) y del custodio (DPO de Registro Civil, CEA o Finanzas). Lee bitácoras, exporta evidencia, co-firma políticas | API local de su nodo, registro 2 de 3, `evidencia.zip` |
| R5 | **Admin de nodo / operaciones STI** | El técnico de datos: despliega y opera las VM de los nodos, rota certificados, refresca la config firmada, vigila alertas | API local de cada nodo (`/api/registry/refresh`), infraestructura (`pki/`, `run_all.py`) |
| R6 | **Oficial de ciberseguridad / red team** | Ejecuta los ataques guionizados (`attacks/`), revisa `pentest_report`, `incidentes.json`, rechazos de handshake TLS y cabeceras | Consola de ataques vía hub, scripts `attacks/`, bitácoras |
| R7 | **Firmantes de política (quórum 2 de 3)** | STI + DPO del solicitante + DPO del custodio. Firman `global_config.yaml` completo: llaves **y** políticas (C12) | `registry/sign_config.py`, llaves de firma fuera de los nodos |
| R8 | **Auditor interno / testigo externo** | Órgano Interno de Control o Contraloría (testigo que STI no administra, C21); auditoras ISO y de la Comisión. Reciben checkpoints firmados y corren `verify.py` con conciliación | `verify.py`, paquete de evidencia, `testigo/checkpoints.jsonl` |
| R9 | **Hub** (proceso, operado por STI) | Agrega eventos SSE y hace de proxy de la UI del funcionario. **Solo metadatos** | `hub/app.py` (`/events`, `/internal/event`, `/api/officer/*`) |
| R10 | **Nodo par / dependencia custodia** | Los otros nodos (Registro Civil, CEA, Finanzas) como pares de red mTLS | API de pares `:900x` (`/v1/query`) |

No es un rol, pero acota la matriz: **el registro es un directorio** (`registry/app.py:14-20`, solo `GET /global_config.yaml`, sin API de escritura). Nadie "opera" el registro: se firma fuera y los nodos lo verifican y lo cachean (`doc/registry.md`, `registry/trust.py:150-183`).

### 2.1 Equivalencias de nombres de rol

Manda la matriz. "Desfase del backend" es lo que el código tendría que alcanzar. Hoy la UI (rama `cs/ui-foundation`, `web/src/lib/arco/labels.ts`) todavía no tiene etiquetas de rol; la columna "En pantalla" es la propuesta y sale de los nombres en español de BLUEPRINT §2.Q7.

| Matriz | Identificador en el backend | En pantalla | Desfase del backend |
|---|---|---|---|
| R1 Ciudadano | — (no existe) | Ciudadano | Sin cuenta ni superficie; depende de #26 (abierto) |
| R2 Operador de trámite | `operador_tramite` (`node/auth.py:25`; `roles` de las políticas en `config/global_config.yaml:44-45` y `:78-79`) | Operador de trámite | Coincide |
| R3 Supervisor de área | `supervisor_area` (`node/auth.py:25`) | Supervisor de área | No existe la noción de equipo o área: ve la bitácora completa del nodo (§7 B2) |
| R4 DPO | Cuenta de sesión: `dpo` (`node/auth.py:25`). Llave de firma: `dpo_sejuve`, `dpo_registro_civil`, `dpo_cea` (`config/trust_roots.json:2-7`) | Oficial de Protección de Datos (DPO) | No hay `dpo_finanzas` como firmante ni quórum para Finanzas (`config/trust_roots.json:8-19`). La cuenta `dpo` y la llave `dpo_*` son artefactos separados (§11) |
| R5 Admin de nodo / STI | `admin_nodo` (`node/auth.py:25`) | Admin de nodo | No lee incidentes ni bitácora operativa: `/api/audit` le da 403 (`node/app.py:314-317`) |
| R6 Ciberseguridad | — (no existe) | Ciberseguridad | El runner de ataques entra con una cuenta `operador_tramite` llamada `pentest` (`attacks/run.py:86`, `attacks/client.py:94-97`) |
| R7 Firmante de política | Firmantes `sti`, `dpo_sejuve`, `dpo_registro_civil`, `dpo_cea` (`config/trust_roots.json:2-7`, `registry/sign_config.py:30-31`); no es rol de sesión | Firmante de política | En la demo solo firman `sti` y `dpo_sejuve` (§10.3) |
| R8 Auditor / testigo | — (no existe). El testigo es el archivo `data/testigo/checkpoints.jsonl` (`common/audit.py:67-69`) | Auditor / testigo | Sin cuenta; el testigo vive en la misma máquina que los nodos |
| R9 Hub | Proceso `hub` (`config/nodes.json:2`) | Hub | Coincide |
| R10 Nodo par | `NodeId`: `sejuve`, `registro_civil`, `cea`, `finanzas` (`config/nodes.json:4-9`) | Nombre de la dependencia | Coincide |

---

## 3. Catálogo de recursos (objetos de información)

| # | Recurso | Contenido real | Clasificación |
|---|---|---|---|
| O1 | **Dato de identificación crudo** | CURP, `cuenta_cea` | PII. Solo vive en la base del custodio, dentro del sobre E2EE en tránsito y en el expediente del trámite del solicitante. **El conector no agrega copias** (C23) |
| O2 | **Resultado de predicado** | `edad_en_rango_18_29: true`, `cuenta_activa_en_municipio: true` | Dato personal derivado; viaja como aserción firmada con vigencia de 10 min |
| O3 | **Aserción firmada + `subject_salt`** | Prueba criptográfica de qué respondió el custodio y sobre quién (C20) | Evidencia del trámite; sin CURP |
| O4 | **Bitácora de nodo** | `tx_id`, `ts`, dirección, peer, `purpose_code`, `policy_id`, `officer_ref`, `subject_pseudonym` (HMAC por nodo, no enlazable entre dependencias), `decision`, `req_hash`, `assertion_hash`, `prev/hash/sig` | Seudonimizada; nunca el valor del resultado ni la CURP |
| O5 | **Incidentes** | `incidentes.json` (bitácora del art. 33 LPDPPSO): `CONFIG_QUORUM`, `RATE_LIMIT`, `POLICY_NO_PURPOSE`, `SUBJECT_COMMIT_MISMATCH`, nodo revocado, replay… | Metadatos y códigos |
| O6 | **Eventos del hub** | `kind`, `node`, `peer`, `purpose_code`, `decision`, `reason`, `tx_id`, `iso` | Solo metadatos |
| O7 | **Config firmada** | `global_config.yaml`: llaves públicas (`x_pub`, `kem_ek`, `ed25519_vk`) y políticas con `legal_basis` | Pública, protegida por firma 2 de 3 |
| O8 | **Paquete de evidencia** | `evidencia.zip`: bitácoras, `verify_report.json`, `testigo/checkpoints.jsonl`, `incidentes.json`, `soa_extract.html`; en diseño también `access_review.csv` y `pentest_report` | Evidencia de cumplimiento |
| O9 | **Reporte de pentest / scripts de ataque** | `attacks/*.py`, `pentest_report.html/.json` con ataque, hora, esperado vs observado y la entrada de bitácora que lo registró | Interno de seguridad |
| O10 | **Llaves privadas** | Demo: archivos `*.key` ignorados por Git (las de firma, cifradas con contraseña). Producción: HSM/PKCS#11 u OpenBao, por nodo y por firmante | Secreto máximo |
| O11 | **BD legada del custodio** | Vista de solo lectura restringida por columnas | PII; acceso solo vía predicados de la lista blanca, nunca SQL libre |
| O12 | **`subject_salt`** | 32 bytes aleatorios por solicitud, guardados junto a la aserción en el expediente | Secreto del trámite; nunca se registra en bitácora ni va al hub |

---

## 4. Matriz de permisos rol × recurso (diseño)

Leyenda: **✓** acceso pleno · **◐** acceso parcial con condiciones (ver nota) · **✗** sin acceso · **—** no aplica.

| Recurso | R1 Ciudadano | R2 Operador | R3 Supervisor | R4 DPO | R5 Admin nodo | R6 Cibersec | R7 Firmante | R8 Auditor/testigo | R9 Hub | R10 Nodo par |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|
| O1 Dato crudo (CURP, cuenta CEA) | ◐1 | ◐2 | ✗ | ✗ | ✗ | ✗ | ✗ | ◐3 | ✗ | ✓ (el suyo) |
| O2 Resultado (booleano) | ◐4 | ✓ (solo su trámite) | ◐5 | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | — |
| O3 Aserción firmada + salt | ◐6 | ✓ (su trámite) | ✗ | ◐7 | ✗ | ◐8 | ✗ | ✓ (con consentimiento o vía legal) | ✗ | — |
| O4 Bitácora del nodo | ◐9 | ✗ | ◐10 | ✓ | ◐11 | ✓ | ✗ | ✓ (export) | ✗ | ◐12 |
| O5 Incidentes | ◐13 | ✗ | ◐10 | ✓ | ✓ | ✓ | ✗ | ✓ | ◐14 | ◐14 |
| O6 Eventos del hub | ◐13 | ✓ (feed en vivo) | ✓ | ✓ | ✓ | ✓ | ✗ | ◐15 | ✓ (genera) | ✓ (publica) |
| O7 Config firmada (políticas + llaves) | ◐16 | ✓ (lectura) | ✓ (lectura) | ✓ (y co-firma) | ✓ (y refresh) | ✓ (lectura) | ✓ (firma) | ✓ (snapshot) | ✗17 | ✓ (verifica y cachea) |
| O8 Paquete de evidencia | ✗ | ✗ | ◐10 | ✓ (exporta) | ◐18 | ◐19 | ✗ | ✓ (recibe y verifica) | ✗ | ✗ |
| O9 Pentest / ataques | ✗ | ✗ | ✗ | ◐20 | ◐21 | ✓ (ejecuta) | ✗ | ✓ (reporte) | ◐22 | ◐22 |
| O10 Llaves privadas | ✗ | ✗ | ✗ | ✗ (co-firma con su llave propia) | ✓ (custodia y rota) | ◐23 | ✓ (las de firma) | ✗ | ✗ | ✓ (las suyas) |
| O11 BD legada | ✗ | ✗ | ✗ | ✗ | ◐24 | ✗ | ✗ | ✗ | ✗ | ✓ (vía predicados) |
| O12 `subject_salt` | ✗ | ✓ (expediente) | ✗ | ✗ | ✗ | ✗ | ✗ | ◐3 | ✗ | ✗ |

Notas (las condiciones son parte del permiso):

1. **Ciudadano sobre O1:** nunca ve datos de *otros*; ve *sus propios* datos ante su custodio por el proceso de derechos ARCO de esa dependencia. El conector no le da O1: le da visibilidad de las consultas (proyección de O4/O6 en el rastreador).
2. **Operador sobre O1:** captura folio, CURP y cuenta CEA de su aspirante en el formulario (`VerifyRequest`); es el dato que el trámite ya tenía. El conector **no** lo guarda en bitácora ni lo manda al hub; solo viaja dentro del sobre al custodio. Prueba: `doc/rate-limit.md`, "los eventos nunca llevan CURP, cuenta CEA, folio o resultados".
3. **Auditor/testigo sobre O1, O3 y O12:** el testigo recibe checkpoints (solo hashes) por diseño. Para reconstruir "sobre quién era este sí" hace falta el expediente del trámite (aserción + `subject_salt` + sujeto), que se presenta caso por caso en una investigación formal, no por acceso general (C20).
4. **Ciudadano sobre O2:** ve *que* se hizo una consulta y su resultado (lealtad, art. 13: ninguna consulta oculta) vía rastreador #26, solo lo referente a él. Antes de consultar resuelve un CAPTCHA autoalojado (C32, #91); el rastreador todavía es simulado, así que hoy ningún endpoint consume el pase que entrega el CAPTCHA.
5. **Supervisor sobre O2:** vista agregada del equipo (números, tendencias, alertas), no la fila de un aspirante ajeno.
6. **Ciudadano sobre O3:** el rastreador muestra quién, cuándo y con qué fundamento (arts. 63 y 64); no la aserción criptográfica.
7. **DPO sobre O3:** sí, como evidencia de transferencia (arts. 63–64), solo para exportar evidencia, no para ejecutar consultas (segregación, §6).
8. **Cibersec sobre O3:** solo como material de ataque o prueba (p. ej. aserciones vencidas); nunca para decidir trámites.
9. **Ciudadano sobre O4:** en producción, la fila del rastreador es una **proyección** de la bitácora (su `subject_pseudonym` + fecha + dependencia + fundamento), no la bitácora completa.
10. **Supervisor sobre O4, O5 y O8:** solo la auditoría de su propio equipo (sus `officer_ref`), no la de toda la dependencia. Hoy el backend no lo cumple: ver §7 B2 y §10.2.
11. **Admin de nodo sobre O4:** lectura operativa para vigilancia técnica (errores, latencia, disco, incidentes). El admin **no** ve decisiones con contenido más allá de códigos; la lectura completa es del DPO (A.5.3). Estado en §5.1.
12. **Nodo par sobre O4:** solo interactúa con su contraparte en transacciones; no lee la bitácora ajena. La conciliación (unión por `tx_id` + `req_hash`) la hace el verificador, no el par.
13. **Ciudadano sobre O5 y O6:** proyección del rastreador, solo consultas sobre su persona. Los incidentes técnicos globales no son su superficie.
14. **Hub y nodo par sobre O5:** solo metadatos. Por construcción, `HubEvent` (C1/C7) no puede contener CURP, folio, salt ni resultados: el esquema congelado lo impide (`common/schemas.py`).
15. **Testigo sobre O6:** no consume el feed; recibe *checkpoints firmados* (`{node, seq, head_hash, ts}`). El feed del hub es superficie de demo.
16. **Ciudadano sobre O7:** en producción, el rastreador le muestra el `legal_basis` y el aviso de privacidad de la política que amparó la consulta sobre él (información, arts. 20–22).
17. **El hub no lee la config como documento de confianza:** no la necesita para operar; si la necesitara para filtrar, solo del snapshot que el nodo ya validó. El hub queda fuera de la ruta de confianza.
18. **Admin sobre O8:** participa en la generación técnica del zip si el diseño lo requiere, pero exportar es acción del DPO (BLUEPRINT §2.Q7).
19. **Cibersec sobre O8:** le corresponde el contenido de `pentest_report` dentro del paquete (C28); el resto lo produce el DPO o la auditoría.
20. **DPO sobre O9:** lee el reporte (es evidencia A.8.29); no lanza ataques.
21. **Admin sobre O9:** provee el entorno de ataque (consola, red); no interpreta resultados.
22. **Hub y nodos sobre O9:** los ataques llegan como cualquier par (y deben ser rechazados y registrados); el hub solo recibe el evento `attack` para pintarlo.
23. **Cibersec sobre O10:** nunca las llaves de producción; en la demo trabaja con llaves sintéticas generadas por `data/keys.py` o `registry/demo.py`.
24. **Admin sobre O11:** opera la VM y el usuario SQL de solo lectura; la vista se restringe por columnas y el acceso al dato real es del predicado, no de la persona. Sin SQL libre.

---

## 5. Matriz funcional: acciones y endpoints (diseño)

Qué puede **hacer** cada rol. El estado en `main` de cada fila está en §5.1.

| Acción / superficie | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | Nota de diseño |
|---|:--:|:--:|:--:|:--:|:--:|:--:|:--:|:--:|---|
| A1 `POST /api/verify` (consultar aspirante, con folio) | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | Cuota de hasta 30/h por funcionario (`node/ratelimit.py`) |
| A2 `POST /api/demo/unauthorized` (botón de ataque) | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | Salta a propósito el chequeo de propósito; Finanzas lo niega y ambos lados lo registran |
| A3 `GET /api/audit` (bitácora del nodo) | ✗ | ✗ | ◐ (su equipo) | ✓ | ◐ (operativa) | ✓ | ✗ | ✓ vía export | — |
| A4 `POST /api/registry/refresh` | ✗ | ✗ | ✗ | ◐ (validar) | ✓ | ◐ (prueba) | ✗ | ✗ | Endpoint de administración |
| A5 `/api/officer/*` vía hub (proxy) | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | — |
| A6 `GET /events` (SSE del hub) | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | ✗ | Solo metadatos por esquema |
| A7 `POST /internal/event` | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | Solo nodos; en producción con mTLS o lista blanca de nodos |
| A8 `GET /global_config.yaml` (registro) | ✗ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Público por diseño; la firma da integridad |
| A9 Firmar `global_config.yaml` (2 de 3) | ✗ | ✗ | ✗ | ✓ | ✗ (STI firma con su llave propia, fuera de su rol de admin) | ✗ | ✓ | ✗ | Quórum por custodio (`registry/trust.py`) |
| A10 Consultas a pares `/v1/query` (mTLS) | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ (ataque guionizado; se espera rechazo) | ✗ | ✗ | Solo nodos con certificado y llave en la config firmada |
| A11 Rotar certificados y llaves de nodo | ✗ | ✗ | ✗ | ✗ | ✓ | ◐ | ✗ | ✗ | Rotación y revocación vía registro (O10) |
| A12 Correr `verify.py` (cadena + conciliación) | ✗ | ✗ | ✗ | ✓ | ◐ | ✓ | ✗ | ✓ | Botón en la UI diseñado |
| A13 Exportar `evidencia.zip` | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✗ | ✗ | — |
| A14 Ejecutar ataques (`attacks/`) | ✗ | ✗ | ✗ | ✗ | ◐ (entorno) | ✓ | ✗ | ✗ | Solo cibersec |
| A15 Ejercer derechos ARCO (ver sus consultas, pedir rectificación) | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | Rastreador #26; la rectificación siempre en el custodio de origen |
| A16 Co-firmar o votar una política nueva | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | ✓ | ✗ | R4 y R7 son los mismos humanos en actos distintos |
| A17 Ver `pentest_report.html` | ✗ | ✗ | ✗ | ✓ | ◐ | ✓ | ✗ | ✓ | C28 |
| A18 Recibir checkpoint firmado (testigo) | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | C21/C25: tras cada deny y antes de cada verify/export |
| A19 Ver resultados de otro funcionario | ✗ | ✗ | ◐ | ✗ | ✗ | ✗ | ✗ | ✗ | — |

### 5.1 Estado en `main` por acción

**Cerrada:** el backend hace lo que pide la matriz. **Parcial:** lo hace en parte o con otra frontera. **Abierta:** no lo hace.

| # | Quién puede hoy | Estado | Evidencia en `origin/main` |
|---|---|---|---|
| A1 | Solo sesión `operador_tramite` con ese propósito en su cuenta y en el `roles` de la política; cuota por `officer_ref` de la sesión, el mínimo de las políticas (30) | **Cerrada** | `node/app.py:247-260` (rol en 248, propósito en 250-251, `roles` de la política en 254-255, cuota en 256-259), `node/app.py:278-298` |
| A2 | Cualquier `operador_tramite` con el propósito (usa el mismo `charge_query`); no existe un rol de cibersec | **Abierta** (desfase: la matriz dice solo R6) | `node/app.py:300-305`; pregunta abierta §11.1 |
| A3 | `dpo` y `supervisor_area`, los dos con la bitácora **completa** del nodo; `admin_nodo` recibe 403; R6 y R8 no tienen cuenta | **Parcial** | `node/app.py:314-317`; prueba `tests/test_auth.py:75-80` |
| A4 | Solo `admin_nodo`; el DPO no puede validar | **Parcial** (lo esencial, solo R5, está cerrado) | `node/app.py:271-276`; el middleware no exige registro vigente en esta ruta para poder recuperarlo (`node/app.py:81-82`) |
| A5 | Cualquiera llega al proxy; el hub reenvía `Authorization` y el nodo SEJUVE aplica el rol. El proxy solo apunta a SEJUVE | **Cerrada** para SEJUVE (el filtro vive en el nodo, no en el hub) | `hub/app.py:77-102` (destino fijo `sejuve` en 83, reenvío de `Authorization` en 91-92) |
| A6 | Cualquier cliente, sin sesión (incluye R1, R7 y R8) | **Abierta** (más abierto que la matriz; el contenido sigue siendo solo metadatos) | `hub/app.py:43-65` |
| A7 | Cualquier proceso local, sin autenticación | **Abierta** (B7) | `hub/app.py:32-40` |
| A8 | Cualquiera, por diseño | **Cerrada** | `registry/app.py:14-20` |
| A9 | Quien tenga dos llaves de firma `*.key` y su contraseña, por CLI. En la demo, `data/keys.py` firma con `sti` y `dpo_sejuve` y descarta las llaves privadas | **Parcial** (el quórum se verifica; el custodio no firma, §10.3) | `registry/sign_config.py:17-21`, `:39`; `data/keys.py:10`, `:41`; verificación en `registry/trust.py:113-117` y `:137-139` |
| A10 | Solo nodos con certificado de la CA y llave en la config firmada; el ataque de nodo renegado usa el cliente mTLS de SEJUVE | **Cerrada** | `node/app.py:120-131`; `attacks/client.py:77-79` |
| A11 | Quien tenga acceso al sistema de archivos (`pki/make_ca.py`, `data/keys.py`); no hay control de rol | **Abierta** (fuera de la API; en producción es control de infraestructura) | `data/keys.py:4-10` |
| A12 | Quien tenga acceso a los `audit.db`, por CLI; no hay endpoint ni rol | **Parcial** (el verificador existe, #17 cerrado) | `verify.py:243-277` |
| A13 | Quien tenga acceso a los archivos, por CLI; no hay endpoint ni rol | **Parcial** (#18 cerrado; `pentest_report` dentro del zip está en el PR #61, abierto) | `evidence/export.py:410-506` |
| A14 | Quien corra `python -m attacks.run` con una cuenta (por defecto `pentest`, provisionada como `operador_tramite`). El runner lee las bitácoras directo del SQLite, sin pasar por `/api/audit` | **Abierta** (desfase: no hay rol R6) | `attacks/run.py:68-74`, `:86`; `attacks/client.py:33-41`, `:94-97` |
| A15 | Nadie | **Abierta** (B4, #26 abierto) | — |
| A16 | Igual que A9 | **Parcial** | Igual que A9 |
| A17 | Quien abra `data/pentest_report.html` | **Parcial** (el reporte existe, #22 cerrado; sin control de rol) | `attacks/run.py:8`, `:61` |
| A18 | Los nodos escriben un checkpoint firmado tras cada deny en `data/testigo/checkpoints.jsonl`, en la misma máquina | **Parcial** (no hay checkpoint antes de verify/export ni testigo fuera de STI) | `common/audit.py:106-108`, `:111-125`, `:67-69` |
| A19 | Nadie: los resultados no se guardan en la bitácora ni en eventos. El supervisor sí ve los `officer_ref` y seudónimos de todo el nodo | **Cerrada** en resultados; ver A3 para metadatos | `node/app.py:317`; `evidence/export.py:28` |

---

## 6. Casos de uso por rol

### R1 — Ciudadano (sujeto de datos)
**Caso de uso:** "Inscribí mi solicitud al programa; ¿quién ya consultó mis datos, cuándo y con qué fundamento? Y si algo está mal, corregirlo."
**Lo que necesita:** una vista legible (rastreador #26) de las consultas sobre su persona: dependencia consultada, fecha y hora, propósito, fundamento legal de la política y decisión. Es la alternativa legible a un aviso de privacidad que nadie lee (C33) y el disuasor de la pesca interna por atribución (BLUEPRINT §1, fila 4).
**Lo que nunca debe ver:** datos de otros ciudadanos, llaves, bitácoras ajenas ni seudónimos que le permitan reidentificar a terceros.
**Por qué la ley lo exige:** lealtad (art. 13: nada oculto), información (arts. 20–22), derechos ARCO (arts. 37–51). ARCO apoya Acceso y Rectificación directamente; Cancelación y Oposición siguen el proceso de cada dependencia.
**En la demo y en producción:** CAPTCHA autoalojado en la identificación (C32, #91), que solo frena la automatización barata. **En producción:** el seudónimo que la bitácora guarda por nodo es lo que permite mostrarle sus consultas sin exponer el expediente.

### R2 — Operador de trámite
**Caso de uso:** "Recibo 200 aspirantes para la convocatoria SEJUVE-JUVENTUDES-2026; necesito saber, por cada folio, si cumple edad (Registro Civil) y residencia (CEA), sin juntar PDFs."
**Lo que necesita:** capturar folio, CURP y cuenta CEA, lanzar la verificación y leer **solo el veredicto por custodio** (verde, rojo u omitido). Un folio por ciudadano (C15), cuota de 30 consultas por hora con `Retry-After` (`doc/rate-limit.md`) y su identidad (`officer_ref`) grabada en ambos nodos.
**Lo que nunca debe ver:** la bitácora, las políticas en detalle operativo, los datos de otros funcionarios ni nada que permita usar el conector como buscador (no hay oráculo de existencia: "no existe" y "no cumple" responden igual, C29).
**Nota de diseño:** `false` nunca rechaza automáticamente; manda a revisión manual (§1, fila 12). El sistema elimina copias, no decisiones.

### R3 — Supervisor de área
**Caso de uso:** "¿Cuántas verificaciones hizo mi equipo hoy? ¿Alguien está agotando su cuota o generando alertas?"
**Lo que necesita:** agregados de la actividad de **sus** funcionarios (volumen, rechazos, alertas por código), para supervisar y para autorizar revisiones manuales cuando un predicado da `false`.
**Lo que nunca debe ver:** consultas fuera de su propósito (el supervisor del programa A no ve el programa B) ni la fila individual de un aspirante que no le corresponde.

### R4 — Oficial de Protección de Datos (DPO)
**Caso de uso:** "Si hay un incidente, ¿qué entregó mi dependencia, a quién y con qué fundamento? Necesito probarlo y reportarlo."
**Lo que necesita:** lectura completa de la bitácora de **su** nodo (seudonimizada), `incidentes.json` (bitácora del art. 33), exportar el paquete de evidencia (`evidencia.zip`, #18), correr `verify.py` (cadena + conciliación de los dos lados por `tx_id`, C4) y co-firmar o revocar políticas en el quórum 2 de 3 con su llave de firma.
**Lo que nunca debe hacer:** ejecutar verificaciones de trámite (segregación A.5.3: quien audita no opera; quien opera no audita). Por eso la política trae `roles: [operador_tramite]`.
**Por qué es el rol estrella del diseño:** lo marcó el mentor (C27): la dependencia comparte porque ARCO le da **prueba firmada** de exactamente qué respondió, a quién y bajo qué artículo. Ese poder de defensa es del DPO.

### R5 — Admin de nodo / técnico de datos (STI)
**Caso de uso:** "Despliego las VM de los nodos en el centro de datos estatal, roto certificados, mantengo la config firmada al día y atiendo alertas técnicas."
**Lo que necesita:** `POST /api/registry/refresh` para recuperar una caché vencida (`doc/registry.md`), rotación de llaves y certificados (`pki/`, `data/keys.py`), salud de procesos, eventos de incidente para vigilancia y acceso a la infraestructura (`run_all.py`, `pki/make_ca.py`).
**Lo que nunca debe ver ni hacer:** resultados de trámites, datos crudos, la bitácora completa (es del DPO) y, sobre todo, **no puede cambiar políticas solo**: root en la VM no sustituye al quórum 2 de 3 ni burla al testigo externo (C21), que detecta la reescritura de la bitácora hasta el último checkpoint.
**Honestidad del diseño:** STI con root es parte de confianza, igual que hoy (§1, fila 17); la matriz lo acota con segregación y evidencia.

### R6 — Oficial de ciberseguridad / red team
**Caso de uso:** "Debo demostrar que el sistema resiste fuerza bruta, replay, nodos renegados y manipulación de bitácora, y dejar constancia."
**Lo que necesita:** ejecutar los scripts de `attacks/` (propósito no autorizado, replay, manipulación de bitácora, nodo renegado con certificado válido de la CA pero llave fuera de la config, enumeración de CURPs), leer los rechazos (`incidentes.json`, eventos con `alert: true`) y producir `pentest_report.html/.json` con hora, resultado esperado vs observado y la entrada de bitácora que lo registró (C28, A.8.29).
**Lo que nunca debe ver:** datos crudos por vía del conector; sus ataques **deben fracasar en obtenerlos**, y esa es la evidencia. La enumeración solo funcionaría si existiera el oráculo de existencia, y el diseño lo elimina.
**Nota operativa:** la consola de ataques vía hub (`/api/demo/unauthorized`) es superficie de demo; en producción los ataques se hacen en ambiente de pruebas, no contra producción.

### R7 — Firmantes de política (quórum 2 de 3)
**Caso de uso:** "SEJUVE quiere preguntar algo nuevo a un custodio; alguien debe autorizar esa pregunta con fundamento legal, o nadie podrá preguntar nada."
**Lo que necesita:** sus llaves de firma (separadas de las llaves de nodo), el documento `global_config.yaml` a versionar y la herramienta `registry/sign_config.py`. La firma cubre el documento **completo**: llaves públicas de los nodos y políticas (C12), para que comprometer el registro no permita meter una `kem_ek` controlada por un atacante.
**Lo que nunca debe hacer:** administrar nodos con esa llave (la llave de firma no toca la infraestructura) ni ejecutar consultas. Un cambio requiere versión nueva y dos firmas distintas; repetir una firma no cuenta (`registry/trust.py:108-109`) y los nodos rechazan retrocesos y equivocaciones (`registry/trust.py:170-173`).
**Demo:** `config/bad_policy_1sig.yaml`, con una sola firma, produce `CONFIG_QUORUM` en la bitácora de cada nodo.

### R8 — Auditor interno / testigo externo (OIC, Contraloría, Comisión)
**Caso de uso:** "Recibo checkpoints firmados; si alguien reescribe la bitácora (aunque administre ambos lados), lo detecto. Y si hay auditoría, verifico el paquete completo."
**Lo que necesita:** los checkpoints `{node, seq, head_hash, ts}` entregados por fuera de la administración de STI (C21), `verify.py` con conciliación por `tx_id` (C4) y el paquete `evidencia.zip` (O8) para revisar SoA, accesos, incidentes y pentest.
**Lo que nunca debe ver:** datos crudos ni llaves. Su poder es de integridad (hashes y firmas), no de contenido. PII solo en investigación formal con el expediente (O3 + O12, nota 3 de §4).
**Ventana honesta:** el testigo protege hasta el último checkpoint presenciado; por eso los checkpoints se emiten tras cada deny y antes de cada verify o export (C25).

### R9 — Hub
No es persona, pero acota el diseño: el hub **solo ve metadatos** (C1/C7). Si se compromete, se filtran eventos (seudónimos, propósitos, decisiones), no datos: el valor del sobre E2EE es que los intermediarios no lo pueden leer. Por eso la matriz le niega O1, O2, O3 y O12 y le prohíbe ser ruta de confianza de la config (nota 17 de §4).

---

## 7. Brechas entre la matriz y el código

Estado al 27-nov-2026, `origin/main` en `e4cd09c`. Las brechas B1–B7 son las del análisis original; se marca cómo quedaron tras los PRs fusionados.

| # | Brecha original | Estado hoy | Evidencia y lo que falta |
|---|---|---|---|
| B1 | No hay sesiones ni roles; identidad fija `sejuve:op:demo` | **Cerrada** (#16, PR #58) | Contraseña Argon2 + TOTP, bloqueo de 300 s tras 5 fallos que persiste al reiniciar, OTP no reutilizable, sesión de 30 min revocable con logout (`node/auth.py:67-102`, `:108-118`). `officer_ref`, rol y propósitos salen de la sesión, no del formulario (`node/auth.py:96`, `node/app.py:249`). Límites: sesiones en memoria de un solo proceso (`node/auth.py:41`); el `officer_ref` lleva `:op:` para cualquier rol, también DPO y admin (`node/auth.py:64`); la etiqueta "Modo demo" solo marca la sesión, no hay selector de rol (`node/auth.py:97`), aunque BLUEPRINT §2.Q7 lo describe |
| B2 | `/api/audit` y el proxy pasan sin sesión ni rol | **Parcial** | Ya exige sesión y rol `dpo` o `supervisor_area` (`node/app.py:314-317`). Falta: el supervisor ve la bitácora **completa** del nodo, no la de su equipo (no existe la noción de área, §10.2); `admin_nodo` no tiene lectura operativa; R6 y R8 no tienen cuenta y leen el SQLite directo (`attacks/client.py:33-41`). El proxy del hub ya reenvía `Authorization` (`hub/app.py:91-92`) |
| B3 | `POST /api/registry/refresh` sin autorización | **Cerrada** | Exige sesión `admin_nodo` (`node/app.py:271-273`) |
| B4 | No existe el rastreador ciudadano | **Abierta** | #26 sigue abierto (Felipe). No hay superficie para R1 |
| B5 | Export de evidencia y `verify.py` con conciliación en progreso | **Parcial** | #17 y #18 cerrados: `verify.py` verifica cadenas, firmas, conciliación y checkpoints (`verify.py:243-277`); `evidence/export.py` arma `evidencia.zip` (`evidence/export.py:410-506`). Falta: solo hay CLI, sin endpoint ni control de rol (cualquiera con los archivos los corre); `pentest_report` dentro del zip está en el PR #61 (abierto); no hay `access_review.csv`; el SoA todavía marca A.5.3 como "Planificado" (`evidence/export.py:32-38`) |
| B6 | Bitácora con cadena, sin firma de entradas | **Cerrada** en firma; **parcial** en testigo | Cada entrada se firma con Ed25519 (`common/audit.py:93-100`) y tras cada deny sale un checkpoint firmado (`common/audit.py:106-108`, `:111-125`). Falta: el "testigo" es un archivo en la misma máquina, firmado con la llave del propio nodo (`common/audit.py:67-69`, `:119`), no un tercero que STI no administra; no se emite checkpoint antes de cada verify o export (C25) |
| B7 | `/internal/event` sin autenticación | **Abierta** | `hub/app.py:32-40` acepta cualquier `HubEvent`. #20 (cerrado) puso mTLS solo en los puertos de pares, no en el hub. El riesgo sigue siendo pintar la UI, no filtrar datos |

Ninguna brecha expone O1 (CURP, cuenta CEA) por el conector: los esquemas congelados y el diseño de eventos lo impiden. Las brechas que quedan son de **autorización y de alcance**, no de confidencialidad de datos.

---

## 8. Cómo se implementa cada restricción (diseño → mecanismo)

| Regla de la matriz | Mecanismo | Estado en `main` |
|---|---|---|
| "Solo puede preguntar quien tiene política firmada" | Fila de política con `requester/custodian/purpose_code/predicates/roles` en `global_config.yaml`, chequeada en ambos lados (`node/policy.py`) | ✅ código |
| "Un folio = un ciudadano" | `expedientes_activos(folio, status, purpose_code, subject_pseudonym)` (C15) | ✅ código (#15, PR #55; `node/expedientes.py`, `node/app.py:262-269`) |
| "Quien opera no audita" (A.5.3) | `roles` en la política + sesión autenticada que decide qué endpoints toca cada rol | ✅ código para operador/DPO/admin (#16, PR #58; `node/app.py:243-245`). 🟡 supervisor sin alcance de equipo |
| "Identidad atribuible del funcionario" | Sesión (TOTP + bloqueo) resuelve `officer_ref`; el limitador cuenta por funcionario | ✅ código (#16; `node/app.py:247-260`) |
| "El custodio no confía en lo que el sobre dice de sí mismo" | Firma JWS verificada con la llave del firmante **de la config firmada**, nunca del token | ✅ código (`node/app.py:124-125`) |
| "Cambios de política o llaves requieren consenso" | Quórum 2 de 3 sobre el documento completo, anclas locales, sin API de escritura en el registro | ✅ código (#13; `registry/trust.py:96-141`). 🟡 en la demo el custodio no firma (§10.3) |
| "Nadie reescribe la historia sin que se note" | Cadena hash + firma por entrada + conciliación por `tx_id` + checkpoints firmados a un testigo externo | 🟡 cadena, firma, conciliación y checkpoints ✅ (#17); testigo externo de verdad 🔜 |
| "El hub no ve datos" | `HubEvent` congelado (metadatos) y sobre E2EE de extremo a extremo | ✅ diseño y esquema |
| "El ciudadano ve quién lo consultó" | Proyección del rastreador sobre `subject_pseudonym` + fecha + fundamento | 🔜 #26 |
| "Los ataques dejan evidencia, no datos" | `attacks/` + `pentest_report` dentro de `evidencia.zip` (C28) | ✅ ataques y reporte (#22, PR #60). 🔜 reporte dentro del zip (PR #61) |

---

## 9. Resumen en una línea por rol

- **Ciudadano:** ve *quién, cuándo y con qué fundamento* consultó sus datos; nunca los ajenos.
- **Operador de trámite:** lanza verificaciones de su programa con folio y lee veredictos sí/no; nunca bitácoras ni datos de otros.
- **Supervisor:** agrega la actividad de su equipo; nunca consulta fuera de su propósito.
- **DPO:** bitácora completa de su nodo, evidencia, verificación y firma de políticas; nunca ejecuta trámites.
- **Admin de nodo / técnico:** infraestructura, llaves y refresh de la config; nunca resultados ni datos crudos, y no cambia políticas solo.
- **Cibersec:** ataques, incidentes y reportes; su éxito es **no** obtener nada.
- **Firmante (2 de 3):** autoriza el catálogo de preguntas con fundamento legal; su llave no toca infraestructura ni consultas.
- **Auditor / testigo:** integridad (hashes, firmas, conciliación) sin contenido; la PII solo vía investigación formal.
- **Hub:** metadatos para pintar el mapa; por construcción no puede ver datos.

---

## 10. Decisiones tomadas

*27-nov-2026 · Felipe, UI.*

1. **Nombres y alcance de roles: rige esta matriz.** Donde el backend difiera (§2.1, §5.1), se anota como desfase del backend y se resuelve en el código, no en la matriz.

2. **El supervisor (R3) ve solo su equipo o área.** El backend hoy no tiene noción de equipo: `supervisor_area` recibe la bitácora completa del nodo (`node/app.py:314-317`).
   - **Cambio mínimo propuesto** (dueña: Alondra, `node/auth.py`; no toca `common/schemas.py`):
     1. Columna `area TEXT` en la tabla `users` (`node/auth.py:45-47`) y parámetro `--area` al provisionar (`node/auth.py:126-133`).
     2. Incluir `area` en el actor de la sesión (`node/auth.py:96`).
     3. En `GET /api/audit` (`node/app.py:314-317`): si el rol es `supervisor_area`, devolver solo las entradas cuyo `officer_ref` pertenece a una cuenta de su misma `area`. El `dpo` sigue viendo todo su nodo.
   - **Mientras no exista**, la UI rotula honestamente lo que muestra; por ejemplo: "Bitácora completa del nodo SEJUVE. El filtro por equipo todavía no existe." No se rotula como "Actividad de tu equipo".

3. **Frase del pitch "el custodio co-firma".** Verificado en el código:
   - El quórum es 2 de 3 por cada par solicitante–custodio: `{sti, dpo_sejuve, dpo_registro_civil}` y `{sti, dpo_sejuve, dpo_cea}` (`config/trust_roots.json:8-19`, verificación en `registry/trust.py:113-117` y `:137-139`).
   - La config de la demo la firman **solo `sti` y `dpo_sejuve`**: así está el documento versionado (`config/global_config.yaml:83-89`) y así la regenera `data/keys.py:41` con `demo_bundle`, que firma solo esas dos (`registry/sign_config.py:39`). **Ningún DPO custodio firma en la demo.** Con esas dos firmas ya se cumple el 2 de 3 de cada grupo, así que el custodio no es necesario.
   - Finanzas no tiene firmante ni quórum (`config/trust_roots.json`), por lo que cualquier política con custodio Finanzas se rechazaría con `CONFIG_QUORUM` (`registry/trust.py:137-139`). Eso es coherente con el ataque de demo (no hay política para Finanzas).
   - **Regla:** la UI y el pitch dicen solo lo que la demo hace: *"quórum 2 de 3; en la demo firman la STI y el DPO de SEJUVE"*. No decir "el custodio co-firma" hasta que la config de demo se firme con un custodio. Coincide con la discrepancia D1 de [`politica-legal-seudonimos.md`](politica-legal-seudonimos.md). Hoy `doc/pitch-analytics.md:65` dice "co-firma la política (2-de-3)": hay que ajustarlo.
   - **Qué habría que cambiar para que la frase sea cierta:**
     1. Que `demo_bundle` firme también con los DPO custodios, p. ej. `sti`, `dpo_sejuve`, `dpo_registro_civil` y `dpo_cea` (`registry/sign_config.py:39`), y regenerar `config/global_config.yaml` y `config/bad_policy_1sig.yaml` (dueña del registro: Alondra; avisar a Santiago por la compuerta de llaves).
     2. Para que sea regla y no coincidencia: en `registry/trust.py:137-139`, exigir que `dpo_<custodian>` esté entre las firmas verificadas de cada política. Sin esto, STI + DPO solicitante siguen pudiendo autorizar sin el custodio.
     3. Hecho 1 (y de preferencia 2), la frase correcta sería: "cada política la firman la STI, SEJUVE y el DPO de la dependencia que tiene el dato".

---

## 11. Preguntas abiertas

No se resuelven aquí. Cada una tiene un dueño sugerido.

| # | Pregunta | Qué dice la matriz | Qué hace el backend | Dueño sugerido |
|---|---|---|---|---|
| 1 | ¿Quién lanza el ataque de demo (`/api/demo/unauthorized` y `attacks.run`)? | Solo R6 (A2, A14) | Exige `operador_tramite` con el propósito (`node/app.py:300-305`); no hay rol R6 ni R8. El runner usa una cuenta `pentest` de operador (`attacks/run.py:86`) | Pasaye (ataques) con Alondra (roles) |
| 2 | ¿Cómo entra el DPO de Registro Civil (o de CEA)? | R4 lee la bitácora de **su** nodo | Cada nodo tiene su propia base de cuentas (`node/auth.py:40`), pero el hub solo hace proxy a la API de SEJUVE (`hub/app.py:83`). El DPO de RC solo podría entrar directo a `127.0.0.1:8002`, sin UI | Alondra (hub/auth) con Felipe (UI) |
| 3 | ¿El DPO firmante es una cuenta o dos? | R4 y R7 "son los mismos humanos en actos distintos" | Son dos artefactos sin vínculo: la cuenta de sesión `dpo` (`node/auth.py:25`) y la llave `dpo_sejuve` de `trust_roots.json`. En la demo las llaves privadas de firma se descartan al generarlas (`data/keys.py:10`) | Alondra (registro) |
| 4 | ¿R2 (operador) y R5 (admin) ven el feed del hub? | Sí (O6 y A6 con ✓) | Hoy lo ve cualquiera sin sesión (`hub/app.py:43-65`). Hay que decidir si el feed pide sesión y para qué roles | Felipe (UI) con Diego Pasaye (matriz) |

---

## Cambios respecto al original

- Encabezado de autoría (Diego Pasaye) y estado del código revisado.
- Nueva §2.1 (equivalencias de nombres de rol), §5.1 (estado por acción con `archivo:línea`), §10 (decisiones) y §11 (preguntas abiertas).
- §7 y §8 al día con #15, #16, #17, #18, #20 y #22 cerrados, y #26 y el PR #61 abiertos.
- Referencias de línea corregidas (`registry/trust.py`, `node/app.py`). La referencia "#28" de §8 era el criterio C28, no el issue (el #28 es un PR del hub).
- Erratas y anglicismos: "cachear", "decoration", "ese question", "attacker-controlled", "O6/O9 del rastreador" (O9 es pentest; se cambió a O4/O6).
- Sin cambios de fondo en la matriz ni en las notas.
