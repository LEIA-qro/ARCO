"use client";
/**
 * Escenas para preguntas y respuestas (⌘K). Solo cambian lo que contesta la simulación. Los ataques
 * (ráfaga, firma inválida) no son escenas: se lanzan desde Ataques, que dice qué pasó.
 */
import { toast } from "sonner";
import type { HubEvent } from "@/lib/arco/types";
import { PURPOSE, VerifyFailed } from "./api";
import { getPanelState, setMock, setPanelState } from "./panel-state";
import { getPanelStore } from "./source";

export interface Scene {
  id: string;
  label: string;
  hint: string;
  /** cambia lo que ve la operadora al verificar: no se ofrece en Ataques */
  operador: boolean;
  run: () => void;
}

function hex32() {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** Lo que una escena de ataque dejó registrado: código, transacción (si la hay) y nodo de la bitácora. */
export interface RegistroAtaque {
  code: string;
  tx_id: string | null;
  node: "sejuve" | "registro_civil" | "cea" | "finanzas";
  /** cuántas consultas se detuvieron (la ráfaga); 1 en los demás */
  detenidas: number;
}

/** 24 consultas en 1 s; las 7 que pasan del límite se detienen en SEJUVE con RATE_LIMIT. */
async function burst(): Promise<RegistroAtaque> {
  const store = getPanelStore();
  // las 24 salen del nodo de SEJUVE: sin conexión no sale ninguna
  if (getPanelState().mock.nodeDown) throw new VerifyFailed({ kind: "sin_conexion" });
  const ts = Math.floor(Date.now() / 1000);
  const evs: HubEvent[] = [];
  for (let i = 0; i < 24; i++) {
    const tx_id = hex32();
    const base = { ts, purpose_code: PURPOSE, reason: null, tx_id };
    evs.push({ ...base, node: "sejuve", kind: "query_out", peer: "registro_civil", decision: null, iso: ["A.5.14"] });
    evs.push({ ...base, node: "registro_civil", kind: "query_in", peer: "sejuve", decision: "allow", iso: ["A.5.14", "A.5.34", "A.8.15"] });
    evs.push({ ...base, node: "sejuve", kind: "allow", peer: "registro_civil", decision: "allow", iso: ["A.5.14", "A.8.15", "A.8.24"] });
  }
  const detenidas: string[] = [];
  for (let i = 0; i < 7; i++) {
    const tx_id = hex32();
    detenidas.push(tx_id);
    evs.push({ ts: ts + 1, node: "sejuve", kind: "deny", peer: null, purpose_code: PURPOSE, decision: "deny", reason: "RATE_LIMIT", tx_id, iso: ["A.5.15", "A.8.15"] });
    evs.push({ ts: ts + 1, node: "sejuve", kind: "incident", peer: null, purpose_code: PURPOSE, decision: "deny", reason: "RATE_LIMIT", tx_id, iso: ["A.5.15", "A.8.16", "A.8.15"] });
  }
  await store.inject(evs, 25);
  return { code: "RATE_LIMIT", tx_id: detenidas[0], node: "sejuve", detenidas: detenidas.length };
}

/** Registro Civil recibe una consulta con firma inválida: incidente sin tx_id. */
async function badSignature(): Promise<RegistroAtaque> {
  await getPanelStore().inject([{ ts: Math.floor(Date.now() / 1000), node: "registro_civil", kind: "incident", peer: "sejuve", purpose_code: null, decision: null, reason: "BAD_SIGNATURE", tx_id: null, iso: ["A.5.24", "A.8.15"] }]);
  return { code: "BAD_SIGNATURE", tx_id: null, node: "registro_civil", detenidas: 1 };
}

/** Ataques que solo existen en la simulación; `/panel/ataques` los lanza y lee lo que registraron. */
export const ataquesSimulados = { rafaga: burst, firma: badSignature } as const;

export const SCENES: Scene[] = [
  {
    id: "custodio-apagado",
    operador: true,
    label: "CEA no responde",
    hint: "La siguiente verificación espera 5 s a CEA",
    run: () => setMock({ offline: ["cea"] }),
  },
  {
    id: "poliza-revocada",
    operador: true,
    label: "CEA sin política",
    hint: "CEA contesta que no hay política para ese propósito",
    run: () => setMock({ policyDeny: ["cea"] }),
  },
  {
    id: "limite",
    operador: true,
    label: "Límite de consultas",
    hint: "La siguiente verificación se detiene por límite de consultas",
    run: () => setPanelState({ quotaUsed: 30 }),
  },
  {
    id: "vencida",
    operador: true,
    label: "Configuración firmada vencida",
    hint: "El nodo rechaza consultas hasta renovar el registro",
    run: () => setMock({ configExpired: true }),
  },
  {
    id: "sin-conexion",
    operador: true,
    label: "Nodo SEJUVE sin conexión",
    hint: "La petición no llega",
    run: () => setMock({ nodeDown: true }),
  },
  {
    id: "restablecer",
    operador: false,
    label: "Restablecer escenas",
    hint: "Todo contesta normal; cuota en 0",
    run: () => {
      setMock({ offline: [], policyDeny: [], configExpired: false, nodeDown: false });
      setPanelState({ quotaUsed: 0, limitUntil: null });
    },
  },
];

export function runScene(id: string) {
  const s = SCENES.find((x) => x.id === id);
  if (!s) return;
  s.run();
  toast(`Escena: ${s.label}`, { description: s.hint, duration: 3500, toasterId: "panel" });
}
