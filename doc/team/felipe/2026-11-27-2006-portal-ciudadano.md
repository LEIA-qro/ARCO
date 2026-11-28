# Portal ciudadano /mis-datos/ (Lote D): quién consultó tus datos

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:06
- **Issue / PR:** #26 (endpoint pendiente) / sin PR (rama local `cs/ui-ciudadano`)
- **Archivos:** `web/src/app/mis-datos/{layout,page}.tsx`, `web/src/components/mis-datos/*`, `web/src/lib/rastreador/*`

## Qué cambió
Nueva superficie `/mis-datos/`, fuera del panel: la persona escribe su CURP y el folio de su solicitud y ve
qué dependencia preguntó, a quién, cuándo, para qué trámite, con qué fundamento y qué se respondió
("respondió sí o no" o "se bloqueó"). Detalle en pantalla propia con tres acciones ARCO (no reconozco,
corregir un dato, pedir aclaración). Datos simulados con rótulo de demostración: el endpoint (#26) no existe.

## Decisiones
- Pasos en estado de React, sin rutas ni historial. La CURP completa se descarta al llegar la respuesta; solo queda `XX····A1`.
- Se borra todo con Salir, con `pagehide` (bfcache) y tras 10 min sin uso. Nada en localStorage/sessionStorage/URL.
- CURP desconocida y folio equivocado dan el mismo mensaje (no revela si la CURP existe).
- `simulado.ts` guarda registros con forma de bitácora (`tx_id`, `officer_ref`, `subject_pseudonym`) y `proyectar()` los reduce; la prueba verifica que nada de eso sale.
- Contactos de las unidades de transparencia en `contactos.ts` con `contacto: null` → "Dato de contacto pendiente". No se inventó ninguno.
- No dependo del Lote 0: el rótulo es `RotuloDemo` propio (no `<Desfase>`), `maskCurp` viene de `components/panel/lib/curp.ts` (solo lectura) y el fundamento se escribió en palabras a partir de `legal_basis` de `config/global_config.yaml`.
- `lib/rastreador` usa imports relativos: vitest no tiene alias `@/` y no quise agregar config compartida.
- Tuteo, como el acceso. Sin barra lateral, ⌘K, tablas, filtros ni gráficas.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -m http.server 3313 --bind 127.0.0.1   # dentro de web/out
```
Resultado: tsc limpio, 83 pruebas (13 nuevas en `lib/rastreador/simulado.test.ts`), build con `/mis-datos`.
40 capturas CDP (10 estados × 390×844 y 1366×768 × claro/oscuro): sin scroll horizontal, sin jerga en pantalla, sin errores de consola.
Estados de revisión: `/mis-datos/?ver=consultas|bloqueo|vacio|detalle|incorrecta|error|cargando|salida|expiro` (no llevan CURP).

## Evidencia ISO / ley
LPDPPSO Qro: derecho de acceso del titular a saber quién trató sus datos y con qué fundamento (arts. 16, 63, 64 citados en la póliza). Minimización: no se muestra el valor sí/no (A19).

## Para el pitch / Q&A
"Cualquier persona puede ver quién preguntó por sus datos, para qué y con qué ley, sin que ARCO guarde su CURP. Y ve que la respuesta fue un sí o un no, nunca su acta."

## Pendiente
- Endpoint real `POST /api/rastreador` (#26) con seudónimo por nodo; cambiar `cliente.ts`.
- CAPTCHA autoalojado (C32) antes de consultar en producción.
- Teléfonos/correos reales de cada unidad de transparencia.
- Al fusionar con el Lote 0: cambiar `RotuloDemo` por `<Desfase id="rastreador-simulado">` y `maskCurp` por `lib/curp.ts`.
- Al volver de un detalle, el foco va al título y no a la fila abierta.
