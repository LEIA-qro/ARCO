# CI de main en rojo: la matriz de roles no pasaba el CAPTCHA

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-28 01:05, Querétaro.
- **Issue / PR:** cruce de #120 (matriz autenticada de Pasaye, #97) y #114 (CAPTCHA de Felipe, #91).
- **Archivos:** `attacks/auth_matrix.py`, `tests/test_auth_matrix.py`.

## Qué cambió
- `attacks/auth_matrix.py`: el login manda la exención local del CAPTCHA (`automation_headers`, la misma de `attacks/client.py`).
- `tests/test_auth_matrix.py`: la prueba usa el fixture `captcha_exempt` y reenvía su cabecera a la app.
- La prueba de permisos de credenciales se salta fuera de POSIX: `load_credentials` solo revisa el modo ahí.

## Decisiones
- #120 y #114 pasaron cada uno en su PR. Juntos en main, el login de la matriz recibía 400 `CAPTCHA_*`, y los casos quedaban "inconclusive".
- Contra la demo real, la matriz ahora necesita la demo arrancada con `ARCO_CAPTCHA_AUTOMATION=1`, igual que el resto de `attacks/`.

## Cómo se probó
`.venv\Scripts\python -m pytest -q`: 334 pasan, 1 omitida (la de permisos, en Windows). Ruff limpio.

## Pendiente
Nada.
