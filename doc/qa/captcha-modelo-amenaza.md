# CAPTCHA autoalojado: modelo de amenaza (#91)

**Qué es:** un desafío que genera y verifica el propio nodo, con la biblioteca estándar de Python y sin servicios externos. Va en el login de funcionarios (`/acceso`) y en la identificación ciudadana (`/mis-datos`). Decisión y razonamiento: BLUEPRINT C32 y §1 fila 19.

**Lo que es y lo que no:** fricción contra la automatización barata. No es un control fuerte. En el login, el control principal sigue siendo contraseña + TOTP y el bloqueo de 5 minutos tras 5 fallos (C29).

## Qué frena

- **Guiones baratos que prueban contraseñas en masa contra `/api/auth/login`.** Cada intento necesita un desafío nuevo resuelto: un desafío sirve para un solo intento, venza o no, y el servidor lo valida antes de mirar la contraseña.
- **Leer la respuesta del código de la imagen.** La imagen es un PNG que dibuja el nodo (`node/captcha_png.py`): no lleva texto, trazos ni atributos que un script pueda leer. El extractor de la validación de seguridad, que resolvía el 97–99 % de los desafíos SVG sin mirarlos, resuelve el 0 % de los PNG.
- **Reutilizar un desafío resuelto.** Se consume en cuanto se presenta (`CAPTCHA_USED` la segunda vez).
- **Guardar desafíos para después.** Vencen a los 2 minutos (`CAPTCHA_EXPIRED`).
- **Usar un desafío del rastreador para el login, o al revés.** Cada desafío lleva su propósito (`login` o `tracker`) y solo sirve para él.
- **Saltarse la UI.** La validación está en el backend; la web solo muestra el desafío. No hay forma de saltarlo desde la web.
- **Pedir desafíos sin límite.** Cada cliente tiene un límite de emisión (429 `RATE_LIMIT`, más estricto para la pregunta de texto) y a lo más 10 desafíos pendientes: uno nuevo saca al más viejo de ese mismo cliente.
- **Dejar sin desafíos a los demás.** El tope global (2000) cuenta solo desafíos vigentes. Al llenarse no se niega a nadie: sale el desafío más viejo del cliente que más tiene. Un cliente que inunda solo se estorba a sí mismo.
- **Inventarse un cliente para saltar el límite.** El nodo solo cree la dirección que le pasa el hub (`x-arco-client`) si viene con el secreto que comparten hub y nodos (`X-ARCO-Internal`, `data/hub/internal.key`, el mismo que protege `/internal/event`). El hub cuenta la dirección TCP y no cree en `X-Forwarded-For`, salvo que venga de un proxy nombrado en `ARCO_TRUSTED_PROXIES` (ver abajo).
- **Llenar el panel de incidentes con fallos de CAPTCHA.** Cada cliente genera a lo más un incidente de CAPTCHA por minuto, con un máximo de 10 por minuto en total. Un desafío vencido no es incidente.

## Qué no frena

- **Un programa con OCR o una persona pagada.** Pueden leer la imagen. El PNG solo quita el atajo estructural; no es un control fuerte.
- **Un bot ante la pregunta de texto.** "¿Cuánto es siete más cuatro?" se resuelve leyendo `prompt`, al 100 %. Es el costo de la accesibilidad: su único freno es el límite de 5 cada 5 minutos por cliente. Detrás de un NAT, todas las personas de esa red comparten ese cupo.
- **Bloquear la cuenta de otra persona.** El bloqueo (C29) es por cuenta: cinco CAPTCHA resueltos (por OCR, por una persona o con la pregunta de texto) con contraseñas falsas bloquean esa cuenta 5 minutos. El CAPTCHA lo hace más lento, no lo impide. Seguimiento pendiente: bloqueo por (usuario, IP) o espera progresiva.
- **Un atacante que ya tiene contraseña y TOTP válidos.** Eso lo cubren MFA, la atribución en bitácora y los límites por funcionario.
- **Abuso desde dentro del nodo.** Quien administra el nodo puede leer el estado en memoria y la llave del hub; el CAPTCHA no es una frontera contra la STI (§1 fila 17). Un proceso local del mismo usuario también puede leerla.
- **Enumerar CURPs en el rastreador.** Lo que lo frena es que no hay oráculo de existencia y que la consulta pide CURP + folio. El CAPTCHA solo la hace más lenta.
- **Tráfico masivo de red o muchas IP.** Con cientos de direcciones se puede seguir pidiendo desafíos y gastar CPU (cada imagen cuesta unos 7 ms). El límite por cliente y la expulsión justa evitan que eso deje sin desafíos a una persona concreta, pero no sustituyen a una protección de red.

