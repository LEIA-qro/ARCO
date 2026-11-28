# Prueba de login inestable en CI

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-27 21:35, Querétaro.
- **Issue / PR:** sin issue; CI de main en rojo tras #73.
- **Archivos:** `tests/test_auth.py`

## Qué cambió
`test_real_sessions_enforce_roles_and_identity` congela el reloj de `Auth` y genera el TOTP con `.at(t)`.

## Decisiones
- El CI de main falló en un PR que solo tocaba la web (#73): `KeyError: 'access_token'` en un caso de esa prueba.
- La prueba usaba el reloj real: generaba el código TOTP, hacía dos logins con Argon2 y luego el bueno. Si en medio caía un cambio de ventana de 30 s, el código ya no valía.
- Se arregla la prueba, no `node/auth.py`. Aceptar una ventana de tolerancia (`valid_window=1`) es decisión de Alondra.

## Cómo se probó
`.venv\Scripts\python -m pytest -q tests/test_auth.py` 5 veces: 9 pasan siempre. Suite completa: 221 pasan.

## Pendiente
- Proponer a Alondra `valid_window=1` en el login: en el escenario, un código tecleado al final de su ventana falla.
