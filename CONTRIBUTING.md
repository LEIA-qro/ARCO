# Cómo trabajamos (PRs)

Plan completo en [BLUEPRINT.md](BLUEPRINT.md). Esto es solo el flujo de Git.

## Setup (una vez por laptop)

```powershell
git clone https://github.com/LEIA-qro/hackaton-cripto-2026.git
cd hackaton-cripto-2026
git config core.hooksPath .githooks
```

El hook bloquea `git push` directo a `main`.

## Flujo

1. `git switch main; git pull`
2. `git switch -c <rol>/<tema>`. Ejemplos: `ds1/envelope`, `ds2/policy-deny`, `ds3/verifier`, `cs/hub-sse`, `rob/mtls`, `fix/replay-cache`.
3. Commits chicos. Push de la rama: `git push -u origin HEAD`
4. Abre el PR (`gh pr create --fill`) y llena la plantilla.
5. Con el CI en verde, **haz el merge tú mismo**. No hace falta aprobación de nadie.
6. **Squash merge** (es la única opción habilitada). La rama se borra sola.

## Dueños por área

Si tu PR toca el área de otra persona, avísale en el chat del equipo. Es para coordinar, no para pedir permiso.

| Área | Rutas | Dueño |
|---|---|---|
| Crypto | `common/crypto.py`, `common/jws.py` | DS1: Santiago Saldaña (@SantiagoSaldanaS) |
| Protocolo, policy, schemas | `node/`, `registry/`, `config/`, `common/schemas.py` | Protocolo: Alondra Landín (@lizlandin) |
| Auditoría, evidencia, verifier | `common/audit.py`, `verify.py`, `evidence/` | DS3: Diego Perea (@Perea094) |
| Hub y UI | `hub/`, `web/` | UI: Felipe Pacheco (@FelipeJackFox) |
| PKI, red, ataques, scripts | `pki/`, `attacks/`, `run_all.ps1`, `docker-compose.yml` | Robótica: Diego Pasaye (@shapelessrodent) |

**Schemas congelados:** antes de hacer merge de un cambio a `common/schemas.py`, avisa a Alondra y al equipo en el chat. Rompe el código de todos.

## Qué bloquea el CI

- Llaves privadas, `.env`, bases SQLite, `wheelhouse/` o zips de evidencia en el repo
- Errores de sintaxis o imports rotos (ruff, solo errores graves)
- Tests que fallan (`pytest`)
- Un push directo a `main` pone el CI en **rojo** con el nombre de quien lo hizo

> GitHub no permite protección de ramas en repos privados del plan gratuito. Las reglas se cumplen con el hook, el CI y acuerdo del equipo. Todos somos admin: no usen eso para saltarse el flujo.

## Feature freeze (T+18, ~08:00 sábado)

- Solo ramas `fix/`.
- Avisa a quien da la demo antes de hacer merge de cualquier fix.
- Nada de refactors, dependencias nuevas ni cambios de schema.

## Si se cae el Wi-Fi

GitHub deja de servir, el trabajo no se detiene:

1. Sigan haciendo commits locales en sus ramas.
2. Una laptop hace de "integración". Cada quien le pasa su rama por USB:
   ```powershell
   git bundle create ds1-envelope.bundle main..ds1/envelope
   ```
   y en la laptop de integración:
   ```powershell
   git fetch .\ds1-envelope.bundle ds1/envelope:ds1/envelope
   ```
3. Hagan merge local en la laptop de integración.
4. Cuando regrese la red, la laptop de integración sube `main` y las ramas se cierran con PRs.
