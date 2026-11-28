"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { toast } from "sonner";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { rutaDeSuceso, veAlertas } from "@/lib/permisos/derivar";
import { sesionActual } from "@/lib/sesion/sesion";
import { usePanelEvents } from "./hooks";
import { LEDGER_NODES, ledgerEntries, useLedgerVersion } from "./ledger";
import { addAlert, type AlertItem } from "./panel-state";

/** El que bloqueó: en un deny del custodio es el custodio; si es local, SEJUVE. */
function blocker(e: HubEvent): string {
  if (!e.peer) return e.node;
  return e.node === "sejuve" ? e.peer : e.node;
}

export function alertTitle(a: Pick<AlertItem, "code" | "node" | "peer" | "type">): string {
  if (a.type === "incidente") {
    if (a.peer === "registry") return `${nodeLabel(a.node)} rechazó una configuración del directorio`;
    return `${nodeLabel(a.node)} registró un incidente: ${reasonLabel(a.code).toLowerCase()}`;
  }
  const who = nodeLabel(a.node);
  switch (a.code) {
    case "POLICY_NO_PURPOSE":
      // un solo nombre para este bloqueo en fila, diálogo, ficha y aviso: "sin política"
      return a.peer ? `${who} bloqueó una consulta sin política` : "SEJUVE detuvo una consulta sin política";
    case "RATE_LIMIT":
      return "SEJUVE detuvo consultas: límite por funcionario";
    case "FOLIO_SUBJECT_MISMATCH":
      return `${who} rechazó un folio que no corresponde a la persona`;
    default:
      return `${who} bloqueó una consulta: ${reasonLabel(a.code).toLowerCase()}`;
  }
}

export function toAlert(e: HubEvent): AlertItem | null {
  if (e.kind !== "incident") return null;
  if (e.tx_id) {
    const node = blocker(e);
    return { id: `tx:${e.tx_id}`, at: e.ts * 1000, node, peer: node === "sejuve" && !e.peer ? null : e.node === node ? e.peer : e.node, code: e.reason ?? "", tx_id: e.tx_id, purpose: e.purpose_code, iso: e.iso, type: "alerta", attended: false };
  }
  return { id: `sec:${e.ts}:${e.node}:${e.reason}`, at: e.ts * 1000, node: e.node, peer: e.peer, code: e.reason ?? "", tx_id: null, purpose: e.purpose_code, iso: e.iso, type: "incidente", attended: false };
}

/**
 * Funcionario (`officer_ref`) de cada tx_id, sacado de las bitácoras: el evento del hub no lo trae.
 * Es metadato (el mismo ref que ya muestra Equipo), nunca un dato de la persona consultada. En modo
 * hub solo está la bitácora de SEJUVE, que es la que lo guarda.
 */
export function useOfficerOf(): (tx_id: string | null) => string | null {
  const v = useLedgerVersion();
  return useMemo(() => {
    void v; // la versión de las bitácoras invalida el índice
    const m = new Map<string, string>();
    for (const n of LEDGER_NODES)
      for (const e of ledgerEntries(n)) if ("tx_id" in e && e.tx_id && "officer_ref" in e && e.officer_ref && !m.has(e.tx_id)) m.set(e.tx_id, e.officer_ref);
    return (tx) => (tx ? m.get(tx) ?? null : null);
  }, [v]);
}

/** Una fila de la bandeja: una alerta o una ráfaga de alertas iguales que se atienden juntas. */
export interface AlertRow {
  /** id de la alerta más vieja del grupo: no cambia si la ráfaga sigue creciendo */
  key: string;
  /** la más reciente del grupo (hora, título, nota) */
  a: AlertItem;
  items: AlertItem[];
  officer: string | null;
}

/** "la alerta", "el incidente", "las 7 alertas"… (vocabulario: alerta = consulta bloqueada; incidente = falla técnica) */
export function nombreDe(r: Pick<AlertRow, "a" | "items">): string {
  const n = r.items.length;
  if (r.a.type === "incidente") return n > 1 ? `los ${n} incidentes` : "el incidente";
  return n > 1 ? `las ${n} alertas` : "la alerta";
}

