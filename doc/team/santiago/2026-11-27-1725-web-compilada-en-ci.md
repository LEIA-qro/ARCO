# La web compilada llega a las laptops sin Node

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 17:25
- **Issue / PR:** — / (este PR)
- **Archivos:** `.github/workflows/ci.yml`, `run_all.py`, `WORKPLAN.md`

## Qué cambió
En cada merge a `main`, el CI compila `web/` (Next.js, `output: "export"`) y publica `web/out/` en la rama `web-build`. Si `web/out/` no existe, `run_all.py` la baja con `git fetch` + `git archive`. `python run_all.py --web` fuerza la actualización.

## Decisiones
- Rama `web-build` y no un artifact de Actions ni un Release: el repo es privado y las laptops ya tienen credenciales de git; así no hace falta `gh` ni un token.
- `git archive` a zip y se extrae con Python, sin `--work-tree checkout`, para no ensuciar el índice del repo.
- Si `web/out/` ya existe, no se toca, así Felipe sigue usando su build local.

## Cómo se probó
```
pytest -q
ruff check --select E9,F63,F7,F82,F401,F811 .
```
24 tests en verde, YAML del CI válido. Sin red o sin la rama, `run_all.py` avisa y arranca igual. La descarga real se prueba en cuanto el CI cree la rama.

## Evidencia ISO / ley
A.8.32 gestión de cambios: la web que se presenta sale de un build del CI sobre `main`, no de la máquina de alguien.

## Para el pitch / Q&A
No aplica.

## Pendiente
Que la laptop de presentación corra `python run_all.py --web` con red antes del freeze, para quedarse con la última versión.
