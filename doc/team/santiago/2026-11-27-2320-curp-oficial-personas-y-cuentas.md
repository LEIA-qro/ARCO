# CURP con las reglas oficiales, solicitantes de demo y cuentas por rol

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-27 23:20, Querétaro.
- **Issue / PR:** sin issue; pedido de Santiago y de Pasaye (credenciales para el pentest).
- **Archivos:** `data/curp.py`, `data/seed.py`, `data/cuentas.py`, `run_all.py`, `tests/test_seed.py`, `tests/test_cuentas.py`, `tests/test_run_all_reset.py`, `doc/datos-fuentes.md`, `doc/demo-personas.md`, `WORKPLAN.md`.

## Qué cambió
- `data/curp.py`: la CURP sale del nombre, los apellidos, el sexo, la fecha y el estado con las reglas oficiales de SEGOB. Las posiciones 1-2 son siempre `XX`.
- `data/seed.py`: actas completas (nombre, apellidos, sexo, entidad, municipio, año y número de acta), 2,000 residentes y una cuenta CEA por hogar. Hay 6 solicitantes de demo, uno por resultado, y los homónimos numeran la posición 17.
- `data/cuentas.py` y `run_all.py --cuentas`: una cuenta por rol en cada nodo, más `pentest`. Contraseña y TOTP aleatorios en `data/<nodo>/credenciales-demo.json`, en el formato que pidió Diego.
- `run_all.py --reset` ya no borra archivos `.py` de `data/`, aunque no estén en git.

## Decisiones
- Los PDF oficiales sí se bajaron de gob.mx y sre.gob.mx; ordenjuridico.gob.mx no responde desde aquí.
- Posición 17 corregida: **A–J** desde 2000 (antes usaba A–Z).
- El dígito verificador no lo publica SEGOB. Se usa la fórmula de los validadores y se dice así en la doc.
- Cuatro ejemplos oficiales contradicen su propia regla (LOBM, LOGA, SPJ, RGM); quedan fuera de las pruebas y se anotan en `doc/datos-fuentes.md`.
- Las cuentas no son credenciales por defecto: cada instalación tiene las suyas, viven en `data/` (ignorado por git) y `--reset` las borra.
- `DEMO_ACTAS` y `DEMO_CUENTAS` no cambian: los usan la web, los ataques y 20+ pruebas.

## Cómo se probó
- `.venv\Scripts\python -m pytest -q`: 271 pasan. `ruff check --select E9,F63,F7,F82,F401,F811 .`: limpio.
- `run_all.py --reset --cuentas`: las 5 cuentas de SEJUVE entran por el hub (8787) con su rol.
- `python -m attacks.run --user pentest`: 5/5.
- Los 6 solicitantes, por el flujo real como `operador`: cada uno da lo que dice `doc/demo-personas.md`.
- Hallazgo: el primer `--reset` borró `data/curp.py` y `data/cuentas.py`, que aún no estaban en git. Arreglado, con una prueba.

## Para el pitch / Q&A
"¿Cómo hicieron los datos?" → "Personas inventadas, pero las CURP siguen las reglas de SEGOB y la mezcla de edades, sexo y municipios es la del Censo 2020."

## Pendiente
- Felipe: botones de la web para los 6 solicitantes nuevos (`doc/demo-personas.md`).
- Diego: correr `run_all.py --reset --cuentas` en la máquina que va a probar y leer `data/sejuve/credenciales-demo.json`. Un código TOTP no entra dos veces en su ventana de 30 s.
