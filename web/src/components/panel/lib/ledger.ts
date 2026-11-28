"use client";
/**
 * Bitácoras encadenadas de los cuatro nodos, en modo simulación.
 *
 * Se construyen a partir de los eventos del almacén con la forma exacta de `AuditEntry`
 * (common/audit.py, node/app.py, node/client.py) y una cadena SHA-256 real: cada entrada guarda
 * el hash de la anterior. Por eso "borrar una fila directamente en la base" (escena 3) se detecta
 * de verdad al recorrer la cadena, y la conciliación compara de verdad dos bitácoras.
 *
 * En modo hub solo existe la de SEJUVE (`GET /api/officer/audit`); las otras no son accesibles
 * desde la web (DISENO §1.9) y la interfaz lo dice.
 */
import { useEffect, useSyncExternalStore } from "react";
import { audit } from "@/lib/arco/client";
import { ALERT_CODES, type AuditEntry, type HubEvent, type PredicateName } from "@/lib/arco/types";
import { sha256, shortHex } from "./sha256";
import { getPanelStore, ownEvents } from "./source";

export const GENESIS = "0".repeat(64);
export type LedgerNode = "sejuve" | "registro_civil" | "cea" | "finanzas";
export const LEDGER_NODES: LedgerNode[] = ["sejuve", "registro_civil", "cea", "finanzas"];

const OFFICERS = ["sejuve:op:7f3a", "sejuve:op:2c91", "sejuve:op:b04e", "sejuve:op:5d18"];
const POLICY: Record<string, string> = { registro_civil: "POL-SEJUVE-RC-001", cea: "POL-SEJUVE-CEA-001" };
const PREDS: Record<string, PredicateName[]> = { registro_civil: ["edad_en_rango"], cea: ["cuenta_activa_en_municipio"], finanzas: ["adeudo_refrendo_vehicular"] };

interface Ledger {
  entries: AuditEntry[];
  deleted: Set<number>;
}

const ledgers: Record<LedgerNode, Ledger> = {
  sejuve: { entries: [], deleted: new Set() },
  registro_civil: { entries: [], deleted: new Set() },
  cea: { entries: [], deleted: new Set() },
  finanzas: { entries: [], deleted: new Set() },
};
const processed = new WeakSet<HubEvent>();
/**
 * Testigo externo (C21): recibe la cabeza de cada cadena (seq, hash) conforme crece. Si alguien
 * borra la última entrada, la cadena sola no se rompe; el testigo sí lo nota.
 */
const witness: Partial<Record<LedgerNode, { seq: number; hash: string; ts: number }>> = {};
const officerOfTx = new Map<string, string>();
let version = 0;
const listeners = new Set<() => void>();
let hubEntries: AuditEntry[] | null = null;
let hubError: string | null = null;

function body(e: Omit<AuditEntry, "hash">): string {
  const o = e as Record<string, unknown>;
  return JSON.stringify(Object.keys(o).sort().reduce<Record<string, unknown>>((a, k) => ((a[k] = o[k]), a), {}));
}

function append(node: LedgerNode, fields: Record<string, unknown>, ts: number) {
  const L = ledgers[node];
  const prevEntry = L.entries[L.entries.length - 1];
  const base = { ts, node, seq: (prevEntry?.seq ?? 0) + 1, prev: prevEntry?.hash ?? GENESIS, ...fields };
  const hash = sha256(base.prev + body(base as never));
  L.entries.push({ ...base, hash } as unknown as AuditEntry);
  witness[node] = { seq: base.seq, hash, ts };
}

function officerFor(e: HubEvent): string {
  if (!e.tx_id) return "sejuve:op:demo";
  const known = officerOfTx.get(e.tx_id);
  if (known) return known;
  const o = ownEvents.has(e) ? "sejuve:op:demo" : OFFICERS[parseInt(shortHex(e.tx_id, 2), 16) % OFFICERS.length];
  officerOfTx.set(e.tx_id, o);
  return o;
}

