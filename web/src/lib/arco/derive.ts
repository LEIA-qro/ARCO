/**
 * Funciones puras sobre la lista de eventos (en orden de llegada, como la entrega el almacén).
 * No mutan la entrada. Para usarlas en React: `useMemo(() => countEvents(events), [events])`.
 *
 * Quién emite qué (node/app.py, node/client.py, node/alerts.py):
 *   solicitante: verify | attack → query_out → allow | deny [+ incident de alerta]
 *   custodio:                      query_in (decision allow) | deny [+ incident de alerta]
 *   SEJUVE local (sin peer):       deny [+ incident de alerta]   (RATE_LIMIT, POLICY_NO_PURPOSE)
 *   cualquiera, sin tx_id:         incident (BAD_SIGNATURE, UNKNOWN_NODE, CONFIG_* del registro)
 * Los eventos se mandan "fire-and-forget" (common/events.py): pueden llegar desordenados
 * (el `allow` del solicitante antes que el `query_in` del custodio) y alguno puede perderse.
 */
import type { HubEvent } from "./types";

// ---------------------------------------------------------------- contadores

export interface EventCounts {
  /** eventos en la lista */
  total: number;
  /** transacciones distintas (tx_id) */
  consultas: number;
  /** tx_id con allow (de cualquier lado) y sin deny */
  permitidas: number;
  /** tx_id con algún deny (incluye los rechazos locales de SEJUVE) */
  bloqueadas: number;
  /** incidentes de seguridad: `incident` SIN tx_id (firma inválida, nodo desconocido, registro) */
  incidentes: number;
  /** tx_id con alerta determinista (`incident` con tx_id, node/alerts.py); subconjunto de bloqueadas */
  alertas: number;
  /** eventos `attack` (botón de demo de consulta no autorizada) */
  ataques: number;
  /** eventos `verify` (cada verificación pide a uno o más custodios) */
  verificaciones: number;
}

export function countEvents(events: readonly HubEvent[]): EventCounts {
  const allowed = new Set<string>();
  const denied = new Set<string>();
  const txs = new Set<string>();
  const alerted = new Set<string>();
  let incidentes = 0;
  let ataques = 0;
  let verificaciones = 0;
  for (const e of events) {
    if (e.tx_id) txs.add(e.tx_id);
    if (e.kind === "incident") {
      if (e.tx_id) alerted.add(e.tx_id);
      else incidentes++;
    } else if (e.kind === "attack") ataques++;
    else if (e.kind === "verify") verificaciones++;
    if (!e.tx_id) continue;
    if (e.kind === "deny" || e.decision === "deny") denied.add(e.tx_id);
    else if (e.kind === "allow" || (e.kind === "query_in" && e.decision === "allow")) allowed.add(e.tx_id);
  }
  let permitidas = 0;
  for (const id of allowed) if (!denied.has(id)) permitidas++;
  return {
    total: events.length,
    consultas: txs.size,
    permitidas,
    bloqueadas: denied.size,
    incidentes,
    alertas: alerted.size,
    ataques,
    verificaciones,
  };
}

// ---------------------------------------------------------------- transacciones

export type TxOutcome = "pendiente" | "permitida" | "bloqueada";

export interface Transaction {
  tx_id: string;
  /** quien pregunta (node del query_out, o peer del query_in del custodio); null si no se puede saber */
  requester: string | null;
  /** quien responde (peer del query_out, o node del query_in); null si es local o no se puede saber */
  custodian: string | null;
  /** rechazo local de SEJUVE: nunca salió una consulta (deny sin peer) */
  local: boolean;
  /** hubo alerta determinista (incident con este tx_id) */
  alert: boolean;
  purpose_code: string | null;
  outcome: TxOutcome;
  /** código del deny (p. ej. POLICY_NO_PURPOSE, RATE_LIMIT), si hubo */
  reason: string | null;
  /** eventos de la transacción en orden lógico: query_out → query_in/deny custodio → allow/deny solicitante */
  events: HubEvent[];
  /** tiene salida y respuesta final del solicitante (o es un rechazo local) */
  complete: boolean;
  firstTs: number;
  lastTs: number;
  /** controles ISO de todos sus eventos, sin repetir, en orden de aparición */
  iso: string[];
  /** posición de llegada del primer evento (para ordenar como llegaron) */
  firstIndex: number;
}

