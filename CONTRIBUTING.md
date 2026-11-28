# Cómo contribuir

Este documento describe el flujo de Git y de los PRs. Cómo instalar, correr y probar el proyecto está en [documentation/operacion.md](documentation/operacion.md).

## Preparar el repo

```powershell
git clone https://github.com/LEIA-qro/ARCO.git
```
```powershell
cd ARCO
```
```powershell
git config core.hooksPath .githooks
```

El hook bloquea `git push` directo a `main`.

## Flujo

1. `git switch main` y `git pull`.
2. `git switch -c <área>/<tema>`. Por ejemplo: `crypto/sobre`, `protocol/politicas`, `audit/verificador`, `web/panel`, `pki/mtls`, `fix/replay-cache`, `docs/operacion`.
3. Commits chicos, y push de la rama con `git push -u origin HEAD`.
4. Abrir el PR (`gh pr create --fill`) y llenar la plantilla: qué cambia, por qué y cómo se probó.
5. Con el CI en verde, se hace **squash merge** (es la única opción habilitada) y la rama se borra sola.

Si el cambio contradice algo de [`documentation/`](documentation/) o del README, el mismo PR actualiza ese documento.

## Contratos

- **`common/schemas.py`** define los mensajes entre los nodos, la web y el hub. Un cambio ahí rompe a todos los componentes, así que el PR lo dice en su descripción y actualiza a la vez todo lo que lo usa (nodos, hub y `web/src/lib/arco/types.ts`).
- **`common/crypto.py` y `common/jws.py`** (`seal`, `open_`, `sign`, `verify`, `subject_commit`, `envelope_hash`) tienen la misma firma en Python y en Rust (`arco_core`). Si cambia una, cambian las dos, con sus pruebas de interoperabilidad.
- **Solo datos sintéticos** (CURPs que empiezan con `XX`), y nunca llaves, contraseñas, semillas TOTP ni `.env` en el repo, en los issues o en los PRs.

## Qué revisa el CI

- Que no haya llaves privadas, `.env`, bases SQLite, `wheelhouse/` ni zips de evidencia en el repo (lo bloquea).
- Errores de sintaxis o imports rotos (ruff, solo errores graves).
- Pruebas de Python (`pytest`), del núcleo en Rust (`cargo test` e interoperabilidad) y de la web (tipos, pruebas y build).
- Un push directo a `main` pone el CI en rojo con el nombre de quien lo hizo.

En cada merge a `main`, el CI compila la web y la publica en la rama `web-build`, de donde la baja `run_all.py`.
