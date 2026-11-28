<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="web/public/brand/arco-lockup-blanco.svg">
    <img src="web/public/brand/arco-lockup-marino.svg" alt="ARCO" width="240">
  </picture>
</h1>

ARCO (Arquitectura de Resguardo y Consulta Oficial) es un conector de verificación de mínima divulgación entre dependencias del Gobierno del Estado de Querétaro. En lugar de que el ciudadano entregue copias de sus documentos (acta de nacimiento, recibo de agua, etc.) en cada trámite, la dependencia que necesita confirmar un requisito le pregunta directamente a la dependencia que tiene el dato, y esta contesta solo sí o no, con una respuesta firmada. Es decir, se verifica sin copiar. Esto importa porque en Querétaro cada persona hace en promedio 12.6 trámites, pagos o solicitudes de servicios públicos al año, el primer lugar nacional (INEGI, ENCIG 2025), y cada copia que se queda en una carpeta o en un correo es una copia más que se puede filtrar.

Proyecto del equipo Overfitters para el Hackathon Querétaro Digital 2026.

https://arco-mexico.site

![Página de inicio de ARCO con el mapa de las dependencias del estado](documentation/capturas/inicio.png)

## Capturas

La página de inicio presenta el problema, que es la cantidad de copias del mismo expediente que terminan guardadas en distintas dependencias, junto con el costo promedio de una brecha de datos en Latinoamérica (IBM y Ponemon Institute, 2024).

![Sección de la página de inicio: una copia que no existe no se puede robar](documentation/capturas/inicio-una-copia.png)

El panel "Red en vivo" muestra, en tiempo real y solo con metadatos, cada consulta entre dependencias: los sí/no que recibe SEJUVE del Registro Civil y de la CEA, la consulta bloqueada a la Secretaría de Finanzas y las alteraciones detectadas en las bitácoras.

![Panel Red en vivo con las consultas de SEJUVE a cada dependencia](documentation/capturas/panel-red-en-vivo.png)

## Cómo funciona

El caso de la demo es un programa de SEJUVE para jóvenes de 18 a 29 años que viven en Querétaro. Para aprobar una solicitud, SEJUVE necesita confirmar esos dos requisitos, y ARCO lo hace en cuatro pasos:

1. El funcionario de SEJUVE entra con contraseña y código TOTP, y captura el folio de la solicitud, la CURP y el número de cuenta de agua (CEA) del solicitante.
2. El nodo de SEJUVE revisa que exista una política firmada que permita esa pregunta, firma la consulta, la cifra para cada custodio y la manda por mTLS al Registro Civil (si tiene entre 18 y 29 años) y a la CEA (si la cuenta está activa en un municipio de Querétaro).
3. Cada custodio abre la consulta, revisa la firma, la vigencia y su propia copia de la política, contesta con un booleano firmado y lo registra en su bitácora.
4. SEJUVE verifica la respuesta, la archiva en el expediente del trámite y le muestra al funcionario solo el sí o el no.

Un "no" nunca rechaza la solicitud, solo manda el caso a revisión manual (igual que si un custodio no responde). Si el funcionario intenta preguntar algo que no está en ninguna política (por ejemplo, el adeudo de refrendo vehicular a la Secretaría de Finanzas), Finanzas niega la consulta y queda registrada en las dos dependencias. Por otro lado, el ciudadano puede ver en `/mis-datos` quién consultó su información y para qué.

## Seguridad