function ingest(e: HubEvent) {
  const ts = e.ts;
  const tx = e.tx_id ?? "";
  const req_hash = tx ? shortHex(`req:${tx}`, 64) : shortHex(`inc:${ts}:${e.node}`, 64);
  const ps = tx ? `ps:${shortHex(`ps:${tx}:${e.node}`, 16)}` : "";
  const officer_ref = officerFor(e);
  const alert = (ALERT_CODES as readonly string[]).includes(e.reason ?? "");
  const n = e.node as LedgerNode;
  if (!LEDGER_NODES.includes(n)) return;
  if (e.node === "sejuve") {
    const peer = e.peer ?? "";
    const req = { tx_id: tx, peer, purpose_code: e.purpose_code, policy_id: POLICY[peer] ?? "—", officer_ref, subject_pseudonym: ps, predicates: PREDS[peer] ?? [], req_hash };
    if (e.kind === "query_out") append(n, { ...req, direction: "out", decision: "sent" }, ts);
    else if (e.kind === "allow") append(n, { ...req, direction: "in", decision: "allow", assertion_hash: shortHex(`as:${tx}`, 64) }, ts);
    else if (e.kind === "deny" && e.peer) append(n, { ...req, direction: "in", decision: "deny", reason: e.reason, alert }, ts);
    else if (e.kind === "deny") append(n, { tx_id: tx, direction: "local", scope: "local", officer_ref, purpose_code: e.purpose_code, decision: "deny", reason: e.reason, alert }, ts);
    else if (e.kind === "incident" && !e.tx_id) append(n, { direction: "in", decision: "incident", reason: e.reason, peer: e.peer ?? "", req_hash }, ts);
    return;
  }
  const cust = { tx_id: tx, peer: e.peer ?? "", req_hash, purpose_code: e.purpose_code, policy_id: POLICY[e.node] ?? null, officer_ref: e.peer === "sejuve" ? officer_ref : null };
  if (e.kind === "query_in") append(n, { ...cust, direction: "in", decision: "allow", subject_pseudonym: `ps:${shortHex(`ps:${tx}:${e.node}`, 16)}`, predicates: PREDS[e.node] ?? [], assertion_hash: shortHex(`as:${tx}`, 64) }, ts);
  else if (e.kind === "deny") append(n, { ...cust, direction: "in", decision: "deny", reason: e.reason, alert }, ts);
  else if (e.kind === "incident" && !e.tx_id) append(n, { direction: "in", decision: "incident", reason: e.reason, peer: e.peer ?? "", req_hash }, ts);
}

let subscribed = false;
function ensureSubscribed() {
  if (subscribed || typeof window === "undefined") return;
  subscribed = true;
  const store = getPanelStore();
  const pull = () => {
    let changed = false;
    for (const e of store.getEvents()) {
      if (processed.has(e)) continue;
      processed.add(e);
      ingest(e);
      changed = true;
    }
    if (changed) {
      version++;
      listeners.forEach((l) => l());
    }
  };
  store.subscribe(pull);
  pull();
}