## Supuestos

1. **Todo es local.** El desafío se genera en el nodo y la imagen viaja como `data:` URI; la página no carga nada fuera de su origen y cumple la CSP del hub. Funciona sin internet.
2. **Ningún dato de ciudadanos entra al CAPTCHA.** Las peticiones de desafío y verificación no llevan CURP ni folio, y el desafío no se guarda en bitácora con datos personales.
3. **Estado en memoria de un solo proceso,** como las sesiones. Si el nodo se reinicia, los desafíos pendientes se pierden y hay que pedir otro. Con varios procesos haría falta un almacén compartido.
4. **El fallo del CAPTCHA no cuenta como fallo de contraseña.** Así quien manda basura sin resolver el CAPTCHA no bloquea la cuenta de un funcionario. Pero quien lo resuelve sí puede (ver "Qué no frena").
5. **La alternativa de texto es un compromiso de accesibilidad.** Existe para quien usa lector de pantalla o no puede leer la imagen. Un bot la resuelve siempre; por eso tiene un límite más estricto.
6. **La exención de automatización está apagada por omisión.** Los clientes del propio proyecto (`attacks/`, pruebas) no resuelven imágenes y usan una exención explícita y estrecha, solo para desarrollo local, que se enciende con la variable `ARCO_CAPTCHA_AUTOMATION=1` en el entorno de `run_all.py`. `run_all.py` hereda el entorno de la terminal: si la variable se queda puesta (en PowerShell, `$env:…` dura hasta cerrar la terminal), el siguiente `run_all.py` arranca con la exención. Por eso `run_all.py` lo avisa al arrancar y WORKPLAN la pone solo para un comando. La web sigue pidiendo CAPTCHA aunque esté encendida, y la imagen de Docker no la pone.
7. **El gancho de pruebas de punta a punta no está en el producto.** Vive en `tests/e2e/captcha/gancho/sitecustomize.py` y solo se carga si el arnés pone esa carpeta en `PYTHONPATH`. `node/` no tiene ningún gancho.
8. **El rastreador todavía es simulado (#26).** `/api/captcha/verify` entrega un pase de un solo uso y `consume_pass` está probada, pero hoy ningún endpoint la usa. La UI no afirma más.
9. **En producción, Caddy es el único proxy.** Caddy pone en `X-Forwarded-For` la dirección que vio (su comportamiento por omisión; ignora la que mande el cliente porque no tiene `trusted_proxies`). El contenedor debe correr con `ARCO_TRUSTED_PROXIES=127.0.0.1` para que el hub tome la última entrada de esa cabecera. Sin esa variable, el hub cuenta a todos como 127.0.0.1 y comparten un solo cupo. `infra/` no está en este repo: ese cambio se hace allá.

## Cómo se comprueba

- Pruebas del backend: `pytest -q tests/test_captcha*.py`: correcto, incorrecto, vencido, reutilizado y propósito cruzado; límites, pendientes por cliente, inundación y expulsión; llave del hub y `X-Forwarded-For`; el PNG (cabecera, tamaño, costo) y el gancho de pruebas.
- De punta a punta, con Brave sin ventana y la demo completa: [`tests/e2e/captcha/README.md`](../../tests/e2e/captcha/README.md). Registra cada petición del navegador y falla si alguna sale del origen, si hay violaciones de CSP o si una petición del CAPTCHA lleva CURP o folio.