/** 0 salida, 1 lado custodio, 2 respuesta del solicitante; la alerta va justo después de su deny. */
function stepRank(e: HubEvent, requester: string | null, custodian: string | null): number {
  if (e.kind === "query_out") return 0;
  if (e.kind === "query_in") return 1;
  if (e.kind === "allow") return 2;
  if (e.kind === "deny" || e.kind === "incident") {
    const bump = e.kind === "incident" ? 0.1 : 0;
    if (custodian && e.node === custodian) return 1 + bump;
    if (requester && e.node === requester) return 2 + bump;
    return 1.5 + bump;
  }
  return 3;
}

/**
 * Agrupa por `tx_id`. Los eventos sin tx_id (verify, attack, incidentes de seguridad) quedan
 * fuera; para ligar verify/attack con sus consultas está `groupOperations`.
 * Resultado en orden de llegada del primer evento de cada transacción.
 */
export function groupTransactions(events: readonly HubEvent[]): Transaction[] {
  const byTx = new Map<string, { events: HubEvent[]; index: number[] }>();
  events.forEach((e, i) => {
    if (!e.tx_id) return;
    let g = byTx.get(e.tx_id);
    if (!g) byTx.set(e.tx_id, (g = { events: [], index: [] }));
    g.events.push(e);
    g.index.push(i);
  });

  const out: Transaction[] = [];
  for (const [tx_id, g] of byTx) {
    const out0 = g.events.find((e) => e.kind === "query_out");
    const in0 = g.events.find((e) => e.kind === "query_in");
    const local = !out0 && !in0 && g.events.every((e) => e.peer === null);
    const requester = out0?.node ?? in0?.peer ?? (local ? g.events[0].node : null);
    const custodian = out0?.peer ?? in0?.node ?? null;

    const order = g.events.map((e, k) => ({ e, k, r: stepRank(e, requester, custodian) }));
    order.sort((a, b) => a.e.ts - b.e.ts || a.r - b.r || a.k - b.k);
    const sorted = order.map((x) => x.e);

    const deny = sorted.find((e) => e.kind === "deny") ?? sorted.find((e) => e.decision === "deny");
    const allowed = sorted.some((e) => e.kind === "allow" || (e.kind === "query_in" && e.decision === "allow"));
    const outcome: TxOutcome = deny ? "bloqueada" : allowed ? "permitida" : "pendiente";
    const final = sorted.some((e) => (e.kind === "allow" || e.kind === "deny") && requester !== null && e.node === requester);

    const iso: string[] = [];
    for (const e of sorted) for (const c of e.iso) if (!iso.includes(c)) iso.push(c);

    out.push({
      tx_id,
      requester,
      custodian,
      local,
      alert: sorted.some((e) => e.kind === "incident"),
      purpose_code: sorted.find((e) => e.purpose_code)?.purpose_code ?? null,
      outcome,
      reason: deny?.reason ?? null,
      events: sorted,
      complete: (Boolean(out0) || local) && final,
      firstTs: sorted[0].ts,
      lastTs: sorted[sorted.length - 1].ts,
      iso,
      firstIndex: g.index[0],
    });
  }
  return out.sort((a, b) => a.firstIndex - b.firstIndex);
}

// ---------------------------------------------------------------- operaciones (heurística)

export interface Operation {
  /** `verify` = verificación de un solicitante; `attack` = demo de consulta no autorizada */
  kind: "verify" | "attack";
  trigger: HubEvent;
  /** consultas atribuidas a este disparador (ver la heurística de groupOperations) */
  transactions: Transaction[];
  outcome: TxOutcome;
}

/**
 * HEURÍSTICA. `verify` y `attack` no traen tx_id ni folio, así que no hay forma exacta de
 * saber qué consultas generó cada uno. Cada `query_out` se asigna, entre los disparadores del
 * mismo nodo con `ts` a no más de `maxGapS` segundos, al último que llegó antes de él; si no
 * cabe ahí, al primero que llegó después (en el stream real el `query_out` a veces llega antes
 * que su `verify`). Reglas: un `verify` pregunta una sola vez a cada custodio; un `attack`
 * acepta una sola consulta y solo hacia su `peer`. Puede equivocarse si dos verificaciones del
 * mismo nodo se cruzan. Si el backend agregara un id de operación al evento, esto sobra.
 */
