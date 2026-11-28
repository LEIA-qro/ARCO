# Instrucciones para agentes (Claude Code, Codex, Cursor, Gemini…)

Proyecto **ARCO**, Hackathon Querétaro Digital 2026. Lee primero el [README](README.md) y luego el documento de [`documentation/`](documentation/) que toque tu tarea: [arquitectura](documentation/arquitectura.md), [seguridad](documentation/seguridad.md), [cumplimiento](documentation/cumplimiento.md) u [operación](documentation/operacion.md). El flujo de Git está en [CONTRIBUTING.md](CONTRIBUTING.md). La web tiene sus propias reglas en [web/STACK.md](web/STACK.md) y [web/AGENTS.md](web/AGENTS.md).

## 1. Documenta en el PR

Cada PR explica en su descripción qué cambió, por qué y cómo se probó (el comando exacto y su resultado), con la plantilla de `.github/pull_request_template.md`. Si el cambio contradice algo de `documentation/` o del README, actualiza ese documento en el mismo PR. Nunca escribas llaves, tokens, contraseñas, semillas TOTP, `.env`, CURPs ni datos reales en el código, los documentos, los issues o los PRs.

Las notas por persona del hackathon, el plan de trabajo, el documento de diseño original, la investigación del pitch y los borradores ya no están en `main`. Se conservan en la rama [`archivo`](https://github.com/LEIA-qro/ARCO/tree/archivo), y ahí apuntan las referencias a `BLUEPRINT` y las rutas `archivo:doc/…` de los comentarios del código (`git show archivo:doc/…`). No vuelvas a crear `doc/`: la documentación vive en `documentation/` y el registro de cada cambio es la descripción de su PR.

## 2. Reglas del repo

- **Una rama por issue** (`<rol>/<tema>`), nunca push directo a `main`. En el PR pon `Closes #N` y llena la plantilla.
- **Merge en cuanto el CI esté en verde.** No hace falta aprobación.
- **No cambies `common/schemas.py` ni la firma de las funciones de `common/crypto.py` y `common/jws.py`** (`seal`, `open_`, `sign`, `verify`…) sin explicarlo en el PR (ver "Contratos" en CONTRIBUTING.md).
- **Todo funciona sin internet:** nada de CDN, fuentes remotas ni servicios en la nube. Solo datos sintéticos (CURPs que empiezan con `XX`).
- **Solo dependencias estatales:** SEJUVE, Registro Civil, CEA, Secretaría de Finanzas. Ni INE, ni CFE, ni blockchain.
- **Usa el entorno `.venv` del repo**, no el Python global: `requirements.txt` fija las versiones del CI y en el global pueden chocar con otros programas. Si no existe: `py -3.12 -m venv .venv` y `.venv\Scripts\python -m pip install -r requirements.txt`.
- Antes del PR, corre `.venv\Scripts\python -m pytest -q`. Si tocaste Python, revisa también `.venv\Scripts\python -m ruff check --select E9,F63,F7,F82,F401,F811 .` (ruff no está en `requirements.txt`: se instala aparte con `.venv\Scripts\python -m pip install ruff`, como en el CI).
- La demo debe seguir corriendo en local, sin internet, con `.venv\Scripts\python run_all.py` (hub en http://127.0.0.1:8787).
