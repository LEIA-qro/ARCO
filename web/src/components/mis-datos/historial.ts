/**
 * Pasos del portal en el historial del navegador, para que Atrás y Adelante recorran
 * identifícate → tus consultas → detalle → denuncia → revisión.
 *
 * Cada paso es una entrada con `history.pushState` en la MISMA URL: en `history.state` solo va el
 * nombre del paso y su profundidad. Nunca la CURP, el folio ni nada de lo capturado (esos datos
 * viven en memoria de React y se pierden al recargar o al salir).
 *
 * Reglas (funciones puras, probadas en `historial.test.ts`):
 * - Volver a un paso cuyos datos siguen en memoria lo muestra tal cual (lo escrito se conserva).
 * - Volver a un paso sin datos (se salió, venció o se recargó) no resucita nada: si ya se ve
 *   "identifícate", Atrás sale del portal; si no, salta a la primera entrada del portal.
 * - Adelante a un paso sin datos muestra "identifícate" en esa entrada, sin saltar (no rebota).
 */

export const PASOS = ["identificate", "consultas", "detalle", "denuncia", "revision", "acuse"] as const;
export type Paso = (typeof PASOS)[number];

export const CLAVE_ESTADO = "arcoMisDatos";

export interface EstadoPaso {
  paso: Paso;
  /** cuántas entradas del portal hay debajo de esta (0 = la primera) */
  n: number;
}

function esPaso(v: unknown): v is Paso {
  return typeof v === "string" && (PASOS as readonly string[]).includes(v);
}

/** Lee el paso de un `history.state` (que también trae lo de Next). Sin dato propio → null. */
export function leerEstado(state: unknown): EstadoPaso | null {
  if (typeof state !== "object" || state === null) return null;
  const e = (state as Record<string, unknown>)[CLAVE_ESTADO];
  if (typeof e !== "object" || e === null) return null;
  const { paso, n } = e as Record<string, unknown>;
  if (!esPaso(paso) || typeof n !== "number" || !Number.isInteger(n) || n < 0) return null;
  return { paso, n };
}

/** Lo propio del portal en `history.state`: solo el paso y la profundidad. */
export function estadoDe(paso: Paso, n: number): Record<string, EstadoPaso> {
  return { [CLAVE_ESTADO]: { paso, n } };
}

type HistoriaMin = Pick<History, "state" | "pushState" | "replaceState">;

/**
 * Escribe el paso en el historial SIN borrar lo que Next guarda en la misma entrada (`__NA` y su
 * árbol). Ojo: el portal escribe al montar, antes de que Next parche `pushState`/`replaceState`;
 * si se pasara solo `estadoDe()`, la entrada perdería `__NA` y Next recargaría la página al volver.
 */
export function escribirEstado(modo: "push" | "replace", paso: Paso, n: number, h: HistoriaMin = window.history): void {
  const actual = typeof h.state === "object" && h.state !== null ? (h.state as Record<string, unknown>) : {};
  const { [CLAVE_ESTADO]: _propio, ...deNext } = actual;
  const datos = { ...deNext, ...estadoDe(paso, n) };
  if (modo === "push") h.pushState(datos, "");
  else h.replaceState(datos, "");
}

export type DecisionPop =
  /** mostrar ese paso */
  | { tipo: "mostrar"; paso: Paso }
  /** mostrar "identifícate" y reescribir la entrada como tal */
  | { tipo: "reiniciar" }
  /** `history.go(delta)` sin pintar nada */
  | { tipo: "saltar"; delta: number };

/**
 * Qué hacer al llegar (popstate) a `destino` desde la entrada `desdeN` mientras se ve `visible`.
 * `valido(p)` dice si los datos de ese paso siguen en memoria.
 */
export function decidirPop(destino: EstadoPaso, desdeN: number, visible: Paso, valido: (p: Paso) => boolean): DecisionPop {
  if (destino.paso === "identificate" || valido(destino.paso)) return { tipo: "mostrar", paso: destino.paso };
  const atras = destino.n < desdeN;
  if (!atras) return { tipo: "reiniciar" };
  // Atrás a un paso sin datos: ya no hay nada que recorrer dentro del portal
  if (visible === "identificate") return { tipo: "saltar", delta: -(destino.n + 1) };
  return destino.n === 0 ? { tipo: "reiniciar" } : { tipo: "saltar", delta: -destino.n };
}

/** Al montar: la entrada actual sin paso propio o con un paso que ya no tiene datos → "identifícate". */
export function estadoAlMontar(actual: EstadoPaso | null): EstadoPaso {
  return { paso: "identificate", n: actual?.n ?? 0 };
}
