# Notas del equipo

Cada persona tiene su carpeta. Ahí va **todo lo que hizo**, en notas cortas que escribe su agente (Claude Code, Codex, Cursor…) mientras trabaja. Al final, `python doc/team/combinar.py` las junta en `doc/COMPILADO.md` para armar la documentación final, el reporte y el Q&A.

| Carpeta | Persona | Área | GitHub |
|---|---|---|---|
| [`santiago/`](santiago/) | Santiago Saldaña Subías | DS1, crypto + Rust (`arco_core`) | @SantiagoSaldanaS |
| [`alondra/`](alondra/) | Alondra Lizeth Landín Vega | Protocolo: nodos, registro, schemas | @lizlandin |
| [`perea/`](perea/) | Diego Perea León | DS3, auditoría, evidencia, pitch | @Perea094 |
| [`pasaye/`](pasaye/) | Diego Alberto Pasaye González | Robótica / sistemas: PKI, mTLS, ataques | @shapelessrodent |
| [`felipe/`](felipe/) | Felipe Pacheco Zamorano | UI y web (`web/`) | @FelipeJackFox |

## Reglas

- **Una nota por tarea o PR**, en tu carpeta: `AAAA-MM-DD-HHMM-tema.md` (hora local, 24 h). Ejemplo: `2026-11-27-1730-sobre-x25519.md`.
- Se escribe **mientras se trabaja**, no al final. Si la tarea cambia, se actualiza la misma nota.
- Formato: [`_plantilla.md`](_plantilla.md). Español, corto, hechos y comandos; nada de relleno.
- **Nunca:** llaves, contraseñas, tokens, `.env`, CURPs o datos reales. Solo datos sintéticos.
- Cada quien escribe solo en su carpeta.
- El CI avisa (sin bloquear) si un PR cambia código y no trae nota en `doc/team/`.

## Juntar todo

```powershell
python doc/team/combinar.py
```

Genera `doc/COMPILADO.md` con una línea de tiempo de todo el equipo y las notas completas por persona.
