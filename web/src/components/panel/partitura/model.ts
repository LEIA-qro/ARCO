/**
 * De eventos del hub a "puntadas". Puro: sin React. Lo usa la partitura en vivo y el detalle.
 *
 * Una puntada = una transacción (tx_id) entre SEJUVE y un custodio. Baja de SEJUVE al carril del
 * custodio con el sobre, recorre un tramo DENTRO del carril del custodio (ahí se evalúa la
 * pregunta: el dato no sale) y regresa con el sello. El evento del hub nunca dice si fue sí o
 * no: la puntada de regreso es la misma para los dos.
 */
import { groupOperations, groupTransactions, type Transaction } from "@/lib/arco/derive";
import type { HubEvent } from "@/lib/arco/types";

export const LANES = ["directorio", "sejuve", "registro_civil", "cea", "finanzas"] as const;
export type LaneId = (typeof LANES)[number];

export type StitchState =
  /** salió el sobre, todavía no hay respuesta */
  | "enviada"
  /** el custodio contestó con una respuesta firmada (sí o no: no se sabe) */
  | "firmada"
  /** el custodio la rechazó: barra en su carril */
  | "bloqueada"
  /** rechazo local: nunca salió de SEJUVE */
  | "detenida"
  /** salió y nadie contestó en 5 s */
  | "sin_respuesta";

export interface Stitch {
  tx_id: string;
  /** carril de destino (o "sejuve" si es local) */
  lane: LaneId;
  state: StitchState;
  /** el custodio ya evaluó (query_in o deny del custodio) */
  evaluated: boolean;
  /** la respuesta ya volvió a SEJUVE */
  returned: boolean;
  alert: boolean;
  attack: boolean;
  reason: string | null;
  /** segundos (reloj del hub) del primer evento */
  ts: number;
  /** posición dentro de su operación (0, 1…): separa las dos puntadas de una misma verificación */
  slot: number;
  /** id de la operación (verify/attack) para resaltar juntas las puntadas de una verificación */
  op: string;
  tx: Transaction;
}

export interface Marker {
  key: string;
  lane: LaneId;
  ts: number;
  kind: "verify" | "incident" | "attack";
  reason: string | null;
}

const UNANSWERED_S = 5;

function laneOf(id: string | null): LaneId | null {
  if (id === "registry") return "directorio";
  return (LANES as readonly string[]).includes(id ?? "") ? (id as LaneId) : null;
}

export function buildScore(events: readonly HubEvent[], nowS: number): { stitches: Stitch[]; markers: Marker[] } {
  const txs = groupTransactions(events);
  const ops = groupOperations(events);
  const opOf = new Map<string, { id: string; attack: boolean; slot: number }>();
  ops.forEach((op, i) => {
    const id = `op${i}:${op.trigger.ts}`;
    op.transactions.forEach((t, slot) => opOf.set(t.tx_id, { id, attack: op.kind === "attack", slot }));
  });

  const stitches: Stitch[] = [];
  for (const t of txs) {
    const custodian = laneOf(t.custodian);
    const lane: LaneId = t.local || !custodian ? "sejuve" : custodian;
    const evaluated = t.events.some((e) => (e.kind === "query_in" || e.kind === "deny") && e.node === t.custodian);
    const returned = t.events.some((e) => (e.kind === "allow" || e.kind === "deny") && e.node === t.requester);
    let state: StitchState;
    if (t.local) state = "detenida";
    else if (t.outcome === "bloqueada") state = "bloqueada";
    else if (t.outcome === "permitida") state = "firmada";
    else state = nowS - t.firstTs > UNANSWERED_S ? "sin_respuesta" : "enviada";
    const o = opOf.get(t.tx_id);
    stitches.push({
      tx_id: t.tx_id,
      lane,
      state,
      evaluated: evaluated || state === "firmada",
      returned: returned || (state === "firmada" && evaluated),
      alert: t.alert,
      attack: o?.attack ?? false,
      reason: t.reason,
      ts: t.firstTs,
      slot: o?.slot ?? 0,
      op: o?.id ?? t.tx_id,
      tx: t,
    });
  }

  const markers: Marker[] = [];
  events.forEach((e, i) => {
    if (e.kind === "incident" && !e.tx_id) {
      const lane = e.peer === "registry" ? "directorio" : laneOf(e.node);
      if (lane) markers.push({ key: `i${i}:${e.ts}`, lane, ts: e.ts, kind: "incident", reason: e.reason });
    } else if (e.kind === "verify") {
      markers.push({ key: `v${i}:${e.ts}`, lane: "sejuve", ts: e.ts, kind: "verify", reason: null });
    }
  });
  return { stitches, markers };
}

export interface Burst {
  key: string;
  lane: LaneId;
  from: number;
  to: number;
  count: number;
  blocked: number;
  stitches: Stitch[];
}

/**
 * Ráfagas: más de `min` puntadas hacia el mismo carril con menos de `gapS` entre una y otra se
 * dibujan como una franja densa con su conteo, en vez de una por una.
 */
export function findBursts(stitches: Stitch[], gapS: number, min = 6): { bursts: Burst[]; loose: Stitch[] } {
  const byLane = new Map<LaneId, Stitch[]>();
  for (const s of stitches) {
    const l = byLane.get(s.lane) ?? [];
    l.push(s);
    byLane.set(s.lane, l);
  }
  const bursts: Burst[] = [];
  const loose: Stitch[] = [];
  for (const [lane, list] of byLane) {
    list.sort((a, b) => a.ts - b.ts);
    let run: Stitch[] = [];
    const close = () => {
      if (run.length >= min) {
        bursts.push({
          key: `${lane}:${run[0].tx_id}`,
          lane,
          from: run[0].ts,
          to: run[run.length - 1].ts,
          count: run.length,
          blocked: run.filter((s) => s.state === "bloqueada" || s.state === "detenida").length,
          stitches: run,
        });
      } else loose.push(...run);
      run = [];
    };
    for (const s of list) {
      if (run.length && s.ts - run[run.length - 1].ts > gapS) close();
      run.push(s);
    }
    close();
  }
  return { bursts, loose };
}

export interface LaneTally {
  firmadas: number;
  bloqueadas: number;
  detenidas: number;
}

export function tallyByLane(stitches: Stitch[]): Record<LaneId, LaneTally> {
  const out = Object.fromEntries(LANES.map((l) => [l, { firmadas: 0, bloqueadas: 0, detenidas: 0 }])) as Record<LaneId, LaneTally>;
  for (const s of stitches) {
    if (s.state === "firmada") {
      out[s.lane].firmadas++;
      out.sejuve.firmadas += s.lane === "sejuve" ? 0 : 1;
    } else if (s.state === "bloqueada") out[s.lane].bloqueadas++;
    else if (s.state === "detenida") out.sejuve.detenidas++;
  }
  return out;
}
