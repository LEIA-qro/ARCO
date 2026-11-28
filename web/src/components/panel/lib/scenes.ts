"use client";
/** Escenas para preguntas y respuestas (⌘K). Solo cambian lo que contesta la simulación. */
import { toast } from "sonner";
import type { HubEvent } from "@/lib/arco/types";
import { PURPOSE } from "./api";
import { setMock, setPanelState } from "./panel-state";
import { getPanelStore } from "./source";

export interface Scene {
  id: string;
  label: string;
  hint: string;
  run: () => void;
}

function hex32() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

function burst() {
  const store = getPanelStore();
  const ts = Math.floor(Date.now() / 1000);
  const evs: HubEvent[] = [];
  for (let i = 0; i < 24; i++) {
    const tx_id = hex32();
    const base = { ts, purpose_code: PURPOSE, reason: null, tx_id };
    evs.push({ ...base, node: "sejuve", kind: "query_out", peer: "registro_civil", decision: null, iso: ["A.5.14"] });
    evs.push({ ...base, node: "registro_civil", kind: "query_in", peer: "sejuve", decision: "allow", iso: ["A.5.14", "A.5.34", "A.8.15"] });
    evs.push({ ...base, node: "sejuve", kind: "allow", peer: "registro_civil", decision: "allow", iso: ["A.5.14", "A.8.15", "A.8.24"] });
  }
  for (let i = 0; i < 7; i++) {
    const tx_id = hex32();
    evs.push({ ts: ts + 1, node: "sejuve", kind: "deny", peer: null, purpose_code: PURPOSE, decision: "deny", reason: "RATE_LIMIT", tx_id, iso: ["A.5.15", "A.8.15"] });
    evs.push({ ts: ts + 1, node: "sejuve", kind: "incident", peer: null, purpose_code: PURPOSE, decision: "deny", reason: "RATE_LIMIT", tx_id, iso: ["A.5.15", "A.8.16", "A.8.15"] });
  }
  void store.inject(evs, 25);
}

export const SCENES: Scene[] = [
  {
    id: "custodio-apagado",
    label: "Custodio apagado (CEA no responde)",
    hint: "La siguiente verificación espera 5 s a CEA",
    run: () => setMock({ offline: ["cea"] }),
  },
  {
    id: "poliza-revocada",
    label: "Póliza que niega (CEA sin póliza)",
    hint: "CEA contesta POLICY_NO_PURPOSE",
    run: () => setMock({ policyDeny: ["cea"] }),
  },
  {
    id: "limite",
    label: "Límite de consultas (30 de 30)",
    hint: "La siguiente verificación recibe 429",
    run: () => setPanelState({ quotaUsed: 30 }),
  },
  {
    id: "vencida",
    label: "Configuración firmada vencida",
    hint: "El nodo contesta 503 CONFIG_EXPIRED",
    run: () => setMock({ configExpired: true }),
  },
  {
    id: "sin-conexion",
    label: "Sin conexión con el nodo de SEJUVE",
    hint: "La petición no llega",
    run: () => setMock({ nodeDown: true }),
  },
  { id: "rafaga", label: "Ráfaga de consultas (enumeración)", hint: "24 consultas en 1 s y 7 detenidas", run: burst },
  {
    id: "firma",
    label: "Incidente: firma inválida en Registro Civil",
    hint: "BAD_SIGNATURE sin tx_id",
    run: () => {
      void getPanelStore().inject([{ ts: Math.floor(Date.now() / 1000), node: "registro_civil", kind: "incident", peer: "sejuve", purpose_code: null, decision: null, reason: "BAD_SIGNATURE", tx_id: null, iso: ["A.5.24", "A.8.15"] }]);
    },
  },
  {
    id: "restablecer",
    label: "Restablecer escenas",
    hint: "Todo contesta normal; cuota en 3 de 30",
    run: () => {
      setMock({ offline: [], policyDeny: [], configExpired: false, nodeDown: false });
      setPanelState({ quotaUsed: 3, limitUntil: null });
    },
  },
];

export function runScene(id: string) {
  const s = SCENES.find((x) => x.id === id);
  if (!s) return;
  s.run();
  toast(`Escena: ${s.label}`, { description: s.hint, duration: 3500, toasterId: "panel" });
}