- **Cifrado del sobre:** híbrido X25519 + ML-KEM-768 (post-cuántico), con HKDF y AES-256-GCM. La CURP solo viaja cifrada y solo al custodio que ya la tiene.
- **Firmas:** JWS EdDSA (Ed25519) en cada consulta y en cada respuesta, con chequeo de emisor, destinatario, vigencia y un compromiso del sujeto (`subject_commit`) para probar después de quién era cada respuesta.
- **Transporte:** mTLS entre nodos con una CA local. Un certificado falso o un nodo revocado se rechazan.
- **Registro de confianza:** las llaves públicas de los nodos y las políticas viven en un solo documento firmado, y cambiarlo necesita 2 de 3 firmas en cada grupo de firmantes (la STI, el oficial de datos de quien pregunta y el de quien tiene el dato).
- **Bitácoras:** encadenadas por hash y firmadas con Ed25519 en cada nodo, conciliadas entre las dos dependencias por `tx_id` y con checkpoints firmados a un testigo. Guardan seudónimos (HMAC con una llave distinta por nodo), nunca la CURP ni el resultado.
- **Funcionarios:** contraseña (Argon2) + TOTP, roles, bloqueo de 5 minutos tras 5 fallos, límite de 30 consultas por hora y un folio ligado a un solo ciudadano.
- **Web:** CSP estricta sin `'unsafe-inline'`, cabeceras de seguridad y un CAPTCHA ALTCHA (código abierto, prueba de trabajo) que emite y verifica el propio nodo, sin internet ni terceros.
- **Evidencia:** `evidencia.zip` reúne las bitácoras, su verificación, el registro de incidentes (Art. 33 de la ley estatal de protección de datos), un extracto de la declaración de aplicabilidad y el reporte de la suite de ataques. Genera evidencia de operación para controles del Anexo A de ISO/IEC 27001:2022 (no es una certificación).

El detalle de cada control, junto con lo que no protege, está en [documentation/seguridad.md](documentation/seguridad.md).

## Qué es real y qué es simulado

Lo que corre en `main` es real: el cifrado y las firmas, mTLS, el registro firmado, el login, las bitácoras con su verificador, la evidencia, el CAPTCHA y la suite de ataques. Lo simulado es lo siguiente:

