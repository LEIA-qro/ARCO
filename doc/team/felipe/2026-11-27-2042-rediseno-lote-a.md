# Rediseño del panel, Lote A: Verificar y Mis trámites (operador), Equipo y Alertas (supervisor)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:42
- **Issue / PR:** — / — (rama `cs/ui-lote-a`, sin PR)
- **Archivos:** `web/src/components/panel/verificar/{verify-view,verify-page,use-verify,proposito}.ts(x)`, `verificar/{proposito,fallo-custodio}.test.ts`, `roles/operator-views.tsx`, `equipo/equipo-view.tsx`, `alertas/alertas-view.tsx`

## Qué cambió
- Verificar pregunta con el programa de la sesión (`sesion.purpose_codes`): uno se muestra por nombre, varios dan un selector, ninguno muestra "Tu cuenta no tiene programas asignados" y deshabilita el formulario.
- Fuera de Verificar: el fundamento con enlace muerto, "Lo que va a salir", el avance Sellada/Enviada/Firmada (y su temporizador), la nota "No trae la CURP…", la llave "v1" escrita a mano (ahora `CONFIG_FIRMADA.version`) y "Se avisó a tu supervisora". Sin resultado, el formulario va en una sola columna.
- Por custodio, el resultado dice qué salió, derivado de `subject_fields` de la política firmada: "Se envió solo la CURP, cifrada."
- Fallo del backend: un 500 o un corte deja cada custodio como "CEA no respondió." con Reintentar; los avisos ya no pintan códigos crudos (`CONFIG_EXPIRED`, `POLICY_NO_PURPOSE`, mensajes de error).
- Mis trámites filtra con `?folio=` (lo manda ⌘K) y lleva `<Desfase id="nota-local">`.
- Equipo carga la bitácora real con hub (`useHubAudit`), lleva `<Desfase id="supervisor-equipo">`, cuenta solo lo de hoy, toma la cuota de la política firmada y ya no muestra "En revisión documental".
- Alertas muestra las del nodo de la sesión (donde bloqueó o preguntó) con conteo en cada pestaña.

## Decisiones
- `VerifyController` gana `purpose` y `setPurpose`; arranca con el programa de SEJUVE para que el escenario (Lote C) siga igual sin tocarlo. `Row.step` se conserva aunque ya no se use el paso 2.
- El límite de la hora se muestra también al recargar con el límite corriendo (antes quedaba el formulario deshabilitado sin explicación).
- Las alertas se filtran por `node === dep || peer === dep`: una consulta de SEJUVE que bloquea CEA queda con `node: "cea"`, y el supervisor de SEJUVE sí debe verla.
- `?folio=` se lee con `useSearchParams` (dentro de su Suspense) para que "Ver todos" y ⌘K funcionen sin recargar.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 181 tests (nuevos: `proposito.test.ts` y `fallo-custodio.test.ts`, que cubre 500, timeout y 422 con `type`/`loc`/`msg`), build estático en verde.

Capturas con `web/out` servido en 127.0.0.1:3331 y Brave sin ventana por CDP, a 1366×768 y 1920×1080, claro y oscuro: `/panel/verificar?rol=operador&fuente=mock&estado=si|no|politica|limite|sin-conexion|sin-respuesta`, comprobante, Mis trámites (con y sin `?folio=`), Equipo, Alertas y el diálogo de atender. Los cinco estados del criterio caben a 1366×768 sin bajar. El escenario sigue corriendo el paso 1 con `VerifyForm`/`VerifyResult`.

## Evidencia ISO / ley
A.5.34 (privacidad y protección de datos personales): la operadora ve, por custodio, que solo salió el campo que la política firmada autoriza. A.5.15: el formulario no deja consultar sin un programa asignado a la cuenta.

## Para el pitch / Q&A
"La operadora no ve un texto de lo que debería salir: ve, en cada respuesta, el único dato que salió, tomado de la política firmada."

## Pendiente
- No se probó contra el hub real: el 500 del custodio está cubierto con test, no en pantalla con el backend.
- `pytest -q` no se corrió (no hay pytest en esta máquina); este lote no toca Python.
- El aviso "sin programas asignados" no tiene URL de revisión: con `?rol=operador` la sesión demo siempre trae el programa. Se cubre con el test.