function subscribe(l: () => void) {
  ensureSubscribed();
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useLedgerVersion(): number {
  return useSyncExternalStore(subscribe, () => version, () => 0);
}

function bump() {
  version++;
  listeners.forEach((l) => l());
}

/** Entradas visibles de un nodo (lo que hay hoy en su base), en orden de seq. */
export function ledgerEntries(node: LedgerNode): AuditEntry[] {
  ensureSubscribed();
  if (getPanelStore().source === "hub") return node === "sejuve" ? hubEntries ?? [] : [];
  const L = ledgers[node];
  return L.entries.filter((e) => !L.deleted.has(e.seq));
}

/** En modo hub, carga la bitácora real de SEJUVE. */
export function useHubAudit() {
  const v = useLedgerVersion();
  useEffect(() => {
    if (getPanelStore().source !== "hub") return;
    let alive = true;
    audit()
      .then((r) => {
        if (!alive) return;
        hubEntries = r;
        hubError = null;
        bump();
      })
      .catch((e) => {
        if (!alive) return;
        hubError = String(e);
        bump();
      });
    return () => {
      alive = false;
    };
  }, []);
  return { version: v, error: hubError };
}

/**
 * Escena 3: alguien borra en la base de SEJUVE las entradas de una transacción. No se emite
 * ningún evento (por eso el mapa no cambia). Devuelve el seq borrado.
 */
export function tamperDelete(node: LedgerNode, tx_id: string): number | null {
  ensureSubscribed();
  const L = ledgers[node];
  const hit = L.entries.filter((e) => "tx_id" in e && e.tx_id === tx_id && !L.deleted.has(e.seq));
  if (!hit.length) return null;
  // se borra la última entrada de esa transacción (la del rechazo), que es la que incomoda
  const target = hit[hit.length - 1];
  L.deleted.add(target.seq);
  bump();
  return target.seq;
}

/** Cuántas entradas de la simulación se borraron "en la base" y siguen sin restaurar. */
export function deletedCount(node: LedgerNode): number {
  return ledgers[node].deleted.size;
}

export function restoreLedger(node: LedgerNode) {
  ledgers[node].deleted.clear();
  bump();
}

export interface ChainResult {
  node: LedgerNode;
  ok: boolean;
  checked: number;
  first: number;
  last: number;
  /** seq de la primera entrada cuyo `prev` o `hash` ya no cuadra */
  breakAt: number | null;
  /** seq que faltan entre la anterior buena y la rota */
  missing: number[];
  /** recalculó hashes (mock) o solo revisó el encadenado (hub) */
  recomputed: boolean;
  /** qué lo detectó: el encadenado de hashes o el punto atestiguado por el testigo */
  by: "cadena" | "testigo" | null;
  /** hora (s) de la entrada que falta, para marcarla en la partitura */
  breakTs: number | null;
}

function tsOf(node: LedgerNode, seq: number | undefined): number | null {
  if (seq === undefined) return null;
  return ledgers[node].entries.find((e) => e.seq === seq)?.ts ?? null;
}

export function verifyChain(node: LedgerNode): ChainResult {
  const entries = ledgerEntries(node);
  const recomputed = getPanelStore().source === "mock";
  let prevHash = GENESIS;
  let prevSeq = 0;
  for (const e of entries) {
    const { hash, ...rest } = e as AuditEntry & { hash: string };
    const bad = e.prev !== prevHash || (recomputed && sha256(e.prev + body(rest as never)) !== hash);
    if (bad) {
      const missing: number[] = [];
      for (let s = prevSeq + 1; s < e.seq; s++) missing.push(s);
      return { node, ok: false, checked: entries.length, first: entries[0]?.seq ?? 0, last: entries[entries.length - 1]?.seq ?? 0, breakAt: e.seq, missing, recomputed, by: "cadena", breakTs: tsOf(node, missing[0] ?? e.seq) };
    }
    prevHash = hash;
    prevSeq = e.seq;
  }
  const w = recomputed ? witness[node] : undefined;
  if (w && !entries.some((e) => e.seq === w.seq && e.hash === w.hash)) {
    const missing: number[] = [];
    for (let s = prevSeq + 1; s <= w.seq; s++) missing.push(s);
    return { node, ok: false, checked: entries.length, first: entries[0]?.seq ?? 0, last: entries[entries.length - 1]?.seq ?? 0, breakAt: missing[0] ?? w.seq, missing, recomputed, by: "testigo", breakTs: tsOf(node, missing[0] ?? w.seq) };
  }
  return { node, ok: true, checked: entries.length, first: entries[0]?.seq ?? 0, last: entries[entries.length - 1]?.seq ?? 0, breakAt: null, missing: [], recomputed, by: null, breakTs: null };
}

export interface ReconRow {
  tx_id: string;
  /** quién lo tiene */
  has: LedgerNode;
  /** quién no */
  lacks: LedgerNode;
  decision: string;
  reason: string | null;
}

/** tx_id que una contraparte registra y SEJUVE ya no tiene (o al revés). */
export function reconcile(): ReconRow[] {
  if (getPanelStore().source === "hub") return [];
  const sejuve = new Set(ledgerEntries("sejuve").flatMap((e) => ("tx_id" in e ? [`${e.tx_id}`] : [])));
  const sejuveFinal = new Map<string, number>();
  for (const e of ledgerEntries("sejuve")) if ("tx_id" in e && e.decision !== "sent") sejuveFinal.set(e.tx_id, e.seq);
  const out: ReconRow[] = [];
  for (const n of ["registro_civil", "cea", "finanzas"] as LedgerNode[]) {
    for (const e of ledgerEntries(n)) {
      if (!("tx_id" in e) || !("peer" in e) || e.peer !== "sejuve") continue;
      // el custodio respondió; SEJUVE debe tener la respuesta (allow o deny) de ese tx_id
      if (!sejuve.has(e.tx_id) || !sejuveFinal.has(e.tx_id)) {
        out.push({ tx_id: e.tx_id, has: n, lacks: "sejuve", decision: e.decision, reason: "reason" in e ? (e.reason as string) : null });
      }
    }
  }
  return out;
}

/** Último punto de control "atestiguado" (testigo externo, C21) de un nodo. */
export function checkpoint(node: LedgerNode) {
  ensureSubscribed();
  const cp = witness[node];
  if (!cp) return null;
  const still = ledgerEntries(node).some((e) => e.seq === cp.seq && e.hash === cp.hash);
  return { seq: cp.seq, head: cp.hash, ts: cp.ts, still };
}
