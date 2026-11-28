# CAPTCHA autoalojado: modelo de amenaza (#91)

**Qué es:** un desafío que genera y verifica el propio nodo, con la biblioteca estándar de Python y sin servicios externos. Va en el login de funcionarios (`/acceso`) y en la identificación ciudadana (`/mis-datos`). Decisión y razonamiento: BLUEPRINT C32 y §1 fila 19.

**Lo que es y lo que no:** fricción contra la automatización barata. No es un control fuerte. En el login, el control principal sigue siendo contraseña + TOTP y el bloqueo de 5 minutos tras 5 fallos (C29).

## Qué frena

- **Guiones que prueban contraseñas en masa contra `/api/auth/login`.** Cada intento necesita un desafío nuevo resuelto: un desafío sirve para un solo intento, venza o no, y el servidor lo valida antes de mirar la contraseña.
- **Reutilizar un desafío resuelto.** Se consume en cuanto se presenta (`CAPTCHA_USED` la segunda vez).
- **Guardar desafíos para después.** Vencen a los 2 minutos (`CAPTCHA_EXPIRED`).
- **Usar un desafío del rastreador para el login, o al revés.** Cada desafío lleva su propósito (`login` o `tracker`) y solo sirve para él.
- **Saltarse la UI.** La validación está en el backend; la web solo muestra el desafío. No hay forma de saltarlo desde la web.
- **Pedir desafíos sin límite.** `POST /api/captcha/challenge` tiene límite por cliente (429 `RATE_LIMIT`), más estricto para la pregunta de texto.

## Qué no frena

- **Un atacante decidido.** Un OCR entrenado o una persona pagada resuelven la imagen. La pregunta de texto ("¿Cuánto es siete más cuatro?") es todavía más fácil de resolver para un programa.
- **Un atacante que ya tiene contraseña y TOTP válidos.** Eso lo cubren MFA, la atribución en bitácora y los límites por funcionario.
- **Abuso desde dentro del nodo.** Quien administra el nodo puede leer el estado en memoria; el CAPTCHA no es una frontera contra la STI (§1 fila 17).
- **Enumerar CURPs en el rastreador.** Lo que lo frena es que no hay oráculo de existencia y que la consulta pide CURP + folio. El CAPTCHA solo la hace más lenta.
- **Denegación de servicio.** Pedir muchos desafíos llena el límite de quien los pide; no protege contra tráfico masivo de red.

## Supuestos

1. **Todo es local.** El desafío se genera en el nodo y la imagen viaja como `data:` URI; la página no carga nada fuera de su origen y cumple la CSP del hub. Funciona sin internet.
2. **Ningún dato de ciudadanos entra al CAPTCHA.** Las peticiones de desafío y verificación no llevan CURP ni folio, y el desafío no se guarda en bitácora con datos personales.
3. **Estado en memoria de un solo proceso,** como las sesiones. Si el nodo se reinicia, los desafíos pendientes se pierden y hay que pedir otro. Con varios procesos haría falta un almacén compartido.
4. **El fallo del CAPTCHA no cuenta como fallo de contraseña.** Así un tercero que manda basura no bloquea la cuenta de un funcionario. El costo: el bloqueo solo cuenta intentos que pasaron el CAPTCHA.
5. **La alternativa de texto es un compromiso de accesibilidad.** Existe para quien usa lector de pantalla o no puede leer la imagen. Es más débil, por eso tiene un límite más estricto.
6. **La exención de automatización está apagada por omisión.** Los clientes del propio proyecto (`attacks/`, pruebas) no resuelven imágenes y usan una exención explícita y estrecha, solo para desarrollo local. `python run_all.py` siempre exige el CAPTCHA.
7. **El gancho de pruebas de punta a punta** (`tests/e2e/captcha/`) solo existe si el arnés lo enciende con una variable de entorno; `run_all.py` nunca la pone.
8. **El rastreador todavía es simulado (#26).** `/api/captcha/verify` entrega un pase de un solo uso y `consume_pass` está probada, pero hoy ningún endpoint la usa. La UI no afirma más.

## Cómo se comprueba

- Pruebas del backend: `pytest -q tests/test_captcha*.py` (correcto, incorrecto, vencido, reutilizado, propósito cruzado, límite).
- De punta a punta, con Brave sin ventana y la demo completa: [`tests/e2e/captcha/README.md`](../../tests/e2e/captcha/README.md). Registra cada petición del navegador y falla si alguna sale del origen, si hay violaciones de CSP o si una petición del CAPTCHA lleva CURP o folio.
