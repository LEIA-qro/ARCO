# Límite por funcionario y alertas (issue #14)

La API local cobra una consulta por verificación, aunque consulte dos custodios.
`/api/verify` y `/api/demo/unauthorized` comparten cuota. El límite máximo es 30 por
funcionario en cualquier ventana de 3600 segundos; una política firmada puede
reducirlo. Un token bucket con reloj monotónico limita la ráfaga, y una ventana
móvil evita que la recarga permita más de 30 consultas espaciadas en la misma hora.

La consulta 31 se rechaza antes de firmar, cifrar o contactar un custodio, con HTTP
429, `detail: RATE_LIMIT`, `Retry-After` y `X-ARCO-Tx-Id`. Cambiar el folio o el
`officer_ref` del formulario no reinicia la cuota.

## Identidad (actualizado tras #16)

> **Nota de estado:** `#15` (`node/expedientes.py`, `FOLIO_SUBJECT_MISMATCH`), `#16` (`node/auth.py`, sesiones autenticadas con contraseña + TOTP y `officer_ref` real) y `#17` (`verify.py`) ya están integrados en `main`. La descripción siguiente refleja el diseño original del limitador; en runtime actual el `officer_ref` proviene de la sesión Bearer autenticada.

El esqueleto aún no tiene sesiones autenticadas. Por ahora la identidad es
`<nodo>:op:demo`, fijada en el servidor; se ignora el `officer_ref` del body. Es un
modo de demostración de un solo funcionario, no autenticación de producción.
El resolver de `node/app.py` está aislado para sustituirlo por la sesión de #16,
manteniendo el limitador y las mismas pruebas por funcionario.

El estado está en memoria, protegido contra consumo concurrente. Se reinicia con
el proceso y es apropiado para una sola instancia de la demo. Varias réplicas o
persistencia requieren un almacén compartido y operaciones atómicas.

## Evidencia y visualización

Los rechazos llevan `alert: true` y un código determinista en la bitácora. Además
del evento `deny`, el hub recibe un evento `incident` con el mismo `tx_id` y razón:

- `RATE_LIMIT`: consulta excedida.
- `POLICY_NO_PURPOSE`: propósito no autorizado, localmente o en el custodio.
- `FOLIO_SUBJECT_MISMATCH`: se emite cuando el protocolo devuelve ese rechazo;
  el vínculo real folio–ciudadano es el trabajo de #15, no de este cambio.

Un rechazo antes del envío lleva `direction: local` y `scope: local`. No tiene
contraparte remota que conciliar: el verificador de #17 debe distinguirlo de una
transferencia. Los eventos nunca llevan CURP, cuenta CEA, folio o resultados.

No se cambian los contratos congelados de `common/schemas.py`. Los tests comprueban
30 consultas válidas y rechazo de la 31, concurrencia, separación de funcionarios,
recuperación de cuota y alertas sin datos personales.
