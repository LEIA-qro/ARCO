# Operación

Cómo instalar, correr, probar y mostrar ARCO en una laptop. Todo funciona sin internet, salvo la instalación y la primera vez que se baja la web compilada.

## Instalar

Se necesita **Python 3.12** (con 3.10 o 3.11 falla, y `run_all.py` lo revisa al arrancar). Si no está instalado: `winget install Python.Python.3.12`.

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

Se usa el entorno `.venv` del repo y no el Python global, ya que `requirements.txt` fija las mismas versiones que el CI y en el global pueden chocar con otros programas. El hook de `.githooks` bloquea los push directos a `main`.

**Núcleo en Rust (opcional).** Se compila desde `arco_core/` con `maturin` y se instala con `.venv\Scripts\python -m pip install <archivo>.whl` (los pasos están en [arco_core/README.md](../arco_core/README.md)). Si está instalado, el sobre y las firmas corren en Rust, y si no, en Python. `ARCO_PURE_PYTHON=1` fuerza la versión en Python.

## Correr la demo

```powershell
.venv\Scripts\python run_all.py --reset --cuentas
```

Esto arranca el registro, los cuatro nodos y el hub. La demo queda en http://127.0.0.1:8787.

- **`--reset`** borra todo lo generado (llaves, bitácoras, testigo, registro firmado, CA, datos sintéticos y cuentas) y arranca limpio. Se usa antes de cada demo y de cada ensayo, ya que las bitácoras de versiones anteriores no verifican y el verificador mostraría una ruptura frente al jurado.
- **`--cuentas`** crea una cuenta de prueba por rol en cada nodo (`operador`, `supervisor`, `dpo`, `admin`, más `pentest` para los ataques), con contraseña y semilla TOTP aleatorias en `data/<nodo>/credenciales-demo.json`. Las de SEJUVE son las que se usan en el hub. Para el código TOTP, la semilla (`totp_secret`) se agrega a una app de autenticación o se calcula con `pyotp`. Un mismo código no entra dos veces en su ventana de 30 s. Ese archivo nunca se sube a Git ni se pega en issues o PRs.
- **`--web`** vuelve a bajar la web compilada más reciente.

La interfaz la compila el CI en cada merge a `main` y la publica en la rama `web-build`. Si `web/out/` no existe, `run_all.py` la baja de ahí (con `git fetch` y `git archive`), por lo que no hace falta Node. Si `web/out/` ya existe, se usa tal cual, lo que permite trabajar con un build local.

Los solicitantes de la demo, uno por cada resultado posible (elegible, mayor de 29, menor de 18, San Juan del Río, cuenta inactiva y con adeudo de refrendo), están en [demo-personas.md](demo-personas.md). Todos los datos son sintéticos, y cómo se generaron está en [datos-fuentes.md](datos-fuentes.md).

## Compilar la web

Solo hace falta para trabajar en la interfaz.

```powershell
cd web; npm ci
```
```powershell
npm run build
```

`npm run build` copia antes el worker de ALTCHA a `public/altcha-pbkdf2.js` y deja los hashes de los scripts en línea en `web/out/csp-hashes.txt`, que el hub usa para la CSP estricta. Las reglas de la interfaz están en [web/STACK.md](../web/STACK.md).

## Probar

```powershell
.venv\Scripts\python -m pytest -q
```
```powershell
.venv\Scripts\python -m ruff check --select E9,F63,F7,F82,F401,F811 .
```
```powershell
cd web; npx tsc --noEmit; npx vitest run
```

`ruff` no está en `requirements.txt`: se instala aparte (`.venv\Scripts\python -m pip install ruff`), igual que en el CI.

En Windows se omiten las pruebas que dependen de los permisos de archivo de POSIX (`0600`), que sí corren en el CI de Linux. El CI corre además las pruebas del núcleo en Rust (`cargo test`) y las de interoperabilidad entre Rust y Python.

## Verificar bitácoras y exportar evidencia

Con la demo corriendo:

```powershell
.venv\Scripts\python verify.py
```
```powershell
.venv\Scripts\python -m evidence.export
```

`verify.py` revisa las cadenas, las firmas, la conciliación entre nodos y el testigo, y sale con código distinto de 0 si algo no cuadra (`--json` da el reporte completo). `evidence.export` escribe `evidencia_<fecha>.zip`. Qué trae el paquete está en [cumplimiento.md](cumplimiento.md).

