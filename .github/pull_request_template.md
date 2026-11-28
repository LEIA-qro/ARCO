## Qué cambia

<!-- 1-3 líneas. Qué hace este PR y por qué. -->

**Área:** <!-- crypto / protocol / audit / hub-ui / pki-infra / docs -->

## Cómo lo probé

<!-- Comando exacto o pasos, con su resultado. -->

```
```

## Checklist

- [ ] CI en verde
- [ ] Si el cambio contradice algo de `documentation/` o del README, lo actualicé en este PR
- [ ] PR chico (idealmente < 400 líneas); una sola cosa
- [ ] Sin llaves privadas, `.env`, bases SQLite ni wheelhouse en el diff
- [ ] Solo datos sintéticos (A.8.33): ningún CURP, nombre o domicilio real
- [ ] Nada de PII en logs ni en eventos al hub (solo seudónimos y metadatos)
- [ ] Si toqué `common/schemas.py`: lo explico arriba y actualicé todo lo que lo usa
- [ ] Si toqué `common/crypto.py`, `common/jws.py` o `arco_core/`: Python y Rust siguen dando los mismos bytes

## Control ISO / principio legal que toca (si aplica)

<!-- p. ej. A.8.15 Logging, A.8.24 Criptografía, Finalidad, Proporcionalidad -->
