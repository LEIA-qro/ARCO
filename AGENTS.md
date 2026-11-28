# Instrucciones para agentes (Claude Code, Codex, Cursor, Gemini…)

Proyecto **ARCO**, Hackathon Querétaro Digital 2026. Lee primero [WORKPLAN.md](WORKPLAN.md) (tareas, horario, qué es real y qué es stub), luego la parte de [BLUEPRINT.md](BLUEPRINT.md) que toque tu tarea y [CONTRIBUTING.md](CONTRIBUTING.md). La web tiene sus propias reglas en [web/STACK.md](web/STACK.md) y [web/AGENTS.md](web/AGENTS.md).

## 1. Documenta mientras trabajas (obligatorio)

Cada tarea o PR deja una nota en la carpeta de **la persona con la que trabajas**, dentro de [`doc/team/`](doc/team/README.md):

1. **Quién es:** corre `git config user.name` (o `gh api user --jq .login`) y busca a la persona en la tabla de abajo. Si no coincide nadie, pregúntale antes de escribir.
2. **Al empezar la tarea**, crea `doc/team/<carpeta>/AAAA-MM-DD-HHMM-tema.md` (hora local de Querétaro, 24 h) con el formato de [`doc/team/_plantilla.md`](doc/team/_plantilla.md).
3. **Mientras trabajas**, actualiza esa misma nota cada vez que tomes una decisión o pruebes algo: qué cambió, por qué, el comando exacto y su resultado.
4. **Antes del commit o del PR**, deja la nota completa (incluido "Pendiente") y súbela **en el mismo PR** que el código.

Reglas de la nota: en español, corta, hechos y comandos. Nunca llaves, tokens, contraseñas, `.env`, CURPs ni datos reales. Escribe solo en la carpeta de tu persona.

| Carpeta | Persona | `git user.name` / GitHub |
|---|---|---|
| `doc/team/santiago/` | Santiago Saldaña Subías | Santiago Saldaña Subías · @SantiagoSaldanaS |
| `doc/team/alondra/` | Alondra Lizeth Landín Vega | @lizlandin |
| `doc/team/perea/` | Diego Perea León | Perea · @Perea094 |
| `doc/team/pasaye/` | Diego Alberto Pasaye González | @shapelessrodent |
| `doc/team/felipe/` | Felipe Pacheco Zamorano | Felipe Pacheco Zamorano · @FelipeJackFox |

## 2. Reglas del repo

- **Una rama por issue** (`<rol>/<tema>`), nunca push directo a `main`. En el PR pon `Closes #N` y llena la plantilla.
- **Merge en cuanto el CI esté en verde.** No hace falta aprobación.
- **No cambies `common/schemas.py` ni la firma de las funciones stub** (`seal`, `open_`, `sign`, `verify`…) sin avisar a su dueño (tabla de dueños en CONTRIBUTING.md).
- **Todo funciona sin internet:** nada de CDN, fuentes remotas ni servicios en la nube. Solo datos sintéticos (CURPs que empiezan con `XX`).
- **Solo dependencias estatales:** SEJUVE, Registro Civil, CEA, Finanzas. Ni INE, ni CFE, ni blockchain.
- **Usa el entorno `.venv` del repo**, no el Python global: `requirements.txt` fija las versiones del CI y en el global pueden chocar con otros programas. Si no existe: `py -3.12 -m venv .venv` y `.venv\Scripts\python -m pip install -r requirements.txt`.
- Antes del PR, corre `.venv\Scripts\python -m pytest -q`. Si tocaste Python, revisa también `ruff check --select E9,F63,F7,F82,F401,F811 .`
- La demo debe correr en las laptops con `.venv\Scripts\python run_all.py` (hub en http://127.0.0.1:8787).
