# Prueba integral con todo mergeado + `run_all.py --reset`

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 18:30
- **Issue / PR:** — / (este PR)
- **Archivos:** `run_all.py`, `tests/test_run_all_reset.py`, `WORKPLAN.md`

## Qué cambió
`python run_all.py --reset` borra todo lo generado en `data/` (llaves, bitácoras, testigo, registro firmado, BDs sintéticas, zips de evidencia) y `pki/out/`. Nunca borra el código que git rastrea en `data/` (`seed.py`, `keys.py`, `__init__.py`). Corre después del chequeo de puertos, así nada de ARCO tiene archivos abiertos.

## Decisiones
- En la prueba integral, el verificador marcó `BREAK at seq 1 (MISSING_SIGNATURE)` en los 4 nodos por bitácoras viejas, de antes de que existiera la bitácora firmada. Con datos limpios, todo OK. Cualquier laptop que haya corrido ARCO antes tiene el mismo problema, de ahí el flag.
- Los nombres que se protegen salen de `git ls-files`, no de una lista fija, para que no se borre código nuevo que se agregue a `data/`.

## Cómo se probó
```
.venv\Scripts\python -m pytest -q          # 157 passed
.venv\Scripts\python run_all.py --reset
.venv\Scripts\python verify.py
```
Prueba integral (18:15): flujo elegible permitido con cripto híbrida real; un cliente sin certificado no conecta a los peer (mTLS); cabeceras CSP/nosniff/DENY/no-referrer; Finanzas → `POLICY_NO_PURPOSE`; al alterar una fila de `finanzas/audit.db`, el verificador da `HASH_MISMATCH` + conciliación FAIL + checkpoint FAIL; `evidencia.zip` se genera. Después de `--reset`, el verificador da todo OK.

## Evidencia ISO / ley
A.8.15 (la bitácora detecta la alteración), A.8.29 (prueba integral documentada).

## Para el pitch / Q&A
"Alteramos una fila de la bitácora de Finanzas para cambiar 'rechazado' por 'permitido', y el verificador lo detectó tres veces: el hash, la bitácora de SEJUVE y el testigo."

## Pendiente
`pentest_report` (#22, Pasaye) todavía no entra al zip de evidencia.
