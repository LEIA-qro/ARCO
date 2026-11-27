# CI: la alarma de push directo pasa a su propio workflow

- **Persona:** Felipe Pacheco Zamorano (agente: Claude Code)
- **Fecha:** 2026-11-27 17:45
- **Issue / PR:** sin issue; sigue al PR #42

## Qué cambió
- El job `direct-push-alarm` salió de `.github/workflows/ci.yml` y ahora vive en `.github/workflows/direct-push-alarm.yml`, sin `concurrency`.
- La condición es más estricta: el commit debe ser el `merge_commit_sha` de un PR ya mergeado a `main`. Antes bastaba con que el commit "perteneciera" a cualquier PR.

## Por qué
Dos validadores revisaron el PR #42 y encontraron:
- `ci.yml` usa `cancel-in-progress`. Con los reintentos, una alarma real tarda ~1 min; si en ese minuto llegaba otro merge, el run se cancelaba y la alarma nunca salía. En `main`, 6 de 26 intervalos entre pushes fueron de 60 s o menos.
- `commits/{sha}/pulls` también devuelve PRs abiertos o cabezas de rama: empujar directo a `main` la cabeza de un PR sin mergear pasaba como "OK". Esto ya existía antes del #42.

## Cómo lo probé
Script del job extraído del YAML y corrido en local con `bash -e` contra la API real:
```
26984f5 (merge de #44)            → OK: merge commit of a merged PR (commits/pulls, attempt 1)
31be549 (cabeza de rama del #42)  → ::error:: (antes pasaba como OK)
```
YAML de los dos workflows parsea; `ci.yml` conserva guard, lint-test, rust-core, team-notes y web-build.

## Pendiente
- El job real solo corre tras un merge a `main`: el merge de este PR es la primera prueba.
- Solo se revisa la punta del push (`github.sha`); commits intermedios de un push múltiple no se revisan uno por uno. Un push directo de varios commits sí suena, porque su punta no es un merge de PR.
- Un fallo persistente de la API termina en alarma (falla segura); el mensaje pide relanzar el job antes de culpar a nadie.
