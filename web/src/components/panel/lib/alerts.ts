"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { rutaDeSuceso, veAlertas } from "@/lib/permisos/derivar";
import { sesionActual } from "@/lib/sesion/sesion";
import { usePanelEvents } from "./hooks";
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
    return { id: `tx:${e.tx_id}`, at: e.ts * 1000, node, peer: node === "sejuve" && !e.peer ? null : e.node === node ? e.peer : e.node, code: e.reason ?? "", tx_id: e.tx_id, iso: e.iso, type: "alerta", attended: false };
  }
  return { id: `sec:${e.ts}:${e.node}:${e.reason}`, at: e.ts * 1000, node: e.node, peer: e.peer, code: e.reason ?? "", tx_id: null, iso: e.iso, type: "incidente", attended: false };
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
