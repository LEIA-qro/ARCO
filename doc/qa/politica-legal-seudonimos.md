# Q&A de política, legal y seudónimos (guía de Felipe)

Para leer en 10 minutos antes del pitch. Felipe contesta este tema (BLUEPRINT §5 "Q&A owners").

- **Estado revisado:** `main` en el commit `b614d1d`, 27-nov-2026 17:20. El código cambia rápido: si ya entraron #15, #16, #17 o #26, revisa la sección de discrepancias.
- **Regla de esta guía:** todo sale del repo y trae su referencia. Lo que no está en el repo va al final, en "Sin respuesta en el repo". Ahí no se improvisa.
- **Patrón de respuesta** (BLUEPRINT §1, intro): *"Correcto, en la demo… en producción…"*, en 20 segundos.
- **Cómo nombrar la ley:** "la ley estatal de protección de datos" (LPDPPSO Qro). Ver discrepancia D10.

---

## A. Quién autoriza qué

### 1. ¿Quién decide qué le puede preguntar SEJUVE a otra dependencia?
**Di:** "Nadie pregunta nada por default. Cada pregunta permitida es un renglón de una política firmada: quién pregunta, a quién, para qué programa y qué predicado exacto. Y la dependencia que tiene el dato vuelve a revisar esa política antes de contestar; ella tiene la última palabra."
**Repo:** negar por default y "custodian is authoritative" (BLUEPRINT §2.Q3). La revisión real está en `node/policy.py:14-24` y las dos políticas en `config/global_config.yaml:31-82`.
**Límite honesto:** hoy solo existen dos políticas, las dos de SEJUVE para `SEJUVE-JUVENTUDES-2026`.

### 2. ¿Qué preguntas existen? ¿Puedo pedir cualquier dato?
**Di:** "No. Es un catálogo cerrado de tres preguntas: edad entre 18 y 29 al Registro Civil, cuenta activa en un municipio a la CEA, y adeudo predial a Finanzas, que no tiene política y siempre se niega. Una pregunta nueva es un renglón nuevo firmado, nunca una consulta libre."
**Repo:** catálogo de predicados (BLUEPRINT §2.Q3, C33); `node/predicates.py:31-35`. Los parámetros van fijos en la política: si SEJUVE manda otro rango de edad, el custodio contesta `PREDICATE_NOT_ALLOWED` (`node/policy.py:18-20`).
**Límite honesto:** el mentor pidió justo esto, "aterricen qué dato van a pedir y a quién" (`doc/mentoria_2026-11-27_150057.md` [13:57]).

### 3. ¿Cómo se cambia una política y quién la firma?
**Di:** "Las políticas y las llaves públicas de los nodos viven en un solo documento firmado. Para cambiarlo se sube la versión y se necesitan dos firmas de tres: la STI, el oficial de datos de quien pregunta y el de quien tiene el dato. Cada nodo revisa las firmas contra llaves que tiene guardadas localmente; con una sola firma lo rechaza y sigue con la versión anterior."
**Repo:** BLUEPRINT §1 fila 5 y C12. Verificación de quórum en `registry/trust.py:96-141`; rechazo de retroceso de versión y de dos contenidos con la misma versión en `registry/trust.py:165-173`; las anclas son locales y nunca se descargan (`doc/registry.md:8`); el registro no tiene API de escritura (`doc/registry.md:11`). Cómo actualizar: `doc/registry.md:70-72`. Demo de una firma: `config/bad_policy_1sig.yaml` y `doc/registry.md:21-40`.
**Si preguntan qué pasa si hackean el directorio:** solo publica llaves y políticas; si lo alteran, las firmas no cuadran y cada nodo sigue con la última versión válida que guardó hasta que vence, y vencida deja de contestar (BLUEPRINT §1 fila 5; `doc/registry.md:13-18`; `node/app.py:73-88`). Límite: "La caché local no resiste a un administrador que borre todo el estado local" (`doc/team/alondra/2026-11-27-1648-registro-firmado.md:46`), y los administradores de la STI con root en un nodo son parte de confianza, igual que hoy (BLUEPRINT §1 fila 17).
**Límite honesto:** en la demo no hay pantalla para firmar; el documento ya viene firmado (BLUEPRINT §2.Q3 y §3 "Won't"). Las llaves de los tres "firmantes" las genera el mismo script en cada laptop y se descartan (`data/keys.py:10-11`, `registry/sign_config.py:28-39`). Ver D1: dos de tres no obliga a que firme el custodio.