export function groupOperations(events: readonly HubEvent[], maxGapS = 5): Operation[] {
  const txs = new Map(groupTransactions(events).map((t) => [t.tx_id, t]));
  const triggers: { op: Operation; index: number }[] = [];
  events.forEach((e, index) => {
    if (e.kind === "verify" || e.kind === "attack") {
      triggers.push({ op: { kind: e.kind, trigger: e, transactions: [], outcome: "pendiente" }, index });
    }
  });

  const fits = (op: Operation, out: HubEvent) => {
    const trg = op.trigger;
    if (trg.node !== out.node || Math.abs(out.ts - trg.ts) > maxGapS) return false;
    if (trg.kind === "attack") return trg.peer === out.peer && op.transactions.length === 0;
    return !op.transactions.some((t) => t.custodian === out.peer);
  };

  const assigned = new Set<string>();
  events.forEach((e, index) => {
    if (e.kind !== "query_out" || !e.tx_id || assigned.has(e.tx_id)) return;
    const tx = txs.get(e.tx_id);
    if (!tx) return;
    const before = triggers.filter((t) => t.index < index).reverse();
    const after = triggers.filter((t) => t.index > index);
    const pick = [...before, ...after].find((t) => fits(t.op, e));
    if (pick) {
      pick.op.transactions.push(tx);
      assigned.add(e.tx_id);
    }
  });

  const ops = triggers.map((t) => t.op);
  for (const op of ops) {
    const o = op.transactions.map((t) => t.outcome);
    op.outcome = o.includes("bloqueada") ? "bloqueada" : o.length > 0 && o.every((x) => x === "permitida") ? "permitida" : "pendiente";
  }
  return ops;
}

// ---------------------------------------------------------------- actividad

export interface Activity {
  last: HubEvent;
  lastTs: number;
  count: number;
}

export interface NodeActivity extends Activity {
  node: string;
}

export interface PairActivity extends Activity {
  /** par ordenado alfabéticamente: `a < b` */
  a: string;
  b: string;
  /** dirección del último evento: quien lo emitió → su peer */
  lastFrom: string;
  lastTo: string;
  /** decisión del último evento que tuvo una */
  lastDecision: "allow" | "deny" | null;
}

/** Llave estable de un par, sin importar el orden: `pairKey("sejuve","cea") === "cea|sejuve"`. */
export function pairKey(x: string, y: string): string {
  return x < y ? `${x}|${y}` : `${y}|${x}`;
}

function isLater(e: HubEvent, prev: Activity | undefined): boolean {
  return !prev || e.ts >= prev.lastTs; // empate: gana el que llegó después
}

/** Último evento y cantidad por nodo emisor (`node`). Un nodo que solo aparece como `peer` no cuenta aquí. */
export function activityByNode(events: readonly HubEvent[]): Record<string, NodeActivity> {
  const out: Record<string, NodeActivity> = {};
  for (const e of events) {
    const prev = out[e.node];
    const count = (prev?.count ?? 0) + 1;
    out[e.node] = isLater(e, prev) ? { node: e.node, last: e, lastTs: e.ts, count } : { ...prev, count };
  }
  return out;
}

/** Último evento por par de nodos (eventos con `peer`). Llave: `pairKey(a, b)`. */
export function activityByPair(events: readonly HubEvent[]): Record<string, PairActivity> {
  const out: Record<string, PairActivity> = {};
  for (const e of events) {
    if (!e.peer) continue;
    const key = pairKey(e.node, e.peer);
    const prev = out[key];
    const count = (prev?.count ?? 0) + 1;
    if (!isLater(e, prev)) {
      out[key] = { ...prev, count };
      continue;
    }
    const [a, b] = e.node < e.peer ? [e.node, e.peer] : [e.peer, e.node];
    out[key] = {
      a,
      b,
      last: e,
      lastTs: e.ts,
      count,
      lastFrom: e.node,
      lastTo: e.peer,
      lastDecision: e.decision ?? prev?.lastDecision ?? null,
    };
  }
  return out;
}
