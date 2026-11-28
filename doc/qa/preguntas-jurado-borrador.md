# Q&A del jurado: borrador para romper el proyecto

**Estado:** borrador de Santiago (28-nov-2026, 07:15; sección 0 al día con el pitch a las 07:55), sin revisar por Perea.
**Cómo usarlo:** cada pregunta viene como la haría el juez, por qué duele, qué decir en 20 s y el límite honesto. Lo que dice "Di" solo describe lo que corre hoy en `main` (`38896aa`); lo que es diseño va en futuro.
**Complementa** (no repite): BLUEPRINT §1 (filas 1–21) y `doc/qa/politica-legal-seudonimos.md`.

---

## 0. Lo primero: Querétaro ya tiene X-Road

**Hecho verificado:** el gobierno del estado de Querétaro opera una instancia de X-Road (la plataforma de Estonia) desde **junio de 2022**, con la empresa estonia **Roksnet**, dentro de **Querétaro Digital 2022–2027**. La primera aplicación fue de apoyos sociales. El caso de estudio oficial de X-Road dice que **sigue en fase beta** y que crecer depende de "respaldo político y financiamiento".
- Caso de estudio X-Road (abr/oct 2024): https://x-road.global/xroad-case-studies-library/2024/10/21/from-one-domain-to-the-whole-government-x-road-takes-its-first-steps-in-two-mexican-states
- e-Estonia (20-jul-2022): https://e-estonia.com/tropicalizing-e-government-inside-roksnets-collaboration-with-mexicos-queretaro-state/

**Por qué importa:** el jurado es de la Secretaría de Finanzas y un juez es el Subsecretario de TI (Héctor Suárez). Es muy probable que conozcan ese proyecto, o que sea suyo, así que la pregunta **"¿por qué no usar el X-Road que el estado ya tiene?"** puede salir aunque nadie lo mencione.