### 4. ¿Qué evita que un funcionario busque a su ex?
**Di:** "No lo impedimos con una sola cosa, son capas: solo puede hacer las preguntas de la política, tiene un límite de 30 consultas por hora, los rechazos generan alerta y su identificador queda en la bitácora de las dos dependencias. La idea es disuadir porque todo queda atribuido."
**Repo:** capas (BLUEPRINT §1 fila 4). Hoy en código: política (`node/policy.py`), límite por funcionario (`doc/rate-limit.md:3-11`), alertas (`node/alerts.py:4`), `officer_ref` en ambos lados (`node/client.py:28-29`, `node/app.py:129-131`).
**Límite honesto:** tres capas del BLUEPRINT todavía no están en `main`: el folio amarrado a un ciudadano (#15), el login con roles y MFA (#16) y el rastreador ciudadano (#26). Ver D3, D4 y D8. No digas "un folio es un ciudadano" como algo que ya corre.

### 5. ¿Por qué la CEA le compartiría datos a SEJUVE? Si hay fuga, la culpan a ella. (lo planteó el mentor)
**Di:** "Porque la CEA no comparte el dato: contesta sí o no y se queda con la custodia. Además cada respuesta va firmada, así que si SEJUVE tiene una fuga, la CEA puede probar que solo entregó un booleano, a quién y con qué fundamento. Compartir deja de ser un riesgo y se vuelve un acto documentado."
**Repo:** BLUEPRINT §1 fila 18 y C27. Lo que dijo el mentor: `doc/mentoria_2026-11-27_150057.md` [03:54] y [04:42]. Firmas reales: `doc/team/santiago/2026-11-27-1712-firmas-eddsa.md:9`.
**Límite honesto:** el BLUEPRINT dice que la CEA "co-firma la política, así que nada se pregunta sin su consentimiento". En el código eso no está garantizado (D1). Di "la CEA participa en la firma de la política y su nodo revisa cada consulta", no "sin su firma no se puede".

### 6. ¿Y si una dependencia de plano no quiere entrar, o su nodo está caído?
**Di:** "Entonces no hay política para ella y el sistema niega por default. El trámite sigue como hoy, con revisión de documentos. Nunca queda peor que el proceso actual."
**Repo:** negar por default (BLUEPRINT §2.Q3); regreso al proceso manual si el custodio no responde (BLUEPRINT §1 fila 16); cobertura parcial con regreso al proceso actual (BLUEPRINT §1 fila 11).
**Límite honesto:** el repo no dice cómo obligar a una dependencia a participar (hueco H7).

---

## B. Fundamento legal y derechos ARCO

### 7. ¿Cuál es el fundamento legal? ¿Necesitan el consentimiento del ciudadano?
**Di:** "Nos apoyamos en el artículo 64 fracción II de la ley estatal: entre sujetos obligados no hace falta consentimiento cuando el dato se usa para facultades propias, compatibles o análogas a la finalidad original. Cada política guarda el fundamento en el que se apoya, y sin fundamento no hay consulta."
**Repo:** BLUEPRINT §1 fila 9 (Art. 64 fr. II; misma excepción en Art. 16 fr. II; Art. 60 convenio; Art. 63 aviso de privacidad; Art. 61 el receptor solo usa el dato para la finalidad transferida). Verificación contra el texto de la ley: `red-team-perea-verdict.md:36-37`. Campo `legal_basis` obligatorio: `registry/trust.py:79` y `134`.
**Límite honesto:** las dos direcciones son transferencias (SEJUVE manda la CURP, el custodio regresa el veredicto), así que sí hay transferencia de datos personales (BLUEPRINT §1 fila 9). En la política el convenio y las reglas de operación están en blanco: `Reglas de Operación Programa __; Convenio SEJUVE-RC __ (art. 60)` (`config/global_config.yaml:35-36`). Ver H2.

### 8. ¿Qué tendrían que hacer antes de ponerlo en producción?
**Di:** "Como el sistema hace transferencias, la ley lo considera tratamiento intensivo y pide una evaluación de impacto que se presenta 30 días antes de arrancar. Por eso el piloto de 90 días ya incluye esos 30. Y el artículo 60 pide formalizar la transferencia con un convenio."
**Repo:** Arts. 68–70, Art. 69 fr. III y los 30 días del Art. 70 (BLUEPRINT §1 fila 9 y §4 fila "EIPD"; `red-team-perea-verdict.md:39`). Convenio: Art. 60 (BLUEPRINT §1 fila 9).
**Límite honesto:** no nombres al órgano garante que lo recibe. La ley dice "la Comisión" (Infoqro), pero su situación después de 2025 no está confirmada (BLUEPRINT §1 fila 9; `red-team-perea-verdict.md:41`). La ley estatal puede no estar armonizada con la nueva Ley General (DOF 20/03/2025) y solo la gaceta impresa es oficial (BLUEPRINT §4, nota de fuente).

### 9. Se llaman ARCO. ¿Garantizan los derechos ARCO?
**Di:** "No los garantizamos, los facilitamos. Hoy nadie puede ejercer sus derechos sobre copias que no sabe que existen; con ARCO el dato vive en una sola fuente. Apoyamos directo Acceso y Rectificación; Cancelación y Oposición siguen por el proceso de cada dependencia."
**Repo:** "Never say 'ARCO garantiza los derechos ARCO'" (BLUEPRINT §5, "If a judge asks about the name"). Derechos ARCO en Arts. 37–51; Acceso con el rastreador ciudadano, Rectificación en el custodio (BLUEPRINT §4). Rectificar en la fuente lo corrige en todos lados (BLUEPRINT §1 fila 12).
**Límite honesto:** el rastreador ciudadano "¿Quién consultó mis datos?" es *Should* (#26) y no está construido (`WORKPLAN.md:104`). Dilo en futuro: "el diseño incluye…".

### 10. ¿Qué pasa si el sistema contesta "no"? ¿Rechazan al joven en automático?
**Di:** "Un 'no' nunca rechaza a nadie, solo manda el caso a revisión manual. Y si el dato está mal, se corrige en la dependencia que lo tiene, una sola vez."
**Repo:** BLUEPRINT §1 fila 12 y fila 10. Además el custodio contesta el mismo `false` si la persona no existe o si no cumple, para que nadie pueda averiguar quién está registrado (`node/predicates.py:3` y `17-19`; `tests/test_flow.py:28`).
**Límite honesto:** cobertura del piloto: Registro Civil solo tiene a quien se registró en Querétaro, y la CEA no da servicio en San Juan del Río (JAPAM); esos casos van a revisión documental (BLUEPRINT §1 fila 11, C24).

### 11. ¿Cómo aterrizan la ley en el código, más allá de citarla?
**Di:** "Tres principios quedan aplicados en código. Licitud: sin política con fundamento no sale la consulta. Finalidad: el propósito va firmado y el custodio lo revisa. Proporcionalidad: solo viajan booleanos y cada custodio recibe solo el campo que necesita su pregunta."
**Repo:** tabla "principles → code" (BLUEPRINT §4): licitud Art. 11, finalidad Art. 12, proporcionalidad Art. 19. En código: `node/policy.py:15-17` (finalidad), `node/policy.py:21-23` (campos de más → `SUBJECT_FIELDS_NOT_ALLOWED`, "minimization, art. 19").
**Límite honesto:** es evidencia de operación, no una validación jurídica: "no se afirma certificación ni validación jurídica" (`doc/team/alondra/2026-11-27-1648-registro-firmado.md:36`).

---

## C. Seudónimos

### 12. ¿Por qué seudónimos y no la CURP en la bitácora? ¿Por qué no un hash?
**Di:** "Porque una bitácora con CURPs sería otra copia que cuidar. Y un hash normal no sirve: la CURP sale del nombre y la fecha de nacimiento, así que se adivina probando. Usamos un HMAC con una llave secreta distinta en cada dependencia."
**Repo:** BLUEPRINT §1 fila 3; baja entropía de la CURP en `red-team-perea-verdict.md:13`; código en `common/pseudonym.py:9-17`. Un test revisa que la CURP no aparezca en ninguna bitácora (`tests/test_flow.py:57-60`).
**Límite honesto:** el conector no agrega copias de la CURP, pero SEJUVE la sigue teniendo en el expediente del solicitante. No digas "el solicitante nunca guarda la CURP" (BLUEPRINT C23).

### 13. ¿Cómo se derivan? ¿Dos dependencias pueden cruzar sus bitácoras?
**Di:** "Cada nodo tiene su propia llave y calcula HMAC-SHA256 del identificador. El mismo ciudadano tiene un seudónimo en SEJUVE y otro distinto en Registro Civil, así que cruzar bitácoras no se puede sin tener las llaves."
**Repo:** "different key per node, so cross-agency joins are impossible without the keys" (BLUEPRINT §1 fila 3); `common/pseudonym.py:9-13` (llave por nodo en `data/<nodo>/hmac.key`) y `16-17`.
**Límite honesto:** ver D5: el código recorta el HMAC a 32 caracteres y, en la consulta a la CEA, el seudónimo sale del número de cuenta y no de la CURP. No son lo mismo que el `subject_commit` (pregunta 15).

### 14. ¿Qué NO protegen los seudónimos?
**Di:** "No hacen la consulta ciega: la dependencia que tiene el dato sí sabe de quién le preguntaron y que esa persona aplicó a un programa. Lo que logramos es que quien pregunta nunca vea el dato y que esa consulta quede registrada."
**Repo:** "It's not blind" (BLUEPRINT §1 fila 2): es ciega para el solicitante; el nombre correcto es "Verificación de Mínima Divulgación". La CURP sí viaja, cifrada, solo al custodio que ya la tiene (BLUEPRINT §1 fila 3).
**Límite honesto (dilo antes de que pregunten):** (a) ese metadato, "la persona X aplicó a un programa de SEJUVE", es dato personal (BLUEPRINT §1 fila 2); (b) quien tenga la llave del nodo puede recalcular seudónimos, porque la protección depende de la llave (se sigue de BLUEPRINT §1 fila 3); (c) en la demo esa llave está en disco sin cifrar, en producción iría en un HSM (`doc/team/santiago/2026-11-27-1705-sobre-hibrido.md:19`; BLUEPRINT §1 fila 7).

### 15. Si la respuesta no trae CURP, ¿cómo prueban después de quién era ese "sí"?
**Di:** "Cada consulta lleva un compromiso: un HMAC de la identidad con una sal aleatoria nueva. El custodio lo recalcula y lo regresa dentro de su respuesta firmada. Después, SEJUVE enseña la identidad, la sal y la respuesta, y cualquiera puede comprobarlo sin preguntarle otra vez al custodio."
**Repo:** `subject_commit` (BLUEPRINT C20 y §2.Q6); `common/jws.py:54-60` (sal de 32 bytes y HMAC), `common/jws.py:72-74` (el custodio lo recalcula y niega con `SUBJECT_COMMIT_MISMATCH`), `node/client.py:53-54` (el solicitante revisa que regrese el mismo).
**Límite honesto:** el BLUEPRINT dice que la sal se archiva en el expediente junto a la respuesta firmada. Hoy no se archiva: se regresa en la respuesta HTTP a la pantalla (`node/client.py:59-61`). Ver D6.

---

## D. Qué ve cada quien y qué queda escrito

### 16. ¿Qué ve cada dependencia?
**Di:** "SEJUVE solo ve un sí o un no firmado. El Registro Civil recibe la CURP, que ya tenía, y la CEA solo el número de cuenta; ninguna recibe campos de más. El directorio no ve datos personales y el tablero de la demo solo ve metadatos."
**Repo:** el receptor obtiene `edad_en_rango_18_29: true` (BLUEPRINT §2.Q2); cada custodio recibe solo los campos de su predicado (BLUEPRINT §2.Q6; `subject_fields` en `config/global_config.yaml:42-43` y `76-77`); el directorio "nunca ve un solo dato personal" (BLUEPRINT §5, pitch); tablero solo con metadatos (BLUEPRINT §1 fila 13; `common/schemas.py:103-113`).
**Límite honesto:** el custodio también recibe la finalidad, el folio y el identificador del funcionario (`common/schemas.py:46-60`). En producción cada dependencia vería solo su nodo y la STI agregados; el tablero que lo ve todo es "Vista de demostración: solo metadatos" (BLUEPRINT §1 fila 13).

### 17. ¿Qué queda en la bitácora? ¿Se puede borrar?
**Di:** "Queda quién preguntó, a quién, para qué, con qué política, qué funcionario, el seudónimo y si se permitió o se negó. Nunca la CURP ni el resultado, porque 'tiene entre 18 y 29' también es dato personal. Cada entrada va encadenada con la anterior, y como la consulta queda en las dos dependencias, borrar en una se nota en la otra."
**Repo:** campos y "Never log the result value" (BLUEPRINT §2.Q5); `node/client.py:28-32` y `55-56` (lado solicitante), `node/app.py:129-135` y `175` (lado custodio); cadena de hashes en `common/audit.py:30-39`; el rechazo a Finanzas queda en ambos lados (`tests/test_flow.py:36`).
**Límite honesto:** di "cualquier alteración se detecta", nunca "inalterable" (BLUEPRINT §5). Y cuidado: en `main` la cadena existe, pero la firma por entrada, el verificador, la conciliación entre dependencias y el testigo externo todavía no (D7). Aun con todo eso, un mismo administrador podría reescribir lo que se escribió después del último checkpoint atestiguado (BLUEPRINT §2.Q5, C25). La conservación "sigue el plazo legal y luego se purga" (BLUEPRINT §2.Q5), pero el repo no dice cuál es ese plazo (H4).

### 18. ¿Por qué solo dependencias estatales? ¿Por qué no INE, CFE o blockchain?
**Di:** "Nos quedamos en lo que el estado sí controla: SEJUVE, Registro Civil, CEA y Finanzas. Lo federal queda fuera del piloto; quien no esté cubierto sigue con el proceso actual. Y no usamos blockchain porque ahí no se puede borrar nada, y la bitácora se tiene que poder purgar cuando vence su plazo; una bitácora encadenada con un testigo externo da la detección sin tokens ni consenso."
**Repo:** regla del repo: "Solo dependencias estatales… Ni INE, ni CFE, ni blockchain" (`AGENTS.md` §2). RENAPO es federal y queda excluido (BLUEPRINT §1 fila 11). Blockchain: "With blockchain you couldn't delete anything" (BLUEPRINT §2.Q5) y "close to Certificate Transparency, without consensus or tokens" (BLUEPRINT §1 fila 6).
**Límite honesto:** en la mentoría el equipo dijo "CFE" como ejemplo (`doc/mentoria_2026-11-27_150057.md` [12:23]); no lo repitas (BLUEPRINT C34). El repo da la regla, pero no una justificación legal de por qué solo estatales (H11).

---

## Frases a evitar

De la tabla "Words to avoid on stage" (BLUEPRINT §5, C34):

| No digas | Di |
|---|---|
| "CFE", "INE", cualquier dependencia federal | Solo estatales: SEJUVE, Registro Civil, CEA, Finanzas |
| "un nodo central que distribuye las solicitudes" | "Las consultas van directo de dependencia a dependencia; el directorio solo publica llaves y políticas" |
| "cambiar la base de datos" | "Se monta encima de las bases que ya existen, con una vista de solo lectura" |
| "cumple ISO 27001" | "genera evidencia de operación para controles del Anexo A" |
| "inalterable" | "cualquier alteración se detecta" |

Otras que salen del BLUEPRINT, en tu tema:

| No digas | Di | Referencia |
|---|---|---|
| "ARCO garantiza los derechos ARCO" | "Apoya Acceso y Rectificación; Cancelación y Oposición siguen en cada dependencia" | BLUEPRINT §5 |
| "consulta ciega" | "Verificación de Mínima Divulgación: ciega para quien pregunta" | BLUEPRINT §1 fila 2 |
| "SEJUVE nunca guarda la CURP" | "El conector no agrega ninguna copia nueva y nunca la escribe en sus bitácoras" | BLUEPRINT C23 |
| El nombre de un órgano garante sucesor de Infoqro | "la Comisión que señala la ley estatal" | BLUEPRINT §1 fila 9 |
| "secreto fiscal" (para el bloqueo a Finanzas) | "SEJUVE no tiene finalidad ni necesidad para esa pregunta" (Arts. 12 y 19) | `red-team-perea-verdict.md:42` |
| "Llave Qro" | "autenticación fuerte (OTP al contacto registrado en la dependencia, e.firma o presencial)" | `red-team-perea-verdict.md:43` |
| "un 'no' rechaza" | "un 'no' manda a revisión manual" | BLUEPRINT §1 fila 12 |

---

## Discrepancias que Felipe debe saber

No están resueltas; son el BLUEPRINT (u otro documento) contra lo que hace `main` en `b614d1d`.

- **D1. La firma del custodio no es obligatoria.** BLUEPRINT §1 fila 18 dice que la CEA "co-signs the policy that allows the question, so nothing is asked without its consent". El código pide 2 de 3 por grupo (`registry/trust.py:113-115`), así que STI + DPO de SEJUVE bastan sin el custodio. De hecho el documento versionado solo trae esas dos firmas (`config/global_config.yaml:83-89`), `doc/registry.md:9-10` lo dice tal cual y el generador de la demo firma siempre con esas dos (`registry/sign_config.py:39`). Lo que sí está probado es que STI + un custodio no pueden autorizar al otro custodio (`tests/test_registry.py:57-62`).
- **D2. La política del BLUEPRINT no tiene la forma de la real.** El ejemplo de BLUEPRINT §2.Q3 trae `folio_binding: one_subject`, `valid: {from, to}` y `signatures` por renglón. La política real no tiene esos campos y sí tiene `subject_fields` (`config/global_config.yaml:31-48`); el validador rechaza campos extra (`registry/trust.py:73-84`). La vigencia y las firmas son de todo el documento, no de cada política: `expires_at` (`config/global_config.yaml:3-4`, 7 días según `data/keys.py:27`).
- **D3. "Un folio = un ciudadano" no está implementado.** BLUEPRINT C15, §1 fila 4 (b) y fila 19 lo dan como control. En `main`, `requires_folio` se valida como campo de la política (`registry/trust.py:83`) pero `node/policy.py` no lo usa; el folio solo se revisa por formato (`common/schemas.py:11` y `55`); `FOLIO_MISSING` y `FOLIO_SUBJECT_MISMATCH` solo existen en la lista de códigos (`common/schemas.py:20-21`). Es #15, *Should* (`WORKPLAN.md:86`; `doc/rate-limit.md:32-33`).
- **D4. No hay login, roles ni MFA todavía.** BLUEPRINT §2.Q7 describe cuatro roles y §1 fila 19 dice "MFA + 5 intentos fallidos → bloqueo de 5 minutos". En `main` el funcionario es una identidad fija `<nodo>:op:demo` (`node/app.py:194-198`; `doc/rate-limit.md:15-17`) y el campo `roles` de la política no se evalúa en `node/policy.py`. Es #16. Lo que queda "registrado en ambos lados" hoy es esa identidad de demo.
- **D5. El seudónimo no es exactamente el del BLUEPRINT.** BLUEPRINT §1 fila 3: `HMAC-SHA256(k_node_local, CURP)`. Código: `"ps:"` + los primeros 32 caracteres hex del HMAC (`common/pseudonym.py:16-17`), calculado sobre el primer campo del sujeto (`node/client.py:27`, `node/app.py:158`). En la consulta a la CEA ese campo es el número de cuenta. Consecuencia: en la bitácora de SEJUVE la misma persona aparece con dos seudónimos distintos (uno por la consulta a Registro Civil y otro por la de CEA). Además, en el custodio las entradas de rechazo no llevan seudónimo, porque se asigna después de autorizar (`node/app.py:133-135` contra `158`): la bitácora de Finanzas no dice sobre quién fue la consulta bloqueada; la de SEJUVE sí (`node/client.py:28-30` y `45`).
- **D6. La sal del `subject_commit` no se archiva y sí pasa por el hub.** BLUEPRINT §2.Q6: el solicitante guarda `subject_salt` en el expediente y "the salt is never logged and never sent to the hub". Código: `/api/verify` regresa `assertion` y `subject_salt` en la respuesta (`node/client.py:59-61`, con un TODO), y esa respuesta llega al navegador a través del proxy del hub (`hub/app.py:55-62`). No va en los eventos del hub ni en la bitácora, pero tampoco se guarda en ningún expediente.
- **D7. La bitácora todavía no es la del BLUEPRINT.** BLUEPRINT §2.Q5 y §3 "Must": firma Ed25519 por entrada, `verify.py` con conciliación por `tx_id`, checkpoints y testigo externo; §4: `incidentes.json` y `evidencia.zip`. En `main`: cadena de hashes sin firma (`common/audit.py:3-4` y `36`, `sig` queda en NULL), y no existen `verify.py`, `evidence/` ni `attacks/`. Los incidentes son entradas de la misma bitácora con `decision: incident` (`node/app.py:58-59`, `84-85`, `110-111`). La frase del pitch "la bitácora de la otra dependencia no coincide, y lo detectamos" depende de #17.
- **D8. El rastreador ciudadano no existe aún.** El BLUEPRINT lo usa como respuesta en §1 fila 4 (f), en lealtad (Art. 13, "visible to the citizen", §4), en Acceso (Arts. 37–51, §4) y en el cierre del pitch (§5). Es #26, *Should*, sin código (`WORKPLAN.md:104`).
- **D9. La tabla "Qué es real y qué es stub" del WORKPLAN está atrasada.** Dice cifrado y firmas en stub y "HTTP sin mTLS" (`WORKPLAN.md:59-60` y `68`). En `main` ya son reales: `common/crypto.py:20`, `common/jws.py:30-51`, `node/main.py:32-35`. `doc/registry.md:62-63` y `76` también hablan de stubs que ya no lo son.
- **D10. El BLUEPRINT usa dos siglas para la ley estatal.** "LPDPPSO Qro" en casi todo el documento (por ejemplo §1 fila 9) y "LGPDPPSO Qro" en los títulos de §4. LGPDPPSO es la Ley General (DOF 20/03/2025; `red-team-perea-verdict.md:40`). En voz alta: "la ley estatal de protección de datos".
- **D11. "Intermediario" contra "sin nodo central".** En la mentoría el equipo propuso "un intermediario" de gobierno y el mentor lo aprobó (`doc/mentoria_2026-11-27_150057.md:20`, [04:49]–[05:01] y [05:49]); también se dijo "el nodo que se encarga de distribuir la información" ([13:17]). El diseño dice lo contrario: no hay nodo central en el camino del dato (BLUEPRINT C34). Si un juez estuvo en la mentoría puede recordar la otra versión.
- **D12. El `global_config.yaml` versionado no es el que corre la demo.** `config/global_config.yaml` trae `kem_ek: null` en los cuatro nodos (líneas 11, 17, 23 y 29). Cada laptop genera su propia autoridad en `data/authority/` con llaves nuevas, y si esa carpeta existe se usa en lugar de `config/` (`doc/registry.md:42-49`; `doc/team/santiago/2026-11-27-1705-sobre-hibrido.md:16`). Si alguien abre `config/` en vivo, no verá las llaves post-cuánticas.
- **D13. El veredicto del red-team todavía nombra el predicado viejo de CEA.** `red-team-perea-verdict.md:27` dice `cuenta_activa_y_domicilio_coincide(cuenta_cea, declared_address)`; el vigente es `cuenta_activa_en_municipio(cuenta_cea)` (BLUEPRINT C22; `node/predicates.py:25-28`). El mismo archivo lo marca como superado en su §5.

---

## Sin respuesta en el repo

Si preguntan esto, no hay de dónde contestar. Lo honesto es "eso lo tenemos que confirmar con la STI / con jurídico".

- **H1. Fundamento federal o constitucional.** El mentor habló de la ley "a nivel estatal, federal, la Constitución" (`doc/mentoria_2026-11-27_150057.md` [03:54]). El repo solo trae artículos de la ley estatal; de la Ley General solo la fecha del DOF, sin artículos.
- **H2. Qué convenio y qué reglas de operación.** Están en blanco en la política (`config/global_config.yaml:35-36` y `53-54`). El repo no identifica un programa real de SEJUVE ni un convenio existente.
- **H3. Quién es hoy el órgano garante y si la ley estatal ya se armonizó con la Ley General de 2025.** Marcado como no confirmado (BLUEPRINT §1 fila 9 y nota de §4; `red-team-perea-verdict.md:41`).
- **H4. Cuánto tiempo se conservan las bitácoras y cómo se purgan.** Solo dice "legal period" (BLUEPRINT §2.Q5) y "documented purge procedure" (BLUEPRINT §4, Arts. 17–18); no hay plazo ni procedimiento escrito.
- **H5. Si un seudónimo sigue siendo dato personal para la ley.** El BLUEPRINT dice que los logs guardan "pseudonyms, not PII" (§2.Q5) y también que el metadato de quién aplicó "is personal data" (§1 fila 2). No cita artículo sobre datos seudonimizados.
- **H6. Cómo se identifica el ciudadano en el rastreador.** Solo hay una frase sugerida y la advertencia de no decir "Llave Qro" (`red-team-perea-verdict.md:43`).
- **H7. Qué pasa si una dependencia se niega a firmar o a participar.** No hay mecanismo ni artículo que la obligue; solo el regreso al proceso manual.
- **H8. Quién custodia la llave de los seudónimos, cómo se rota y qué pasa con los seudónimos viejos.** El BLUEPRINT habla de rotación de llaves en general (§1 fila 7); de la llave HMAC no dice nada.
- **H9. Secreto fiscal de Finanzas.** No se pudo verificar; no citarlo (`red-team-perea-verdict.md:42`).
- **H10. Sanciones o multas de la ley y quién responde ante una fuga.** El pitch dice "la responsable es la dependencia" (BLUEPRINT §5) sin artículo; lo más cercano es el principio de responsabilidad, Arts. 23–24 (BLUEPRINT §4).
- **H11. Por qué solo dependencias estatales, con fundamento.** El repo tiene la regla (`AGENTS.md` §2) y que RENAPO es federal y queda excluido (BLUEPRINT §1 fila 11), pero no una razón legal.
- **H12. Quién es el testigo externo y qué figura legal tiene el "DPO" que firma.** El BLUEPRINT propone el Órgano Interno de Control o la Contraloría y pide confirmarlo con los mentores de la STI (§2.Q5 punto 4); no cita artículo sobre el oficial de protección de datos.
- **H13. Si el ciudadano puede pedir que se borre su rastro de la bitácora** (Cancelación u Oposición sobre el propio log). Solo está "retención y luego purga" (BLUEPRINT §2.Q5).