## Correr los ataques

Los scripts que inician sesión solos no resuelven el CAPTCHA. Para correrlos, la demo se arranca con una exención local solo para ese comando:

```powershell
cmd /c "set ARCO_CAPTCHA_AUTOMATION=1&& .venv\Scripts\python run_all.py --reset --cuentas"
```

En macOS o Linux es `ARCO_CAPTCHA_AUTOMATION=1 python run_all.py --reset --cuentas`. La exención no se deja puesta en la terminal (con `$env:ARCO_CAPTCHA_AUTOMATION=1` se queda hasta cerrarla, y se quita con `Remove-Item Env:ARCO_CAPTCHA_AUTOMATION`). `run_all.py` avisa cuando está encendida, y la web sigue pidiendo el CAPTCHA de todas formas.

En otra terminal:

```powershell
.venv\Scripts\python -m attacks.run --only unauthorized_purpose,replay,tamper_log,rogue_node
```
```powershell
.venv\Scripts\python -m attacks.auth_matrix
```

`attacks.run` pide la contraseña de `pentest` (o la toma de `ARCO_PENTEST_PASSWORD`). La enumeración de CURPs y el bloqueo van al final porque gastan la cuota del funcionario y bloquean la cuenta 5 minutos. Los detalles están en [attacks/README.md](../attacks/README.md).

## Registro firmado

`run_all.py` corre `python -m data.keys` si faltan llaves: genera las de cada nodo en `data/<nodo>/` y un registro firmado 2 de 3 para ellas en `data/authority/`, que se usa en lugar de `config/`. Las llaves de los firmantes de la demo se descartan, y `python -m data.keys --force` las renueva junto con todo lo demás.

**Demostración de una política con una sola firma.** Se detiene el registro original y se arranca otro con la configuración mal firmada:

```powershell
cmd /c "set ARCO_GLOBAL_CONFIG=config\bad_policy_1sig.yaml&& .venv\Scripts\python -m uvicorn registry.app:app --host 127.0.0.1 --port 8000"
```

Luego, con una sesión de `admin`, se pide el refresco en un nodo (`POST /api/registry/refresh` en su API local, o el botón Refrescar configuración de `/panel/nodo`). El nodo contesta 503, registra el incidente `CONFIG_QUORUM` y sigue usando la última configuración válida hasta que vence.

**Actualizar la configuración.** Se sube la versión del documento y se firma con `python -m registry.sign_config --help`. Una fecha de vencimiento nueva también necesita versión nueva y dos firmas. `python -m registry.demo --out <carpeta>` crea una autoridad sintética nueva desde cero (con `ARCO_GLOBAL_CONFIG`, `ARCO_TRUST_ROOTS` y `ARCO_DATA_DIR` apuntando a ella). Distribuir anclas nuevas es una operación local de confianza, nunca una descarga automática.

## Servidor público

https://arco-mexico.site corre la misma web y el mismo hub en un servidor EC2 con Docker y Caddy. La configuración del servidor no está en este repo. El contenedor corre con `ARCO_TRUSTED_PROXIES=127.0.0.1` para que el hub cuente a cada visitante por su IP real (Caddy es el único proxy). Sin esa variable, todos los visitantes contarían como uno solo para los límites del CAPTCHA.

## Problemas comunes

| Síntoma | Causa | Solución |
|---|---|---|
| "Puertos ocupados por otro programa" | Otra instancia de ARCO (u otro programa) usa 8000, 8001–8004, 8787 o 9001–9004 | Cerrarla, o cambiar el puerto en `config/nodes.json` |
| El verificador marca ruptura sin que nadie haya alterado nada | Bitácoras de una versión anterior | `run_all.py --reset --cuentas` |
| El login da `CONFIG_EXPIRED` o los nodos no contestan | El registro firmado venció (dura 7 días) | `run_all.py --reset --cuentas` |
| Un script de ataque falla con error de CAPTCHA | La demo no arrancó con la exención | Arrancarla como en "Correr los ataques" |
| El TOTP da `LOGIN_FAILED` con un código correcto | Ese código ya se usó en su ventana de 30 s | Esperar el siguiente código |
| Un custodio aparece como "no respondió" | Su nodo está caído o tardó más de 5 s | Revisar la terminal de `run_all.py`. El trámite sigue por revisión de documentos |
