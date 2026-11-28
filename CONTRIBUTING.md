# Cómo trabajamos (PRs)

Esto es solo el flujo de Git. Cómo instalar y correr el proyecto está en [documentation/operacion.md](documentation/operacion.md).

## Setup (una vez por laptop)

```powershell
git clone https://github.com/LEIA-qro/hackaton-cripto-2026.git
cd hackaton-cripto-2026
git config core.hooksPath .githooks
```

El hook bloquea `git push` directo a `main`.

## Flujo

1. `git switch main; git pull`
2. `git switch -c <rol>/<tema>`. Ejemplos: `crypto/sobre`, `protocol/politicas`, `audit/verificador`, `cs/hub-sse`, `rob/mtls`, `fix/replay-cache`, `docs/readme`.
3. Commits chicos. Push de la rama: `git push -u origin HEAD`
4. Abre el PR (`gh pr create --fill`) y llena la plantilla.
5. Con el CI en verde, **haz el merge tú mismo**. No hace falta aprobación de nadie.
6. **Squash merge** (es la única opción habilitada). La rama se borra sola.

## Dueños por área

Si tu PR toca el área de otra persona, avísale en el chat del equipo. Es para coordinar, no para pedir permiso.

| Área | Rutas | Dueño |
|---|---|---|
| Criptografía | `common/crypto.py`, `common/jws.py`, `arco_core/`, `node/captcha.py` | Santiago Saldaña (@SantiagoSaldanaS) |
| Protocolo, políticas y contratos | `node/`, `registry/`, `config/`, `common/schemas.py` | Alondra Landín (@lizlandin) |
| Auditoría, evidencia y verificador | `common/audit.py`, `verify.py`, `evidence/` | Diego Perea (@Perea094) |
| Hub e interfaz | `hub/`, `web/` | Felipe Pacheco (@FelipeJackFox) |
| PKI, red, ataques y scripts | `pki/`, `attacks/`, `run_all.py` | Diego Pasaye (@shapelessrodent) |

**Contratos congelados:** antes de hacer merge de un cambio a `common/schemas.py`, avisa a Alondra y al equipo en el chat. Rompe el código de todos.

## Qué revisa el CI

- Llaves privadas, `.env`, bases SQLite, `wheelhouse/` o zips de evidencia en el repo (lo bloquea).
- Errores de sintaxis o imports rotos (ruff, solo errores graves).
- Pruebas de Python (`pytest`), del núcleo en Rust (`cargo test` e interoperabilidad) y de la web (tipos, pruebas y build).
- Un push directo a `main` pone el CI en **rojo** con el nombre de quien lo hizo.

En cada merge a `main`, el CI compila la web y la publica en la rama `web-build`, de donde la baja `run_all.py`.

> Las reglas se cumplen con el hook, el CI y acuerdo del equipo. Todos somos admin: no usen eso para saltarse el flujo.

## Si se cae el Wi-Fi

GitHub deja de servir, el trabajo no se detiene:

1. Sigan haciendo commits locales en sus ramas.
2. Una laptop hace de "integración". Cada quien le pasa su rama por USB:
   ```powershell
   git bundle create crypto-sobre.bundle main..crypto/sobre
   ```
   y en la laptop de integración:
   ```powershell
   git fetch .\crypto-sobre.bundle crypto/sobre:crypto/sobre
   ```
3. Hagan merge local en la laptop de integración.
4. Cuando regrese la red, la laptop de integración sube `main` y las ramas se cierran con PRs.
