# Versiones fijas iguales al CI + entorno .venv

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 17:45
- **Issue / PR:** — / (este PR)
- **Archivos:** `requirements.txt`, `WORKPLAN.md`, `AGENTS.md`

## Qué cambió
`requirements.txt` fija las versiones exactas que instala y prueba el CI (fastapi 0.165.0, starlette 1.10.0, uvicorn 0.54.0, httpx 0.29.0, pydantic 2.14.4, cryptography 50.0.2, pyjwt 2.15.1, kyber-py 1.2.0, PyYAML 6.0.4, pytest 9.2.0). Se instala en un `.venv` del repo, no en el Python global.

## Decisiones
- Con solo versiones mínimas, cada laptop instalaba algo distinto. En el escritorio, con versiones viejas (fastapi 0.135, starlette 1.2.1, httpx 0.28.1), fallaba `test_proxy_keeps_decoded_reserved_characters_inside_the_path`: un `?` decodificado en la ruta se escapaba a la query del upstream.
- `.venv` en vez del Python global: instalar las versiones fijas en global rompió los requisitos de Open WebUI en el escritorio. Se restauraron sus versiones y `pip check` quedó limpio.

## Cómo se probó
```
.venv\Scripts\python -m pip install -r requirements.txt arco_core-0.1.0-cp312-abi3-win_amd64.whl
.venv\Scripts\python -m pytest -q
pip check
```
133 tests en verde en el `.venv` (antes: 1 falla con las versiones viejas). `pip check` global: "No broken requirements found".

## Evidencia ISO / ley
A.8.32 gestión de cambios y A.8.9 gestión de la configuración: lo que corre en la demo es exactamente lo que probó el CI.

## Para el pitch / Q&A
No aplica.

## Pendiente
Cada laptop: crear el `.venv` e instalar (WORKPLAN, "Arrancar"). Las sesiones de agente en el escritorio deben usar `.venv\Scripts\python`.
