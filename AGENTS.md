# Instrucciones para agentes (Claude Code, Codex, Cursor, Gemini…)

Proyecto **ARCO**, Hackathon Querétaro Digital 2026. Lee primero el [README](README.md) y luego el documento de [`doc/`](doc/) que toque tu tarea: [arquitectura](doc/arquitectura.md), [seguridad](doc/seguridad.md), [cumplimiento](doc/cumplimiento.md) u [operación](doc/operacion.md). El flujo de Git está en [CONTRIBUTING.md](CONTRIBUTING.md). La web tiene sus propias reglas en [web/STACK.md](web/STACK.md) y [web/AGENTS.md](web/AGENTS.md).

## 1. Documenta en el PR

Cada PR explica en su descripción qué cambió, por qué y cómo se probó (el comando exacto y su resultado), con la plantilla de `.github/pull_request_template.md`. Si el cambio contradice algo de `doc/` o del README, actualiza ese documento en el mismo PR. Nunca escribas llaves, tokens, contraseñas, semillas TOTP, `.env`, CURPs ni datos reales en el código, los documentos, los issues o los PRs.

Las notas por persona que se escribieron durante el hackathon (`doc/team/`), el plan de trabajo y el documento de diseño original ya no están en `main`. Se conservan en la etiqueta [`archivo-2026-11-28`](https://github.com/LEIA-qro/hackaton-cripto-2026/tree/archivo-2026-11-28), y ahí apuntan las referencias a `BLUEPRINT` que quedan en los comentarios del código.

## 2. Reglas del repo

- **Una rama por issue** (`<rol>/<tema>`), nunca push directo a `main`. En el PR pon `Closes #N` y llena la plantilla.
- **Merge en cuanto el CI esté en verde.** No hace falta aprobación.
- **No cambies `common/schemas.py` ni la firma de las funciones de `common/crypto.py` y `common/jws.py`** (`seal`, `open_`, `sign`, `verify`…) sin avisar a su dueño (tabla de dueños en CONTRIBUTING.md).
- **Todo funciona sin internet:** nada de CDN, fuentes remotas ni servicios en la nube. Solo datos sintéticos (CURPs que empiezan con `XX`).
- **Solo dependencias estatales:** SEJUVE, Registro Civil, CEA, Secretaría de Finanzas. Ni INE, ni CFE, ni blockchain.
- **Usa el entorno `.venv` del repo**, no el Python global: `requirements.txt` fija las versiones del CI y en el global pueden chocar con otros programas. Si no existe: `py -3.12 -m venv .venv` y `.venv\Scripts\python -m pip install -r requirements.txt`.
- Antes del PR, corre `.venv\Scripts\python -m pytest -q`. Si tocaste Python, revisa también `.venv\Scripts\python -m ruff check --select E9,F63,F7,F82,F401,F811 .`
- La demo debe correr en las laptops con `.venv\Scripts\python run_all.py` (hub en http://127.0.0.1:8787).
