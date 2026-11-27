# La alarma de push directo a main ya no da falsos positivos

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 17:19
- **Issue / PR:** sin issue / pendiente (rama `fix/ci-alarma-push-directo`, sin push)
- **Archivos:** `.github/workflows/ci.yml` (solo el job `direct-push-alarm`)

## Qué cambió
El job "Direct push to main alarm" preguntaba una sola vez a `commits/{sha}/pulls` y fallaba si venía vacío. Ahora hace hasta 6 intentos (10 s entre cada uno, ~50 s máximo) y en cada intento usa dos señales: `commits/{sha}/pulls` y la lista de PRs cerrados buscando uno mergeado cuyo `merge_commit_sha` sea el commit. Solo da la alarma si ninguna lo encuentra en todos los intentos.

## Causa raíz (confirmada con los logs)
Carrera de indexado: GitHub tarda unos segundos en asociar el commit de merge con su PR. Tiempo entre `mergedAt` del PR y la llamada del job:

| PR | commit | segundos tras el merge | resultado |
|---|---|---|---|
| #5 | 090daf2 | 6.6 | falló |
| #27 | e3d9f5b | 7.5 | falló |
| #37 | 7447a17 | 6.8 | falló |
| #39 | b614d1d | 6.4 | falló |
| #38 | b4b4665 | 8.4 | pasó |

Hoy el mismo endpoint devuelve el PR correcto para los cuatro que fallaron, así que fueron 4 falsas alarmas, no solo 2. No se pudo reproducir la carrera en vivo (habría que mergear algo).

## Decisiones
- Reintentos + segunda señal en vez de solo esperar: `merge_commit_sha` sale del registro del PR, no del índice commit→PR que es el que llega tarde.
- No se usa el "(#N)" del mensaje del commit: se falsifica escribiéndolo a mano.
- No se usa la API de búsqueda: también es un índice que llega tarde.
- Un error de la API cuenta como "no encontrado" y se reintenta; si persiste, el job falla (prefiere alarma de más que de menos).
- `repository`, `sha` y `actor` pasan por `env` en vez de interpolarse en el script.

## Cómo se probó
```
ruby -ryaml -e 'd=YAML.load_file(".github/workflows/ci.yml"); puts d["jobs"].keys.inspect'
# extraer el run del job a alarm.sh, luego:
bash -n alarm.sh
REPO=LEIA-qro/hackaton-cripto-2026 ACTOR=prueba-local SHA=<sha> bash -e alarm.sh
```
- YAML parsea, 5 jobs intactos. `actionlint` y `shellcheck` no están instalados; no se corrieron.
- b614d1d, 7447a17, b4b4665: "OK: commit belongs to a PR", exit 0 al primer intento.
- c06693f (commit inicial, sin PR): 6 intentos, 59.6 s, "::error::... pushed to main without a PR", exit 1.
- Segunda señal sola: 1 para b614d1d y 7447a17, 0 para c06693f.
- Repo inexistente (404 en ambas llamadas): no aborta a medias, termina en alarma.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- El job real solo corre en GitHub tras un merge a main: falta ver el primer merge después de este cambio (el propio PR de este arreglo sirve de prueba).
- Los 4 runs rojos viejos se quedan rojos; no se relanzaron.
- `concurrency: cancel-in-progress` puede cancelar la alarma si llega otro push a main en menos de ~50 s (ya pasaba; ahora la ventana es más larga solo cuando no hay PR). Decidir si el job sale del grupo de concurrencia.
- La segunda señal mira los 50 PRs cerrados más recientes; de sobra para un merge de hace segundos.
