"use client";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { isoLabel, nodeLabel, reasonLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { usePanelEvents } from "./hooks";
import { addAlert, getPanelState, type AlertItem } from "./panel-state";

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
      return a.peer ? `${who} bloqueó una consulta sin fundamento` : "SEJUVE detuvo una consulta sin política";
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
    return { id: `tx:${e.tx_id}`, at: Date.now(), node, peer: node === "sejuve" && !e.peer ? null : e.node === node ? e.peer : e.node, code: e.reason ?? "", tx_id: e.tx_id, iso: e.iso, type: "alerta", attended: false };
  }
  return { id: `sec:${e.ts}:${e.node}:${e.reason}`, at: e.ts * 1000, node: e.node, peer: e.peer, code: e.reason ?? "", tx_id: null, iso: e.iso, type: "incidente", attended: false };
}

/**
 * Convierte incidentes del hub en alertas de la bandeja (una por tx_id: el deny y el incident de
 * ambos lados son UN suceso) y avisa con un toast solo lo que llega en vivo, al rol que le toca.
 */
export function useAlertWatcher() {
  const events = usePanelEvents();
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
      const { role, demo } = getPanelState();
      const forRole = demo || role === "supervisor" || role === "dpo" || (role === "admin" && a.type === "incidente");
      if (!forRole) continue;
      const iso = a.iso.find((c) => c !== "A.8.15") ?? a.iso[0];
      toast.error(alertTitle(a), {
        description: `${reasonLabel(a.code)}${iso ? ` · ${iso} ${isoLabel(iso)}` : ""} · quedó en la bitácora`,
        duration: 6000,
        toasterId: "panel",
      });
    }
  }, [events]);
}
