# Estado de los issues antes del freeze

- **Persona:** Santiago Saldaña Subías (@SantiagoSaldanaS)
- **Fecha:** 2026-11-28 00:50, Querétaro.
- **Issue / PR:** todos los abiertos; revisados contra `main` @ c8de4de.
- **Archivos:** `WORKPLAN.md`.

## Qué cambió
- En GitHub: #24 y #25 cerrados como completados, con la evidencia en el comentario. Nueva etiqueta `post-entrega` en #26 y #76. Comentario de estado en #19, #23, #91, #93, #94, #95, #102 y #113.
- `WORKPLAN.md`: nueva sección "Antes del freeze" con lo que falta y quién, tareas al día (#24, #25, #97, #113, #91) y nueva sección "Después de la entrega".

## Decisiones
- Un issue solo se cierra si su descripción está cumplida en `main`. Lo parcial queda abierto, con la lista de lo hecho (✅) y lo que falta (⏳).
- Lo que no entra antes de las 08:00 no se cierra: lleva `post-entrega`, para que en el pitch se diga como "en producción".

## Cómo se probó
Revisión del código para cada punto (rutas y líneas en cada comentario). Conteo aproximado del guion: ~540 palabras en las líneas habladas de `doc/pitch.md`.

## Actualización 01:30
- #123 (KEY-01 y UNS-02) y #114/#125 (CAPTCHA) ya están en `main`. Están marcados así en `WORKPLAN.md`.
- La suite de #113 sigue solo en `rob/crypto-bypass-113`, sin PR. Dos de sus pruebas dan KEY-01 y UNS-02 por vulnerables: hay que invertirlas antes del PR.

## Pendiente
Lo de la sección "Antes del freeze" de `WORKPLAN.md`.
