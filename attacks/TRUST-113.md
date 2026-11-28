# Suite de confianza: llaves, canales sin firma, bypass criptográfico y evidencia

Solo loopback y material sintético. No usar contra el dominio público ni contra usuarios reales.

## Preparación

```bash
python run_all.py --reset --cuentas
```

Deja la instancia corriendo en otra terminal. Los módulos leen `data/sejuve/credenciales-demo.json` y esperan automáticamente una ventana TOTP nueva cuando es necesario. Nunca imprimas ni subas ese JSON.

## Ejecución

```bash
python -m attacks.key_exposure
python -m attacks.run --only replay --out data/pentest-local-113
python -m attacks.unsigned_channels
python -m attacks.crypto_bypass
python -m attacks.evidence_tamper
```

El replay previo deja dos filas para la prueba de alteración de copia. Los módulos devuelven 1 si encuentran vulnerabilidades; al automatizar, ejecuta todos y conserva sus códigos sin detener la cobertura.

## Casos

- **KEY-01–04:** permisos, descarga HTTP, artefactos y separación de identidades.
- **UNS-01–05:** eventos sin firma, recibo hub→UI, bitácora, rutas demo y mock/config estática.
- **CRY-01–06:** algoritmos, downgrade/rebinding, assertions, registro, replay y mTLS.
- **EVD-01–04:** manifest, recálculo, sustitución de llave pública y fugas en reportes.

Cada módulo escribe `data/trust-113/<módulo>/pentest_report.json` y `.html`. `vulnerable` es un fallo confirmado; `inconclusive` documenta una limitación del modelo de confianza o una prueba que no puede concluir, no una vulnerabilidad confirmada.

Las alteraciones usan copias o MockTransport. La evidencia compara secretos sin imprimirlos y no incluye llaves, contraseñas, TOTP, bearer tokens, salts ni CURPs.
