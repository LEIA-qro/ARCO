## Qué cambia

<!-- 1-3 líneas. Qué hace este PR y por qué. -->

**Área:** <!-- crypto / protocol / audit / hub-ui / pki-infra / docs -->

## Cómo lo probé

<!-- Comando exacto o pasos. "Corre en mi laptop" no cuenta. -->

```
```

## Checklist

- [ ] CI en verde
- [ ] Si el cambio contradice algo de `documentation/` o del README, lo actualicé en este PR
- [ ] PR chico (idealmente < 400 líneas); una sola cosa
- [ ] Sin llaves privadas, `.env`, bases SQLite ni wheelhouse en el diff
- [ ] Solo datos sintéticos (A.8.33): ningún CURP, nombre o domicilio real
- [ ] Nada de PII en logs ni en eventos al hub (solo seudónimos y metadatos)
- [ ] Si toqué `common/schemas.py`: avisé a Alondra y al equipo
- [ ] Si toqué crypto (`common/crypto.py`, `common/jws.py`, `arco_core/`): avisé a Santiago
- [ ] Si cambia lo que se ve en la demo o el pitch: avisé a Felipe y a Perea

## Control ISO / principio legal que toca (si aplica)

<!-- p. ej. A.8.15 Logging, A.8.24 Criptografía, Finalidad, Proporcionalidad -->
