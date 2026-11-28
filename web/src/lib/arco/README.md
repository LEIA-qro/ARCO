# Capa de datos de ARCO (`src/lib/arco`)

Lógica y tipos, sin UI. Quien hace pantallas importa de aquí y no toca `fetch` ni `EventSource`.

| Archivo | Qué da |
|---|---|
| `types.ts` | Contratos del backend: `HubEvent`, `VerifyRequest`, `VerifyResponse`, `CustodianResult`, `AuditEntry`, códigos (`DENY_CODES`, `CONFIG_CODES`, `ALERT_CODES`) y regex (`CURP_RE`, `FOLIO_RE`…). Cada tipo dice de qué archivo de Python sale. |
| `client.ts` | `verify(body)`, `demoUnauthorized(body)`, `audit()`, `login()`, `session()`, `logout()`, `refreshRegistry()` contra `/api/officer/*`. `setAuth({ token, onAuthRequired })` (lo llama `lib/sesion` al cargar) hace que cada llamada lleve `Authorization: Bearer …`; un 401 `AUTH_REQUIRED` con token llama a `onAuthRequired` (→ `/acceso?motivo=expirada`). `{ auth: false }` manda sin token (login, sondeo de salud). Errores como `ArcoApiError` con `kind`: `red`, `timeout`, `abortado`, `no_json`, `http`. En `http`, `e.code` trae `POLICY_NO_PURPOSE`, `RATE_LIMIT`, `CONFIG_*`… y `e.issues` los errores del 422. Timeout por defecto de 10 s; se cambia con `{ timeoutMs }` o se cancela con `{ signal }`. `newFolio()` da un folio válido y aleatorio; `validateVerifyRequest()` revisa la forma antes de mandar. |
| `events.ts` | `createHubStore()`: SSE de `/events` con reconexión de espera creciente (0.5 s → 15 s, ±20 %), estado `conectando · abierto · reconectando · sin_conexion` (tras 4 fallos seguidos; sigue reintentando), tope de 1000 eventos y de-duplicación del historial que el hub reenvía en cada conexión. Conecta con el primer suscriptor y cierra 1 s después del último. |
| `hooks.ts` | `useHubEvents()` y `useHubStatus()` (`useSyncExternalStore`). Solo en componentes `"use client"`. |
| `derive.ts` | Puras: `countEvents`, `groupTransactions` (por `tx_id`, en orden lógico), `groupOperations` (liga `verify`/`attack` con sus consultas; es heurística), `activityByNode`, `activityByPair` + `pairKey`. |
| `labels.ts` | Textos en español: `nodeLabel`, `purposeLabel`, `predicateLabel`, `kindLabel`, `reasonLabel`, `isoLabel`. Con un código desconocido devuelven el código. |
| `config-firmada.ts` | `CONFIG_FIRMADA` (copia tipada de `config/global_config.yaml` v1: versión, fechas, nodos, políticas, firmas) y `QUORUM` (de `config/trust_roots.json`). Helpers `firmantesDeConfig()`, `politicasDe(dep)`, `propositosDe(dep)`. El hub no expone la config: se muestra con `<Desfase id="config-estatica">`. El test la compara con los archivos del repo. |
| `mock.ts` | `generateMockEvents({ seed })` determinista y `createMockHubStore()` con la misma interfaz del almacén real. `MOCK_APPLICANTS` trae las CURPs sintéticas de `data/seed.py`. |

```tsx
"use client";
import { useMemo } from "react";
import { useHubEvents, useHubStatus } from "@/lib/arco/hooks";
import { countEvents, groupTransactions } from "@/lib/arco/derive";
import { verify, newFolio, isArcoApiError } from "@/lib/arco/client";
import { reasonLabel } from "@/lib/arco/labels";

const events = useHubEvents();
const { state } = useHubStatus();
const counts = useMemo(() => countEvents(events), [events]);
const txs = useMemo(() => groupTransactions(events), [events]);

try {
  const r = await verify({ folio: newFolio(), curp, cuenta_cea });
} catch (e) {
  if (isArcoApiError(e) && e.kind === "http") toast(reasonLabel(e.code));
}
```

**Sin backend:** `NEXT_PUBLIC_ARCO_MOCK=1 npm run dev` hace que los hooks usen el mock. También se puede pasar un almacén: `useHubEvents(miStore)`.

**Con backend en desarrollo:** `python run_all.py` y `npm run dev`. `next.config.mjs` reenvía `/api/*` y `/events` al hub solo en `next dev` (otro hub: `ARCO_HUB_URL=http://…`). El build estático no cambia.

**Sesión y permisos** viven al lado: `@/lib/sesion/sesion` (`useSesion()`, `desdeLogin()`, `sesionDemo()`, `actuarComo()`) y `@/lib/permisos/*` (la matriz como datos, `VISTAS`, `menuDe()`, `veredictoRuta()`).

**Cosas a saber**
- `ts` es en segundos. `alertas` es un subconjunto de `bloqueadas`; `incidentes` son solo los de seguridad (sin `tx_id`).
- Un `verify` "fuera de rango" se ve igual que uno permitido en los eventos: el booleano solo viene en la respuesta de `verify()`.
- `clear()` vacía la lista local; lo ya visto no vuelve al reconectar.
- `npm test` incluye una compuerta que lee `config/`, `common/schemas.py`, `node/` y `registry/`: si el backend agrega un código sin texto aquí, el test falla.
