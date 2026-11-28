# Pitch: ficha técnica «Cómo está hecho» después del cierre, fuera de los 3:00

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 07:10
- **Issue / PR:** — / sin PR (rama `cs/pitch-ficha`)
- **Archivos:** `web/src/components/pitch/escenas/ficha/` (ficha-a.tsx, logos.ts, index.ts), `web/scripts/pitch-logos.mjs`, `tipos.ts`, `registro.ts`, `catalogo.json`, `doc/design/pitch/ideas/escenas.json`, `presentacion/` (secuencia, control, presentacion, presentador y sus pruebas), `web/package.json`

## Qué cambió
- Escena nueva `ficha-a` (momento `ficha`): arquitectura (SEJUVE pregunta → conector → Registro Civil, que lee su sistema en solo lectura y responde sí/no firmado; bitácora en los dos lados; hub de la demo con líneas punteadas) y stack con logos, más la criptografía en texto corto.
- En `/pitch/` es un anexo: clic tras el último beat del cierre → ficha; ← → cierre con el QR. `?auto=1` y Fin se quedan en el cierre; el plan y el reloj no la cuentan; la vista de presentador la marca «anexo» con la nota «Preguntas: cómo está hecho».

## Decisiones
- Momento `ficha` en `MOMENTOS_PITCH` sin elegida: la secuencia cronometrada no cambia; `ANEXO`/`RECORRIDO` en `secuencia.ts` la encadenan. El laboratorio la abre suelta (`?escena=ficha-a`).
- Correcciones contra el código: Ed25519 firma pregunta Y respuesta (no solo respuesta); la bitácora es SHA-256 encadenado y además cada entrada va firmada; se agregó mTLS entre nodos (`node/peers.py`); TOTP va con contraseña Argon2; el hub sirve la web, pasa la API de SEJUVE a su nodo y retransmite eventos (solo metadatos): no decide ni consulta. Rust (`arco_core`) cubre sobre y JWS; si el wheel no está, `common/native.py` usa Python.
- Despliegue: «EC2 con Docker y Caddy» sale de `common/relay.py`, `doc/qa/captcha-modelo-amenaza.md` y la nota del 27-nov; `infra/` no está en el repo.
- No hay LICENSE en la raíz: no se dice «software libre». Ni «sin nube» ni cifras.
- Logos de `simple-icons@16.37.0` (devDependency exacta: el script la necesita para regenerar): Rust, Python, FastAPI, Next.js, React, Docker, Caddy. AWS no está en simple-icons: va como palabra.
- Se rehízo la rama sobre `origin/main` (tras el PR #150, que entró aplastado) con cherry-pick de los dos commits; los conflictos de `control.ts` y `presentador.tsx` se resolvieron tomando main y reaplicando el anexo.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # 54 archivos, 470 pruebas, build ok
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3387
node <scratchpad>/pitch/foto-escena.mjs 3387 ficha-a 5 … (1920, 1366, tema claro, zonas, reducido, entrada t=1.2)
node <scratchpad>/pitch/ficha/flujo.mjs 3387 29162            # cierre → ficha → cierre, Fin, presentador, ?auto=1
```
Todo en verde, sin errores de consola ni de CSP. `control.test.ts` tiene dos pruebas nuevas (anexo y automático); la del automático falla si se quita el tope.

## Evidencia ISO / ley
No aplica (presentación).

## Para el pitch / Q&A
«Cada dependencia corre su propio nodo en solo lectura; la pregunta y el sí/no van firmados con Ed25519 dentro de un sobre post-cuántico, y las dos lo anotan en su bitácora encadenada.»

## Pendiente
- El puerto 3389 lo ocupaba el servidor del worktree `cierre-robusto`; esta ficha se sirvió en 3387.
- No se verificó qué corre hoy en el EC2 (si tiene el wheel de `arco_core`).
- Ensayar con el clicker real el clic de cierre → ficha.