- **Datos:** todos son sintéticos (las CURPs empiezan con `XX`), generados con la distribución de edades, sexo y población por municipio del Censo 2020 ([documentation/datos-fuentes.md](documentation/datos-fuentes.md)).
- **Custodios:** cada uno lee una base SQLite local en lugar de una vista de solo lectura sobre su sistema real.
- **Rastreador ciudadano:** `/mis-datos` corre con datos de ejemplo, ya que su backend sigue pendiente ([#26](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/26)).
- **Testigo externo:** es un archivo local (`data/testigo/checkpoints.jsonl`). En producción lo tendría un órgano fuera de la STI, como la Contraloría.
- **Llaves:** están en archivos locales. En producción irían en un HSM, con rotación y revocación desde el registro.

## Cómo correrlo

Se necesita Python 3.12 (con 3.10 o 3.11 falla, y `run_all.py` lo revisa al arrancar). Todo funciona sin internet, salvo la instalación y la primera vez que se baja la web compilada.

```powershell
git clone https://github.com/LEIA-qro/hackaton-cripto-2026.git; cd hackaton-cripto-2026
```
```powershell
git config core.hooksPath .githooks
```
```powershell
py -3.12 -m venv .venv
```
```powershell
.venv\Scripts\python -m pip install -r requirements.txt
```
```powershell
.venv\Scripts\python run_all.py --reset --cuentas
```

Tras esto, la demo queda en http://127.0.0.1:8787. `--reset` borra todo lo generado (llaves, bitácoras, CA, datos sintéticos) y arranca limpio, y `--cuentas` crea una cuenta de prueba por rol en cada nodo, con contraseña y TOTP aleatorios en `data/<nodo>/credenciales-demo.json` (ese archivo nunca se sube a Git). La interfaz la compila el CI en cada merge a `main`, y `run_all.py` la baja de la rama `web-build` si no existe `web/out/`, por lo que no hace falta Node. Los solicitantes de ejemplo, uno por cada resultado posible, están en [documentation/demo-personas.md](documentation/demo-personas.md).

El núcleo criptográfico también existe en Rust (`arco_core`, con PyO3). Es opcional: si su wheel está instalada se usa, y si no, todo corre con la versión en Python. Instrucciones en [documentation/operacion.md](documentation/operacion.md).

## Pruebas, ataques y evidencia

```powershell
.venv\Scripts\python -m pytest -q
```
```powershell
.venv\Scripts\python verify.py
```
```powershell
.venv\Scripts\python -m evidence.export
```

`pytest` corre las pruebas de Python, `verify.py` revisa las cadenas, las firmas, la conciliación entre nodos y los checkpoints del testigo, y `evidence.export` genera `evidencia_<fecha>.zip`. Los ataques (propósito no autorizado, replay, alteración de bitácora, nodo fantasma, enumeración de CURPs, etc.) se corren con `python -m attacks.run`, y cómo usarlos está en [attacks/README.md](attacks/README.md).

## Estructura

| Carpeta | Qué tiene |
|---|---|
| `node/` | El nodo genérico de cada dependencia (API entre nodos con mTLS y API local), login, políticas, predicados, límites y expedientes |
| `common/` | Cifrado, firmas, bitácora, seudónimos, cabeceras y los contratos (`schemas.py`) |
| `registry/` | El registro de confianza firmado (2 de 3) |
| `hub/` | Sirve la web, el stream de eventos (SSE) y el proxy hacia SEJUVE |
| `web/` | La interfaz en Next.js (exportación estática): `/`, `/acceso`, `/panel`, `/mis-datos`, `/auditoria` y `/pitch` |
| `pki/` | La CA local y los certificados de cada nodo |
| `data/` | Generador de datos sintéticos, CURPs según las reglas de SEGOB y cuentas de prueba |
| `attacks/` | La suite de ataques y su reporte |
| `evidence/` | La exportación de `evidencia.zip` |
| `arco_core/` | El núcleo criptográfico en Rust |
| `tests/` | Pruebas de Python |

## Documentación

- [documentation/arquitectura.md](documentation/arquitectura.md): componentes, flujo de una verificación, catálogo de preguntas, registro firmado, bitácoras e interfaz.
- [documentation/seguridad.md](documentation/seguridad.md): modelo de amenaza, criptografía, controles, pruebas de ataque y lo que no protege.
- [documentation/cumplimiento.md](documentation/cumplimiento.md): controles del Anexo A de ISO 27001, contenido de `evidencia.zip`, ley estatal de protección de datos y ley nacional de trámites.
- [documentation/operacion.md](documentation/operacion.md): instalar, correr, probar, exportar evidencia, correr los ataques y problemas comunes.
- [documentation/datos-fuentes.md](documentation/datos-fuentes.md) y [documentation/demo-personas.md](documentation/demo-personas.md): de dónde salen los datos sintéticos y los solicitantes de la demo.
- [CONTRIBUTING.md](CONTRIBUTING.md) y [AGENTS.md](AGENTS.md): flujo de ramas y PRs, y reglas para agentes.
- [web/STACK.md](web/STACK.md): stack de la interfaz.

El historial de trabajo (notas del equipo, plan de trabajo, documento de diseño original, investigación del pitch y borradores) se conserva en la rama [`archivo`](https://github.com/LEIA-qro/hackaton-cripto-2026/tree/archivo).

## Equipo

| Rol | Integrante | GitHub |
|---|---|---|
| Criptografía (Ciencia de Datos) | Santiago Saldaña Subías | @SantiagoSaldanaS |
| Interfaz y hub (Ciencia de Datos) | Felipe Pacheco Zamorano | @FelipeJackFox |
| Auditoría, cumplimiento y pitch (Ciencia de Datos) | Diego Perea León | @Perea094 |
| Sistemas, PKI y ataques (Robótica) | Diego Alberto Pasaye González | @shapelessrodent |
| Protocolo: nodos, registro y contratos (ITC) | Alondra Lizeth Landín Vega | @lizlandin |
