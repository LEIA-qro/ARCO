# Correcciones a la guía de Q&A de política, legal y seudónimos

- **Persona:** Felipe Pacheco Zamorano (con Claude Code)
- **Fecha:** 2026-11-27 17:35
- **Issue / PR:** sin issue / sin PR (commit local en `doc/qa-correcciones`, sin push)
- **Archivos:** `doc/qa/politica-legal-seudonimos.md`

## Qué cambió
Solo documentación. Dos revisiones contra el código encontraron respuestas habladas ("Di…") que eran falsas en `main`. Se corrigieron y ahora el "Di" describe solo lo que corre hoy (`main` en `26984f5`); lo que es diseño va en futuro. La guía abre con una sección nueva, "Lo que NO debes decir", con seis trampas y su frase segura.

## Decisiones
- Cada corrección se comprobó en el código antes de escribirla. Todas las de los revisores se confirmaron; ninguna se descartó.
- Tres respuestas eran falsas: la CEA no firmó la política de la demo (pregunta 5), las bitácoras sí se unen por `tx_id` sin llave (13) y nada detecta hoy un borrado porque no existe el verificador de #17 (17).
- Precisiones en las preguntas 2, 3, 4, 6, 8, 9, 11, 15, 16 y 18, en D1, D3, D5, D6, D7 y D9, y en H6, H8 y H10.
- Tres discrepancias nuevas: D14 (el custodio no limita consultas), D15 (el BLUEPRINT dice que no se pueden cruzar bitácoras) y D16 (las dos consultas de un trámite no se ligan en la bitácora de SEJUVE).
- Referencias de línea actualizadas a `main` de hoy: `hub/app.py:76-99`, `common/jws.py:66-74`, `86-88` y `31-53`, `common/crypto.py:22`.
- Se ajustó también la tabla de frases: "cualquier alteración se detecta" y "apoya Acceso y Rectificación" se dicen como diseño mientras no entren #17 y #26.
- No se tocó código ni `BLUEPRINT.md`. La guía creció de unas 4,300 a unas 5,500 palabras; ya no se lee en 10 minutos, por eso la sección inicial.

## Cómo se probó
```
grep -rn "FOLIO_SUBJECT_MISMATCH" . -I --exclude-dir=.git
grep -rn "rate_limiter\|folio" node/*.py
ls verify.py evidence attacks
git diff --stat b614d1d origin/main
```
`FOLIO_SUBJECT_MISMATCH` solo aparece en `common/schemas.py`, `node/alerts.py`, `doc/rate-limit.md` y un test que lo simula. El limitador solo se usa en `node/app.py:219` (API local). El folio no se escribe en ninguna bitácora. No existen `verify.py`, `evidence/` ni `attacks/`. Se leyeron completos `node/app.py`, `node/client.py`, `node/peers.py`, `common/audit.py`, `common/jws.py`, `hub/app.py`, `registry/trust.py`, `registry/sign_config.py` y `config/trust_roots.json`. No se corrió `pytest`: no cambió código.

## Evidencia ISO / ley
No aplica (no cambia el sistema).

## Para el pitch / Q&A
"El seudónimo no sirve para cruzar personas entre dependencias; las consultas sí se concilian una a una por su identificador, a propósito."

## Pendiente
- Perea: #17 (verificador y conciliación). Hasta que entre, la frase del pitch sobre detectar el borrado va en futuro.
- Alondra: el custodio no limita consultas (D14) y la bitácora no guarda el folio (D16); decidir si se arregla o se ajusta el BLUEPRINT.
- Alondra: `/api/verify` no atrapa el error de un custodio caído y se pierde la respuesta del otro (pregunta 6).
- Quien edite el BLUEPRINT: fila 3 ("joins are impossible", D15) y fila 18 (la CEA "co-firma", D1).
- Pasaye / Alondra: `WORKPLAN.md:68` y `doc/registry.md:62-63, 76` siguen diciendo que no hay mTLS ni firmas reales (D9).
- Felipe: recortar la guía si se quiere volver a los 10 minutos de lectura.
