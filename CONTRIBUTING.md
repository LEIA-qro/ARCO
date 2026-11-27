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
5. CI en verde + **1 aprobación** de alguien más.
6. **Squash merge** (es la única opción habilitada). La rama se borra sola.

**Revisión:** quien recibe un PR lo revisa en **≤ 15 min** o avisa que no puede. Un PR abierto 1 hora bloquea a alguien.

## Quién revisa qué

| Área | Rutas | Revisa |
|---|---|---|
| Crypto | `common/crypto.py`, `common/jws.py` | DS1 |
| Protocolo, policy, schemas | `node/`, `registry/`, `common/schemas.py` | DS2 |
| Auditoría, evidencia, verifier | `common/audit.py`, `verify.py`, `evidence/` | DS3 |
| Hub y UI | `hub/`, `ui/` | CS |
| PKI, red, ataques, scripts | `pki/`, `attacks/`, `run_all.ps1`, `docker-compose.yml` | Robótica |

**Schemas congelados:** cualquier cambio a `common/schemas.py` necesita aprobación de DS2 y aviso en el chat del equipo antes del merge.

## Qué bloquea el CI

- Llaves privadas, `.env`, bases SQLite, `wheelhouse/` o zips de evidencia en el repo
- Errores de sintaxis o imports rotos (ruff, solo errores graves)
- Tests que fallan (`pytest`)
- Un push directo a `main` pone el CI en **rojo** con el nombre de quien lo hizo

> GitHub no permite protección de ramas en repos privados del plan gratuito. Las reglas se cumplen con el hook, el CI y acuerdo del equipo. Todos somos admin: no usen eso para saltarse el flujo.

## Feature freeze (T+18, ~08:00 sábado)

- Solo ramas `fix/`.
- Cada fix necesita **2 aprobaciones**, una de ellas de quien da la demo.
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
3. Revisen en pareja frente a la pantalla y hagan merge local.
4. Cuando regrese la red, la laptop de integración sube `main` y las ramas se cierran con PRs.
