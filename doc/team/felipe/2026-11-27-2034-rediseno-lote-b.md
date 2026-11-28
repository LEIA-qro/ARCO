# Rediseño del panel, Lote B: gobierno de datos (DPO, firmante, auditor)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:34
- **Issue / PR:** — / — (rama `cs/ui-lote-b`, sin PR)
- **Archivos:** `web/src/components/panel/{bitacora,integridad,evidencia,incidentes,politicas}/*`, `web/src/components/panel/bitacora/nodo-vista.tsx` (nuevo), `web/src/app/auditoria/{layout,page}.tsx`, `web/src/components/auditoria/auditoria-view.tsx`, `web/src/lib/auditoria/{unzip,cadena}.ts` + tests

## Qué cambió
- Bitácora, Integridad y Evidencia son del nodo de la sesión (`sesion.dependencia`), ya no de SEJUVE fijo. Ciberseguridad (alcance red) elige nodo con pestañas; con hub siempre SEJUVE.
- Fuera el panel de controles ISO de Bitácora y Evidencia, la cinta y la barra cronometrada de Integridad (quedan solo en el escenario, `compact`), la lista previa de archivos y los archivos inventados del zip (`access_review.csv`, `soa_extract.html`). `policy_snapshot.yaml` se serializa de `CONFIG_FIRMADA`.
- Incidentes: tres variantes por el veredicto de la ruta (DPO su nodo con ficha, "Cerrar con nota" y "Ver en la bitácora"; Admin solo técnicos con su rótulo; Ciberseguridad los 4 nodos). Se borró la prop `technical`.
- Políticas: todo de `CONFIG_FIRMADA`/`QUORUM`. DPO ve las de su dependencia (Finanzas: "no tiene políticas firmadas"); el firmante ve todas con su firma resaltada, "Firmar" deshabilitado, rótulo `firma-offline` y comando copiable.
- `/auditoria` nueva, sin el shell: cargar el zip, SHA-256 del zip y de cada archivo, comparación con el SHA-256 dado, encadenado de cada bitácora y último punto de control. Lee el zip de la web y el de `evidence/export.py` (deflate).

## Decisiones
- `useIntegrity(node, { ritmo })` y `useEvidence({ node, ritmo })`: sin argumentos se portan igual que antes (lo usa el escenario); la vista de trabajo pasa `ritmo: false` y corre directo. Los controladores ganan `node`, `checkedAt` y `chain` (solo se agregan campos).
- Conciliación para nodos distintos de SEJUVE con `conciliar(node)` en `integrity.tsx`: `reconcile()` de `ledger.ts` está congelado y solo mira SEJUVE.
- `chainChecks` solo registra revisiones de SEJUVE: la partitura marca rupturas de SEJUVE y no sabe de qué nodo es cada revisión.
- "Restaurar la base de demo" solo aparece tras una ruptura en la simulación y vuelve a revisar.
- La firma cubre la configuración completa, así que "Firmar" va una vez arriba, no por política. "2 de 3" va por política (el quórum es por par).
- En el auditor, si la cadena encadena pero el punto de control ya no está en la bitácora (se borró la última entrada), el veredicto es "Ruptura en seq N" con N = la entrada que falta, igual que el testigo del panel.
- `IsoControlList` sigue en `evidence.tsx` (marcada `@deprecated`) porque el escenario todavía la importa; se borra cuando el Lote C quite D33.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 187 tests (14 nuevos en `lib/auditoria`: ida y vuelta con `makeZip`, deflate como el de export.py, zip truncado, cadena íntegra, borrado en medio, hash reescrito, truncado detectado por el punto de control, formato de export.py). Build estático en verde.

Servido `web/out` en :3332 y capturado con CDP (Brave sin ventana) a 1366×768, 1920×1080 y `/auditoria` a 390×844, claro y oscuro. Ida y vuelta real en el navegador: `/panel/evidencia` genera el zip → `/auditoria` lo carga → "Íntegra: seq 1–34"; tras `/panel/integridad?estado=alterada` → "Ruptura en seq 31" (falta la 30). `/auditoria?rol=dpo` muestra "Esta vista es de Auditor".

No se corrió `pytest -q` (no hay entorno de Python en esta máquina); el lote no toca Python.

## Evidencia ISO / ley
A.8.15 (registro) y A.5.33 (protección de registros): el auditor comprueba el encadenado y el punto de control de un paquete sin red y sin ver el contenido de las filas. LPDPPSO-Qro art. 33: incidentes por nodo con cierre anotado.

## Para el pitch / Q&A
"El auditor carga el zip en su navegador, sin red: ve el SHA-256, si la cadena está íntegra y en qué seq se rompió. No ve ningún dato de las filas, solo seq y hashes."

## Pendiente
- Fuera del lote (shell congelado): el contador del menú de Incidentes del DPO cuenta las alertas de todos los nodos, mientras la vista solo muestra las de su dependencia (`pendientesDe` en `panel-shell.tsx`).
- `TxScore` (Lote C) se corta a la derecha dentro de la ficha de la bitácora (hoja de `sm:max-w-xl`).
- Lote C: al quitar `IsoControlList` de `demo-stage.tsx`, borrarla de `evidence.tsx`.
- Con hub no se probó en esta rama (bitácora real, `proxy-sejuve`, `testigo-api`): necesita login real.