/** Dos alertas iguales a menos de esto entre sí son la misma ráfaga. */
export const RAFAGA_MS = 10_000;

/**
 * Agrupa las alertas iguales y seguidas (mismo tipo, nodos, motivo, funcionario y estado, a menos
 * de RAFAGA_MS una de otra) en una sola fila: la ráfaga de 7 consultas detenidas es UNA fila "×7".
 * `items` llega de la más reciente a la más vieja, como en el estado del panel.
 */
export function groupAlerts(items: AlertItem[], officerOf: (tx_id: string | null) => string | null): AlertRow[] {
  const rows: AlertRow[] = [];
  let last: { row: AlertRow; sig: string; at: number } | null = null;
  for (const a of items) {
    const officer = officerOf(a.tx_id);
    const sig = [a.type, a.node, a.peer, a.code, officer, a.attended, a.note ?? ""].join("|");
    if (last && last.sig === sig && Math.abs(last.at - a.at) <= RAFAGA_MS) {
      last.row.items.push(a);
      last.at = a.at;
      continue;
    }
    const row: AlertRow = { key: a.id, a, items: [a], officer };
    rows.push(row);
    last = { row, sig, at: a.at };
  }
  for (const r of rows) r.key = r.items[r.items.length - 1].id;
  return rows;
}

export function useAlertRows(items: AlertItem[]): AlertRow[] {
  const officerOf = useOfficerOf();
  return useMemo(() => groupAlerts(items, officerOf), [items, officerOf]);
}

/**
 * Tras atender la fila `key`, a cuál pasar el foco: la siguiente sin atender (hacia abajo) o, si
 * no hay, la anterior más cercana; null si ya no queda ninguna.
 */
export function nextPendingKey(rows: AlertRow[], key: string): string | null {
  const i = rows.findIndex((r) => r.key === key);
  const pend = (r: AlertRow) => r.key !== key && !r.a.attended;
  const after = rows.slice(i + 1).find(pend);
  if (after) return after.key;
  return [...rows.slice(0, Math.max(i, 0))].reverse().find(pend)?.key ?? null;
}

/**
 * Convierte incidentes del hub en alertas de la bandeja (una por tx_id: el deny y el incident de
 * ambos lados son UN suceso) y avisa con un toast solo lo que llega en vivo, al rol que atiende
 * alertas o incidentes (los que tienen Alertas o Incidentes en su menú).
 */
export function useAlertWatcher() {
  const events = usePanelEvents();
  const router = useRouter();
  const seen = useRef(new WeakSet<HubEvent>());
  const ids = useRef(new Set<string>());
  const mountedAt = useRef(0);
  useEffect(() => {
    if (!mountedAt.current) mountedAt.current = Date.now();
    const settling = Date.now() - mountedAt.current < 900;
    for (const e of events) {
      if (seen.current.has(e)) continue;
      seen.current.add(e);
      const a = toAlert(e);
      if (!a || ids.current.has(a.id)) continue;
      ids.current.add(a.id);
      addAlert(a);
      if (settling) continue;
      const s = sesionActual();
      if (!s || !veAlertas(s.rol)) continue;
      if (s.rol === "admin" && a.type !== "incidente") continue; // el admin solo ve los técnicos
      // DPO y admin ven los de su dependencia (como Incidentes y la insignia del menú)
      if ((s.rol === "dpo" || s.rol === "admin") && s.dependencia && a.node !== s.dependencia && a.peer !== s.dependencia) continue;
      const ruta = rutaDeSuceso(s.rol, a.tx_id);
      toast.error(alertTitle(a), {
        // mismo texto, mismo aviso: una ráfaga deja uno solo en vez de apilar siete iguales
        id: `aviso:${alertTitle(a)}`,
        description: `${reasonLabel(a.code)} · quedó en la bitácora`,
        duration: 6000,
        toasterId: "panel",
        action: ruta ? { label: "Ver evento", onClick: () => router.push(ruta) } : undefined,
      });
    }
  }, [events, router]);
}