**Qué cambió en el pitch (ya en `main`):**
- La voz ya no menciona Estonia ni X-Road (#161, #162). La viabilidad ahora dice que ARCO corre encima de los sistemas que el estado ya usa y que es modular (`doc/pitch.md`, 2:35).
- Hay una lámina escondida en `/pitch/xroad/` ("¿Y X-Road?", "ARCO decide qué viaja."), sin enlace desde la presentación (#160, #163). Esc regresa a `/pitch/`.
- La respuesta para Héctor Suárez está en `doc/pitch.md` §3 y coincide con P0.

**La regla:** no sacar el tema. Si lo preguntan, abrir `/pitch/xroad/` y contestar P0. Estonia solo se menciona si preguntan por otros casos que ya funcionen, y siempre como el **modelo** (preguntar a la fuente en lugar de copiar), nunca como "ARCO ya opera en Estonia".

**La postura (ensayarla los cinco):** ARCO **no compite** con X-Road, **va encima**.
- X-Road es el camino seguro entre dependencias. No decide qué se pregunta.
- ARCO decide qué viaja: solo preguntas de sí/no de un catálogo firmado, la dependencia que tiene el dato decide y firma la respuesta, bitácora en los dos lados, `evidencia.zip` y el rastreador ciudadano.
- Con X-Road sin una capa así, una dependencia puede seguir pidiendo el acta completa, solo que por un camino más seguro. Sigue habiendo copias.

### P0. "Querétaro ya tiene X-Road desde 2022. ¿Para qué queremos ARCO?"
**Di:** "Correcto, y es una gran base. X-Road resuelve el transporte seguro entre dependencias; no resuelve qué se pregunta ni cuánto se entrega. ARCO es esa capa: la respuesta es un sí o no firmado, la dependencia que tiene el dato decide, y las dos dejan evidencia. En producción ARCO podría ir encima de la instancia de X-Road del estado en lugar de nuestro transporte."
**Límite honesto:** no lo probamos sobre X-Road; nuestro transporte hoy es mTLS directo entre nodos. Di "podría", nunca "ya es compatible".
**Si insisten ("entonces es una feature, no un producto"):** "Es la parte que hoy falta para que las dependencias se animen a usarlo: el miedo no es al tubo, es a entregar el dato." (BLUEPRINT C27, lo que dijo el mentor.)

### P0b. "Si X-Road lleva cuatro años en beta en Querétaro, ¿por qué a ustedes sí les iría bien?"
**Di:** "Porque no pedimos que nadie entregue su base. El freno real que nos dijo el mentor de la STI es el miedo a compartir: si hay fuga, culpan a quien compartió. Con ARCO la dependencia no comparte el dato, solo contesta sí o no y se queda con la prueba de lo que contestó. Y arrancamos con un solo trámite, no con todo el gobierno."
**Límite honesto:** no sabemos por qué X-Road no avanzó en Querétaro. No especular ("falta de presupuesto", "falló"): decir "no conocemos el detalle, nos encantaría platicarlo".

---

## A. ¿Cómo logran que las dependencias firmen?

### A1. "¿Quién obliga a la CEA a conectarse? No depende de SEJUVE."
**Por qué duele:** la CEA es organismo descentralizado; nadie de SEJUVE la manda. El repo no tiene mecanismo para obligarla (hueco H7).
**Di:** "Nadie la obliga, y eso es a propósito: sin su política firmada no hay pregunta. Lo que la convence es que pasa de entregar copias de recibos a contestar un sí o no con prueba. Y la ley nacional de trámites de 2025 ya les pide no volver a pedirle al ciudadano lo que el gobierno tiene: ARCO es una forma de cumplirlo sin entregar su base."
**Fuente:** Ley Nacional para Eliminar Trámites Burocráticos (DOF 16-jul-2025), Art. 6 fr. VI y Art. 78 (sección B).
**Límite honesto:** la ley obliga a no pedir de nuevo, no obliga a usar ARCO.

### A2. "¿Quién paga el nodo de la CEA? Ellos no ganan nada con que SEJUVE ahorre."
**Di:** "Lo opera la STI en el Centro de Datos, estandarizado, igual para todas. La CEA pone una vista de solo lectura y la firma de su oficial de datos. Gana dejar de recibir y guardar copias ajenas, y gana evidencia de que solo contestó un booleano si un día hay fuga."
**Límite honesto:** no tenemos cifra de costo por nodo. No inventarla. "Lo dimensionamos con la STI en el piloto."

### A3. "¿Cuánto cuesta? Denme un número."
**Por qué duele:** el jurado es Finanzas. "Cero licencias" no es "cero costo".
**Di:** "Licencias, cero: es software propio y de código abierto, sin nube. El costo real es horas de la STI para operar los nodos y una vista SQL por dependencia. Para el piloto es un solo trámite, SEJUVE con Registro Civil y CEA, en la infraestructura que ya existe."
**No digas:** ningún monto en pesos; "ahorramos $2.76M" (regla de higiene de `doc/pitch.md` §4).
**Hueco:** no hay estimación de horas-hombre. Si alguien tiene 5 min antes del pitch, una cuenta aproximada (VM pequeña, ~1 persona de STI medio tiempo en el piloto) ayuda, marcada como estimación.

### A4. "Ustedes son estudiantes. Mañana se van. ¿Quién mantiene esto?"
**Di:** "Por eso es código abierto, en el lenguaje que ya usa la STI, sin licencias ni proveedor del que dependan. La ley de trámites de 2025 pide que los estados tengan un área propia de desarrollo con independencia tecnológica: ARCO está hecho para que esa área lo adopte, no para depender de nosotros."
**Fuente:** LNETB Art. 25, segundo párrafo ("autonomía e independencia tecnológicas").
**Límite honesto:** hoy no hay documentación de operación para la STI (runbook). Decirlo si preguntan.

### A5. "¿Por qué una dependencia confiaría en un sí firmado por otra? Hoy confían en el papel."
**Di:** "Hoy confían en una copia que cualquiera puede editar en un PDF. El sí de ARCO lo firma la dependencia que tiene el dato, con su llave, y SEJUVE guarda esa firma en el expediente. Se puede verificar después sin volver a preguntar."
**Repo:** firma Ed25519 de la aserción (`common/jws.py`), archivo en `expedientes.db` (`node/expedientes.py`).

### A6. "¿Qué pasa con los municipios? El predial, el agua de San Juan del Río…"
**Di:** "El piloto es estatal. San Juan del Río tiene su propio operador de agua, JAPAM, así que ahí el trámite sigue como hoy hasta que JAPAM tenga su nodo. El modelo es el mismo para un municipio: un nodo y una política firmada."
**Repo:** BLUEPRINT C24.

---

## B. Regulación

### B1. "La ley nacional de trámites pide autorización previa del titular para consultar sus datos. Ustedes dicen que no hace falta consentimiento."
**Por qué duele:** es cierto y está en el texto. Art. 6 fr. VI LNETB: el intercambio entre sistemas es "previa autorización de su titular". Nuestro Q&A actual se apoya solo en la ley estatal de datos (Art. 64 fr. II LPDPPSO Qro, sin consentimiento).
**Di:** "Son dos leyes distintas. La de protección de datos permite la transferencia entre dependencias por facultades compatibles sin consentimiento. La de trámites pide que el ciudadano autorice la consulta, y tiene sentido: el joven que solicita el apoyo es quien da su CURP y su número de cuenta para que se verifiquen. En producción esa autorización va expresa en la solicitud, y el rastreador le muestra después cada consulta."
**Límite honesto:** hoy la pantalla de verificación no tiene una casilla de "autorizo". Es un cambio chico de UI (Felipe), pero no está.
**Fuente:** https://www.diputados.gob.mx/LeyesBiblio/pdf/LNETB.pdf (texto vigente, DOF 16-07-2025).

### B2. "La ley de trámites crea el Expediente Digital Ciudadano y Llave MX con la Agencia de Transformación Digital. ¿Por qué un sistema estatal aparte?"
**Por qué duele:** suena a duplicar lo federal.
**Di:** "La propia ley contempla que los estados tengan su mecanismo local, siempre que interopere con el expediente nacional y con Llave MX. Los datos que usamos son estatales: actas del Registro Civil de Querétaro, cuentas de la CEA, refrendo de Finanzas. ARCO no compite con el expediente nacional; es la forma de que lo estatal responda sin copiarse."
**Fuente:** LNETB Art. 76 ("Expediente Digital local o un mecanismo análogo… interoperabilidad con el Expediente Digital Ciudadano y con Llave MX") y Art. 68 (autenticación local que interopere con Llave MX).
**Límite honesto:** no hemos diseñado la integración con Llave MX ni con el expediente nacional. "Es el siguiente paso", no "ya lo soporta".

### B3. "Con la ley de 2025, la Ley de Mejora Regulatoria de Querétaro quedó abrogada. ¿Su fundamento sigue vigente?"
**Di:** "Nuestro fundamento no es la de mejora regulatoria, es la ley estatal de protección de datos para la transferencia, y ahora la ley nacional de trámites refuerza el 'no pedir de nuevo'."
**Fuente:** LNETB transitorio Décimo Tercero: a los 180 días se abrogan las leyes locales derivadas de la Ley General de Mejora Regulatoria de 2018, y los congresos estatales armonizan en el mismo plazo.
**Límite honesto:** no verificamos si Querétaro ya armonizó ni si ya existe su Autoridad Estatal de Simplificación y Digitalización (transitorio Décimo Cuarto). No afirmarlo.

### B4. "La ley estatal de datos que citan, ¿está armonizada con la Ley General de 2025? ¿Quién es hoy el órgano garante?"
**Di:** "Eso lo confirmamos con jurídico antes del piloto. Citamos el texto estatal vigente que pudimos verificar."
**Repo:** hueco H3 de `politica-legal-seudonimos.md`. No nombrar sucesor de Infoqro.

### B5. "¿Esto cumple la Ley de Gobierno Digital de Querétaro? ¿Lo tiene que aprobar la Comisión Estatal de Gobierno Digital?"
**Por qué duele:** la ley estatal (POEQ 20-may-2022, reforma 27-ene-2023) obliga a las dependencias del Ejecutivo y su Comisión emite la Arquitectura Gubernamental Digital. No la revisamos.
**Di:** "Para producción sí tendría que alinearse con la Arquitectura Gubernamental Digital que emite la Comisión. El piloto está pensado para pasar por ahí."
**Límite honesto:** no leímos sus lineamientos. Fuente: https://mexico.justia.com/estatales/queretaro/leyes/ley-de-gobierno-digital-del-estado-de-queretaro

### B6. "Un 'sí, tiene entre 18 y 29' sigue siendo un dato personal. ¿No están transfiriendo datos igual?"
**Di:** "Correcto, es un dato personal, y lo tratamos como tal: no va en la bitácora y solo lo recibe quien tiene la facultad. La diferencia es que en vez del acta completa, con nombre de padres y lugar de nacimiento, viaja un booleano."
**Repo:** BLUEPRINT §2.Q5 ("never log the result value").

### B7. "Si hay una fuga en SEJUVE, ¿quién responde: SEJUVE, la STI o ustedes?"
**Di:** "La responsable es la dependencia que trata el dato, como hoy. Lo que cambia es que la CEA puede probar que solo entregó un booleano, y la bitácora dice qué funcionario preguntó."
**Hueco:** no tenemos artículo de sanciones (H10).

---

## C. ¿Por qué ustedes y no otro?

### C1. "¿Por qué no se lo compramos a Roksnet, a Cybernetica o a una empresa que ya hace esto?"
**Di:** "Pueden comprar el transporte. Lo que no venden es la capa de mínima divulgación ligada a la ley estatal: catálogo de preguntas firmadas por las dependencias, respuesta de sí o no, evidencia para auditoría y el rastreador para el ciudadano. Y es código abierto: no hay licencia ni proveedor del que dependan."
**Límite honesto:** no comparamos funcionalidades contra los productos de esas empresas. No decir "ellos no lo tienen"; decir "no es lo que ofrecen como base".

### C2. "¿Por qué no lo hace la STI internamente con una API y ya?"
**Di:** "Podría, y lo puede hacer con ARCO, que es suyo. Lo difícil no es la API: es que la dependencia dueña del dato confíe. Eso lo dan la política firmada por ambas partes, la firma de cada respuesta y la bitácora en los dos lados que nadie puede reescribir sin que se note."
**Repo:** 2 de 3 firmas (`registry/trust.py`), conciliación bilateral y testigo (`verify.py`).

### C3. "Esto es un hackathon de 24 horas. ¿Qué tan real es lo que vimos?"
**Por qué duele:** es la pregunta que más rompe si contestamos de más.
**Di, en orden:** "Real hoy: cifrado y firmas, mTLS entre nodos, login con TOTP, bitácoras firmadas y conciliadas, evidencia, el bloqueo a Finanzas y la suite de ataques con su reporte. Simulado: los datos son sintéticos y el rastreador ciudadano corre con datos de ejemplo."
**Repo:** `ES_SIMULADO = true` (`web/src/lib/rastreador/cliente.ts:17`); #26 abierto.
**No digas:** "está listo para producción".

---

## D. Las que rompen el proyecto (técnicas y operativas)

### D1. "Si la CEA se cae, ¿qué pasa con el trámite?"
**Di:** "Esa respuesta sale como 'no respondió' y el funcionario revisa el recibo, como hoy. La del Registro Civil sí llega. Nunca queda peor que el proceso actual."
**Repo:** `node/client.py` (estado `unavailable`), `tests/test_flow.py::test_custodian_down_keeps_the_other_answer`; `verify.py` no lo marca como alteración.
**Límite honesto:** el nodo espera hasta 5 s por custodio, uno tras otro.

### D2. "Si el administrador de la STI tiene root en todos los nodos, ¿no puede inventar respuestas y borrar la bitácora?"
**Di:** "Puede apagar cosas, como hoy. No puede cambiar políticas solo, porque necesita 2 de 3 firmas, y no puede reescribir la bitácora sin que se note, porque los checkpoints van a un testigo fuera de la STI."
**Límite honesto:** en la demo el testigo es un archivo local en la misma máquina, y lo escrito después del último checkpoint sí se puede reescribir (C25). Las llaves de firma de los nodos están en disco: root puede firmar como el nodo.

### D3. "Una cuenta comprometida de SEJUVE con un folio válido puede preguntar por mil jóvenes."
**Di:** "Un folio queda amarrado a un solo ciudadano, hay un límite de 30 consultas por hora por funcionario, y cada consulta queda firmada con su identificador en las dos dependencias. Lo frenamos y queda atribuido."
**Límite honesto:** el límite vive solo en el nodo que pregunta; el custodio no limita (D14). Y la detección estadística de anomalías no está.

### D4. "El 'no' de la CEA filtra información: si la cuenta está inactiva, ya sé algo de esa familia."
**Di:** "El custodio contesta el mismo 'no' si la persona no existe o si no cumple, así que no se puede averiguar quién está registrado. Y un 'no' nunca rechaza: manda a revisión manual."
**Repo:** `node/predicates.py`; BLUEPRINT §1 fila 12.

### D5. "La cuenta de agua está a nombre de los papás. ¿Cómo prueban que el joven vive ahí?"
**Di:** "No lo probamos más fuerte que hoy: hoy el joven sube el recibo de la casa, y nadie verifica de quién es. Con ARCO da el número de cuenta del recibo, que es lo mismo que tener el recibo, sin subir la copia."
**Límite honesto:** cualquiera que vea un recibo ajeno puede usar ese número. Igual que hoy con la copia.

### D6. "¿Por qué post-cuántico? ¿No es exagerado para un trámite de juventud?"
**Di (solo si preguntan):** "Quién solicitó qué programa social es sensible por décadas, y lo que se intercepta hoy se puede descifrar mañana. Por eso el sobre combina X25519 con ML-KEM-768. Las firmas solo tienen que ser válidas hoy."
**Límite honesto:** BLUEPRINT §1 fila 8.

### D7. "¿Qué pasa si se roban la laptop/servidor de un nodo?"
**Di:** "En la demo las llaves están en archivos locales; en producción van en un HSM, con rotación y revocación desde el registro firmado."
**Límite honesto:** en Windows los permisos de archivo no protegen las llaves; dependen del perfil de usuario (BLUEPRINT §1 fila 7).

### D8. "¿Cómo se identifica el ciudadano en el rastreador? Si basta la CURP y un folio, cualquiera ve quién consultó a su vecina."
**Di:** "Pide CURP y folio de la solicitud, que solo tiene el solicitante, y un CAPTCHA. En producción va con autenticación fuerte: código al contacto registrado en la dependencia, e.firma o presencial."
**Límite honesto:** el mecanismo fuerte no está (H6). No decir "Llave Qro". Y el rastreador hoy es simulado.

### D9. "El CAPTCHA que vimos, ¿qué detiene realmente?"
**Di:** "Fricción contra automatización barata. Es ALTCHA, de código abierto, corre en nuestro nodo, sin mandar datos a Google. El control fuerte del login es contraseña, TOTP y bloqueo tras 5 fallos."
**Repo:** `doc/qa/captcha-modelo-amenaza.md` ("Qué no frena").

### D10. "Si cada dependencia necesita una vista SQL, ¿quién la escribe y quién la mantiene cuando cambie su sistema?"
**Di:** "La dependencia expone una vista de solo lectura con las columnas del predicado, nada más. Si cambia su sistema, cambia la vista, no ARCO. La STI lo estandariza."
**Límite honesto:** en la demo los custodios leen SQLite sintético, no una vista sobre un sistema real.

---

## Huecos que el equipo debe saber antes de subir

| Hueco | Riesgo | Qué hacer (pedir permiso antes) |
|---|---|---|
| Querétaro ya tiene X-Road | Pregunta más probable del jurado | Ensayar P0 y P0b los cinco, y saber abrir `/pitch/xroad/` |
| El guion dice "Cumple la ley estatal por diseño y exporta evidencia ISO 27001" (2:10) | Un software no "cumple" ISO 27001 (BLUEPRINT §1 fila 1) y la ley estatal no está validada por jurídico | Perea decide: "se apega a la ley estatal por diseño y exporta evidencia para ISO 27001 en un clic" |
| LNETB pide autorización del titular | Contradice "sin consentimiento" | Ensayar B1; opcional: casilla "autorizo" en `/panel/verificar` (Felipe) |
| Sin cifra de costo | Jurado de Finanzas | Estimación aproximada, marcada como tal |
| Sin runbook de operación para la STI | Pregunta A4 | Decirlo; no inventarlo |

## Fuentes nuevas de este borrador

- Ley Nacional para Eliminar Trámites Burocráticos, texto vigente, DOF 16-07-2025, en vigor al día siguiente: https://www.diputados.gob.mx/LeyesBiblio/pdf/LNETB.pdf (Arts. 3, 6 fr. VI, 25, 67, 68, 76, 78; transitorios Primero, Décimo Tercero, Décimo Cuarto). Leído del PDF de la Cámara de Diputados.
- X-Road en Querétaro y Quintana Roo (caso de estudio oficial): https://x-road.global/xroad-case-studies-library/2024/10/21/from-one-domain-to-the-whole-government-x-road-takes-its-first-steps-in-two-mexican-states
- Roksnet y Querétaro Digital (e-Estonia, 20-07-2022): https://e-estonia.com/tropicalizing-e-government-inside-roksnets-collaboration-with-mexicos-queretaro-state/
- Ley de Gobierno Digital del Estado de Querétaro: https://mexico.justia.com/estatales/queretaro/leyes/ley-de-gobierno-digital-del-estado-de-queretaro
