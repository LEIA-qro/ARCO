# Seguridad

Este documento describe qué protege ARCO, cómo lo hace y qué no protege. Todo lo que dice corre hoy en `main`, salvo lo marcado como producción.

## Modelo de amenaza

ARCO se diseñó contra seis tipos de atacante:

1. **Alguien en la red entre dependencias**, que puede leer, repetir o alterar el tráfico.
2. **Un nodo falso o dado de baja**, que intenta hacerse pasar por una dependencia.
3. **Un funcionario curioso o una cuenta comprometida** con acceso legítimo a la pantalla de SEJUVE, que intenta preguntar de más (otra dependencia, otro ciudadano, muchas CURPs).
4. **Alguien que altera la bitácora** después de los hechos, incluido un administrador con acceso a los dos lados.
5. **Un atacante desde internet** contra la web y el login (fuerza bruta, inyección, enumeración).
6. **Quien obtiene una copia de los datos de SEJUVE.** La idea central es que ahí no haya nada que robar más allá de booleanos y seudónimos.

El custodio, en cambio, ya tiene el dato y sabe de quién le preguntaron. La verificación es ciega para quien pregunta, no para quien contesta (por eso se llama de mínima divulgación).

## Criptografía

| Pieza | Qué se usa | Dónde |
|---|---|---|
| Sobre de cada consulta y respuesta | Híbrido X25519 + ML-KEM-768, combinados con HKDF-SHA256, y AES-256-GCM. Emisor, destinatario y la cabecera van como datos autenticados | `common/crypto.py`, `arco_core` |
| Firmas | JWS EdDSA (Ed25519), primero se firma y luego se cifra | `common/jws.py`, `arco_core` |
| Transporte entre nodos | mTLS con TLS 1.3 y una CA local (ECDSA P-256) | `pki/`, `node/peers.py` |
| Compromiso del sujeto | `HMAC-SHA256(sal, sujeto)` con una sal aleatoria de 32 bytes por consulta | `common/jws.py` |
| Seudónimos en bitácoras | `HMAC-SHA256` con una llave distinta por nodo | `common/pseudonym.py` |
| Bitácoras | Cadena SHA-256 y firma Ed25519 por entrada | `common/audit.py` |
| Contraseñas | Argon2 | `node/auth.py` |

La parte post-cuántica (ML-KEM-768) protege la confidencialidad: quién solicitó qué programa social es sensible por años, y lo que se intercepta hoy se podría descifrar después. Las firmas solo tienen que ser válidas hoy, por lo que se usa Ed25519, con un campo `alg` para poder cambiar de algoritmo.

Después de abrir el sobre se revisa todo antes de actuar:
- La firma, contra la llave del emisor en el registro firmado.
- Que el emisor del sobre sea el del JWS y que el destinatario sea este nodo.
- La vigencia: las consultas duran a lo más 60 s, las respuestas 600 s, con 30 s de tolerancia de reloj.
- Que el `jti` no se haya visto antes.
- El compromiso del sujeto: el custodio lo recalcula sobre lo que de verdad evaluó, y SEJUVE comprueba que la respuesta traiga el mismo que mandó.

Cualquier fallo da un rechazo firmado y un incidente en la bitácora.

La implementación en Python (`cryptography` y `kyber-py`) es la referencia. `kyber-py` no es de tiempo constante, y por eso el sobre y las firmas también existen en Rust (`arco_core`, con crates de RustCrypto), con pruebas de interoperabilidad entre las dos versiones. Ninguna de las dos tiene certificación FIPS 140-3. En producción se usaría un módulo validado o un HSM.

## Controles por amenaza

**Red entre dependencias.** Todo viaja cifrado de extremo a extremo dentro del sobre, además de mTLS. Repetir una consulta da `REPLAY`, y alterarla rompe el AES-GCM o la firma. El `req_hash` se calcula sobre el sobre cifrado y nunca sobre el texto plano, ya que una CURP se puede adivinar probando y un hash de ella en una bitácora exportada se podría revertir.

**Nodo falso o dado de baja.** Sin certificado o con uno autofirmado, la conexión muere en TLS. Con un certificado válido pero con su llave fuera del registro firmado, la aplicación lo rechaza (`UNKNOWN_NODE` como remitente, `CONFIG_NODE_REVOKED` como destino) y lo registra.

**Funcionario curioso o cuenta comprometida.** Son varias capas, ninguna suficiente por sí sola:
- Login con contraseña, TOTP y rol. Un mismo código TOTP no entra dos veces, y cinco fallos bloquean la cuenta 5 minutos.
- Solo se puede hacer una pregunta que exista en una política firmada, y el custodio vuelve a revisar la política antes de contestar.
- Un folio queda ligado a un solo ciudadano y a una sola cuenta de la CEA (`FOLIO_SUBJECT_MISMATCH`).
- 30 consultas por hora por funcionario, con la identidad tomada de la sesión y no del formulario.
- Alertas automáticas por límite excedido, propósito no autorizado y folio que no coincide (`node/alerts.py`).
- Cada consulta queda en la bitácora de las dos dependencias con el identificador del funcionario, y el ciudadano la ve en `/mis-datos`.

**Alteración de la bitácora.** Editar una entrada rompe su hash. Recalcular el hash rompe la firma. Borrar una entrada deja un hueco en la secuencia y una transacción que solo está de un lado. Reescribir las dos bitácoras de forma consistente ya no coincide con el último punto de control que guardó el testigo.

