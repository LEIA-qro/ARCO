# Pruebas de ataque ARCO

## Demo local

Arranca con `python run_all.py --reset --cuentas`. Para no agotar la cuota antes de la matriz autenticada, ejecuta primero solo los cuatro casos principales:

```bash
python -m attacks.run --only unauthorized_purpose,replay,tamper_log,rogue_node
python -m attacks.auth_matrix
```

`attacks.run` pedirá la contraseña de `pentest` salvo que se use `ARCO_PENTEST_PASSWORD`; `auth_matrix` lee `data/sejuve/credenciales-demo.json` directamente. Nunca se copia ese JSON al reporte ni a Git.

Los casos principales son propósito no autorizado, replay, alteración de una copia de la bitácora y nodo fantasma/revocado. La matriz loopback añade MFA/replay TOTP, roles, folios, validación, enumeración con la cuenta `pentest`, logout, bloqueo y verificación de bitácoras. La enumeración y el bloqueo van al final porque consumen cuota y bloquean la cuenta durante cinco minutos. Para ejecutar solamente el ataque clásico de enumeración: `python -m attacks.run --only enumerate`.

## Despliegue público autorizado

El modo público es exclusivamente **no autenticado** y requiere una confirmación explícita. Antes de ejecutarlo hay que verificar la propiedad, el alcance, la ventana y los límites en un issue:

```bash
python -m attacks.run \
  --target https://arco-mexico.site \
  --authorization-confirmed
```

`--target` acepta solo un origen HTTPS sin ruta ni credenciales. No sigue redirecciones a otros orígenes. `--only` acepta estos IDs:

- `transport_security`
- `security_headers`
- `unauthenticated_officer_api`
- `cors_and_methods`
- `event_injection`
- `event_disclosure`

Límites duros por ejecución: 31 peticiones de verificación (reservado para futuras pruebas autenticadas), un evento sintético y dos lecturas SSE. No hay pruebas de carga, credential stuffing, destrucción de datos ni acceso a IP de origen.

La matriz autenticada no se ejecuta contra el despliegue público: `attacks/auth_matrix.py` está restringida a loopback y usa las cuentas sintéticas generadas por `--cuentas`.

## Evidencia

Cada ejecución escribe `data/pentest_report.json` y `.html`. Los casos tienen estado `protected`, `vulnerable` o `inconclusive`, severidad, CWE/OWASP, remediación y detalles técnicos saneados. El reporte incluye el commit fuente local, que **no prueba** cuál commit está desplegado.

No se guardan cuerpos de eventos, contraseñas, TOTP, bearer tokens, cookies ni PII. Los reportes remotos no leen SQLite ni modifican bitácoras. Las pruebas destructivas se hacen únicamente sobre copias o despliegues locales aislados.
