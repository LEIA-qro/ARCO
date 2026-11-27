# Registro firmado y caché verificable por nodo

- **Persona:** Alondra Lizeth Landín Vega (@lizlandin, cuenta comprobada con `gh api user --jq .login`).
- **Fecha:** 2026-11-27 16:48, Querétaro.
- **Issue / PR:** #13; PR por crear.
- **Archivos:** `registry/`, `config/`, `common/config.py`, `node/app.py`, `node/policy.py`, `run_all.py`, `data/seed.py`, `tests/test_registry.py`.

## Qué cambió
El JSON de políticas sin firma se sustituye por un documento YAML con nodos,
llaves públicas y políticas. Dos firmantes distintos autorizan el contenido
completo. Cada nodo valida las firmas y la vigencia, conserva una caché persistente
y rechaza retrocesos de versión. El registro arranca con `python run_all.py`.

## Decisiones
- Anclas de confianza locales: el registro no puede sustituir sus propias llaves autorizantes.
- Quórum por custodio: STI + DPO SEJUVE + DPO custodio; dos firmas de tres por grupo.
- Firma sobre JSON canónico con separación de dominio; YAML con claves duplicadas se rechaza.
- Una actualización inválida genera incidente y conserva la caché válida. Una caché vencida no autoriza consultas, pero puede renovarse.
- `registry.demo` permite crear una autoridad sintética nueva; no sobrescribe anclas existentes.
- Sin cambios a schemas congelados ni funciones stub de criptografía.

## Cómo se probó
```sh
.venv/bin/python -m pytest -q
.venv/bin/ruff check --select E9,F63,F7,F82,F401,F811 .
git diff --check
```
24 pruebas pasan en esta rama; Ruff y diff sin errores. Casos: modificación de
llaves o políticas, firma única/repetida, quórum de custodio, caché tras reiniciar,
rollback, vencimiento, recuperación y registro caído. El rechazo de una sola firma
queda en bitácora y se emite al hub. `doc/registry.md` incluye los pasos de demo.

## Evidencia ISO / ley
Apoya el control de acceso y la trazabilidad previstos en el diseño (A.5.15 y
A.8.15). La evidencia comprobable son los tests de rechazo, la configuración
firmada y los incidentes; no se afirma certificación ni validación jurídica.

## Para el pitch / Q&A
El directorio publica información firmada; cada nodo decide si puede confiar en
ella. Una firma sola o un cambio al contenido se detectan y se rechazan.

## Pendiente
- Integrar las llaves reales del sobre/JWS con Santiago (#11/#12); las publicadas aquí son de demo.
- Autorización administrativa de `/api/registry/refresh` mediante roles en #16.
- Validación de transporte TLS corresponde a #20. La verificación actual del flujo usa los stubs existentes.
- La caché local no resiste a un administrador que borre todo el estado local; las garantías de testigo son otra tarea.
- Nota creada al incorporar AGENTS.md recién publicado por el equipo; el desarrollo de esta tarea ya había comenzado.
