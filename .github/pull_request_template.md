## Qué cambia

<!-- 1-3 líneas. Qué hace este PR y por qué. -->

**Área:** <!-- crypto / protocol / audit / hub-ui / pki-infra / docs -->
**Milestone:** <!-- M1 skeleton / M2 secure core / Should / Could / fix -->

## Cómo lo probé

<!-- Comando exacto o pasos. "Corre en mi laptop" no cuenta. -->

```
```

## Checklist

- [ ] CI en verde
- [ ] PR chico (idealmente < 400 líneas); una sola cosa
- [ ] Sin llaves privadas, `.env`, bases SQLite ni wheelhouse en el diff
- [ ] Solo datos sintéticos (A.8.33): ningún CURP, nombre o domicilio real
- [ ] Nada de PII en logs ni en eventos al hub (solo seudónimos y metadatos)
- [ ] Si toqué `common/schemas.py`: lo aprobó DS2 y avisé al equipo
- [ ] Si toqué crypto (`common/crypto.py`, `common/jws.py`): lo revisó DS1
- [ ] Si cambia lo que se ve en la demo o el pitch: avisé a DS3

## Control ISO / principio legal que toca (si aplica)

<!-- p. ej. A.8.15 Logging, A.8.24 Criptografía, Finalidad, Proporcionalidad -->
