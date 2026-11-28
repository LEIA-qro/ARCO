# Rediseño del panel, Lote C: Nodo, Eventos y Ataques (R5, R6) y escenario sin display fijo

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:36
- **Issue / PR:** — / — (rama `cs/ui-lote-c`, sin PR)
- **Archivos:** `web/src/components/panel/{demo/demo-stage,red/*,partitura/partitura,roles/admin-views,lib/scenes}.ts(x)`, `web/src/components/panel/{eventos,ataques}/*`, `web/src/app/panel/{eventos,ataques}/page.tsx`; borrado `web/src/components/acceso/partitura/partitura.tsx`

## Qué cambió
- Escenario (`/panel/demo`): fuera "Cada dependencia es un carril", la lista de dependencias con palomitas y la revisión previa que no revisaba nada. El paso 0 solo dice "Simulación" o "Hub: conectado / sin conexión" (y si hay sesión de operador). Fuera el letrero repetido, los controles ISO del paso 4 y las frases del cierre (queda logo + "Verificar sin copiar."). El paso 2 lo hace Ciberseguridad ("prueba guionizada", etiqueta Intento); con hub lleva el desfase `ataque-rol`.
- Partitura y Red en vivo: sin "500 actas", "padrón…", "pregunta/custodio", "0 registros salieron" ni "0 datos". El Directorio dice `v1 · 2 firmas` sacado de `CONFIG_FIRMADA`. Los incidentes ya no pintan el código crudo. Lista y ficha: solicitante y pregunta salen del evento y de la política firmada, sin "SEJUVE →" fijo, sin fila de Controles ISO ni "El observador no ve…".
- "Firmada" solo con hub: en la simulación no hay firma real, así que dice "Respondida" y "sí/no recibidos".
- Nodo (`/panel/nodo`): versión, fechas y firmas de `CONFIG_FIRMADA`, "este nodo" = dependencia de la sesión, sin columna de llave, y botón **Refrescar configuración** (`POST /api/officer/registry/refresh` con hub; v1 en la simulación).
- Nuevas: `/panel/eventos` (lista + ficha, filtros Todo / Sin respuesta / Bloqueadas / Incidentes, `?tx=`, "Sin respuesta de CEA (n)") y `/panel/ataques` (4 ataques con esperado, observado y enlace a la entrada de bitácora; los de CLI en una línea).

## Decisiones
- La etiqueta del actor en el paso 2 es "Ciberseguridad · simula un cliente alterado de SEJUVE": con el texto pelado de la espec, el chip no decía el rol.
- Subtítulo del paso 0: "Cuatro dependencias, sin internet." ("corriendo en nuestras laptops" no es cierto con la simulación).
- Se quitó "Recibiría: la CURP, cifrada" del paso 2: en la simulación nada se cifra.
- `ataquesSimulados` (ráfaga y firma inválida) devuelve lo que registró. Ataques lee lo observado de la bitácora simulada, no de lo que se mandó. El borrado usa `useIntegrity` (contrato de B) para detectar la ruptura.
- La partitura del acceso se borró; `acceso/partitura/simulacion.ts` se queda porque `acceso/mapa/guion.ts` usa `FASE`.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
npx serve out -l 3333   # y foto-cdp.mjs a 1366×768 y 1920×1080
grep -rn "500 actas\|registros salieron\|observador no ve" src   # sin resultados
```
tsc limpio, 173 tests, build estático en verde (21 rutas, con `/panel/eventos` y `/panel/ataques`). Capturas de los 6 pasos, Nodo con refresco, Eventos, Ataques con los 4 lanzados y Red, en claro y oscuro (scratchpad `rediseno/loteC/`). En Ataques los 4 dan lo esperado: rechazo sin política, 7 detenidas por límite, incidente en Registro Civil, ruptura de cadena.

## Evidencia ISO / ley
A.8.15 (registro) y A.5.24–A.5.26 (incidentes): Ataques muestra cada rechazo y la entrada de bitácora que lo registró.

## Para el pitch / Q&A
"Ciberseguridad lanza el ataque y la misma pantalla le dice qué esperaba, qué pasó y en qué renglón de la bitácora quedó."

## Pendiente
- Con hub real no se probó el refresco ni el ataque (necesita `run_all.py` y cuentas `admin_nodo` / operador).
- D14 sigue: `pantalla.tsx` pinta `T.sr` (frase de concepto). Hay que quitar esa línea y la clave `sr` de `acceso/textos.ts`; no se tocó porque `pantalla.tsx` está fuera de este lote.
- Fuera del lote: `VerifyResult` (Lote A) dice "Firmado HH:MM" también en la simulación. La bitácora (Lote B) debe leer `?q=` y, para Registro Civil, `&nodo=registro_civil`, que es lo que manda Ataques.
