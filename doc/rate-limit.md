# Límite por funcionario y alertas (issue #14)

La API local cobra una consulta por verificación, aunque consulte dos custodios.
`/api/verify` y `/api/demo/unauthorized` comparten cuota. El límite máximo es 30 por
funcionario en cualquier ventana de 3600 segundos; una política firmada puede
reducirlo. Un token bucket con reloj monotónico limita la ráfaga, y una ventana
móvil evita que la recarga permita más de 30 consultas espaciadas en la misma hora.

La consulta 31 se rechaza antes de firmar, cifrar o contactar un custodio, con HTTP
429, `detail: RATE_LIMIT`, `Retry-After` y `X-ARCO-Tx-Id`. Cambiar el folio o el
`officer_ref` del formulario no reinicia la cuota.

## Identidad (integrada vía #16)

Las sesiones autenticadas ya están activas en `main` (`node/auth.py`, contraseña + TOTP + roles + bloqueo temporal). El `officer_ref` que recibe el limitador proviene siempre de la sesión Bearer autenticada en el servidor (`node/app.py`), ignorando cualquier `officer_ref` enviado en el body.

El estado del limitador está en memoria, protegido contra consumo concurrente. Se reinicia con
el proceso y es apropiado para una sola instancia de la demo. Varias réplicas o
persistencia requieren un almacén compartido y operaciones atómicas.

## Evidencia y visualización

Los rechazos llevan `alert: true` y un código determinista en la bitácora. Además
del evento `deny`, el hub recibe un evento `incident` con el mismo `tx_id` y razón:

- `RATE_LIMIT`: consulta excedida.
- `POLICY_NO_PURPOSE`: propósito no autorizado, localmente o en el custodio.
- `FOLIO_SUBJECT_MISMATCH`: emitido por `node/expedientes.py` (#15) cuando un folio ya vinculado a un sujeto se intenta reutilizar con otro.

Un rechazo antes del envío lleva `direction: local` y `scope: local`. No tiene
contraparte remota que conciliar: el verificador (`verify.py`, #17) lo distingue de una
transferencia bilateral. Los eventos nunca llevan CURP, cuenta CEA, folio o resultados.

No se cambian los contratos congelados de `common/schemas.py`. Los tests comprueban
30 consultas válidas y rechazo de la 31, concurrencia, separación de funcionarios,
recuperación de cuota y alertas sin datos personales.