**Web y login.**
- Validación estricta con Pydantic (`extra="forbid"`, patrones para CURP, cuenta y folio) antes de tocar la criptografía o la base, y SQL siempre parametrizado.
- Los errores 422 no repiten el valor rechazado (contraseñas, códigos o CURPs).
- Identificadores aleatorios (folios, `tx_id`), sin IDs secuenciales.
- Cabeceras de seguridad en todas las respuestas (`common/headers.py`): CSP estricta sin `'unsafe-inline'` en scripts (con los hashes que genera el build en `web/out/csp-hashes.txt`), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` en las APIs y HSTS en el listener con TLS.
- CAPTCHA ALTCHA (prueba de trabajo, código abierto) en el login y en la identificación ciudadana, emitido y verificado por el propio nodo, sin internet ni terceros. El detalle está en [qa/captcha-modelo-amenaza.md](qa/captcha-modelo-amenaza.md).
- El custodio contesta igual si la persona no existe o si no cumple, por lo que no hay oráculo de existencia.

**Copia de los datos de SEJUVE.** El conector no agrega ninguna copia nueva de la CURP (SEJUVE ya la tiene en el expediente del trámite) y nunca la escribe en sus bitácoras ni en los eventos. Lo que guarda de cada verificación es la respuesta firmada, que trae un booleano y ningún dato del ciudadano, junto con su sal.

## Llaves

En la demo las llaves son archivos locales en `data/<nodo>/` y `pki/out/`, ignorados por Git. En POSIX cada archivo privado se crea con permisos `0600` desde el primer byte, dentro de directorios `0700` (`common/util.write_private`). En Windows esos permisos no protegen nada: los archivos dependen del ACL del perfil de usuario, así que una laptop de demo no debe compartirse entre usuarios. En producción irían en un HSM (PKCS#11) o en OpenBao, con rotación y revocación desde el registro firmado.

## Pruebas de ataque

`python -m attacks.run` corre la suite contra la demo viva y escribe `pentest_report.json` y `.html`, que entran a `evidencia.zip`. Cada ataque registra lo esperado, lo observado y las entradas de bitácora que lo registraron.

| Ataque | Resultado esperado |
|---|---|
| Propósito no autorizado (preguntar el refrendo vehicular a Finanzas) | `POLICY_NO_PURPOSE`, registrado en SEJUVE y en Finanzas |
| Replay de un sobre real | El segundo envío da `REPLAY` y alerta |
| Alteración de una copia de la bitácora | `HASH_MISMATCH` al editar, `INVALID_SIGNATURE` al recalcular el hash |
| Nodo sin certificado, autofirmado o revocado | Rechazo en TLS o `UNKNOWN_NODE` / `CONFIG_NODE_REVOKED` con incidente |
| Enumeración de CURPs | Respuestas uniformes, sin oráculo, y `RATE_LIMIT` en la consulta 31 |

Además, `python -m attacks.auth_matrix` prueba con las cuentas sintéticas el MFA y el replay del TOTP, los roles, los folios, la validación, la enumeración, el logout, el bloqueo y la verificación de bitácoras. Las suites de llaves expuestas, canales sin firma, bypass criptográfico y manipulación de evidencia están en `attacks/` y se describen en [attacks/TRUST-113.md](../attacks/TRUST-113.md). Las instrucciones de uso, incluido el modo público sin autenticación, están en [attacks/README.md](../attacks/README.md).

## Lo que no protege

- **El custodio sabe de quién le preguntaron.** Que una persona aplicó a un programa de SEJUVE es un dato personal, y el custodio lo conoce. Queda registrado y el ciudadano lo puede ver.
- **El administrador con root en un nodo es parte de confianza**, como hoy. No puede cambiar políticas solo (necesita 2 de 3 firmas) ni reescribir la bitácora sin que se note hasta el último punto de control, pero lo escrito después de ese punto sí se puede reescribir sin ser detectado hasta el siguiente. Además puede firmar como su nodo, porque las llaves están en disco.
- **El testigo de la demo es un archivo local** en la misma máquina, por lo que en la demo no protege contra quien controla esa máquina.
- **Una cuenta con contraseña y TOTP válidos** puede hacer sus 30 consultas por hora dentro de sus políticas. Lo que la frena después es la atribución, no la técnica.
- **El límite por hora vive en el nodo que pregunta.** El custodio no limita las consultas que recibe.
- **El CAPTCHA no frena un script que paga la prueba de trabajo**, y resolver cinco basta para bloquear 5 minutos la cuenta de otra persona (el bloqueo es por cuenta).
- **El rastreador ciudadano corre con datos de ejemplo.** El backend que lo conecta a las bitácoras reales todavía no existe ([#26](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/26)), y el mecanismo para identificar al ciudadano con autenticación fuerte tampoco.
- **Las sesiones, el límite por hora y los desafíos del CAPTCHA viven en memoria** de un solo proceso y se pierden al reiniciar. Con varias réplicas haría falta un almacén compartido.
- **El nodo espera hasta 5 s por custodio, uno tras otro.** Si dos custodios se cuelgan a la vez, la respuesta se acerca al corte de 10 s del hub.
- **No se hicieron pruebas de carga ni de estrés.**
