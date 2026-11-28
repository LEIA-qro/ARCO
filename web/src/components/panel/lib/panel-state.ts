"use client";
/**
 * Estado del panel que no es del hub: bandeja de alertas, trámites de la sesión, cuota y los
 * interruptores de las escenas de demo. El rol y el modo demo NO viven aquí: son de la sesión
 * (`@/lib/sesion/sesion`). Vive en memoria de la pestaña (sessionStorage para trámites y cuota): no
 * hay endpoint de expedientes, y la interfaz lo dice con `<Desfase id="nota-local">`.
 */
import { useSyncExternalStore } from "react";
import type { NodeId } from "@/lib/arco/types";

export interface AlertItem {
  id: string;
  /** ms epoch del suceso (el ts del evento: la misma hora que la bitácora) */
  at: number;
  node: string;
  peer: string | null;
  code: string;
  tx_id: string | null;
  iso: string[];
  /** propósito de la consulta (`purpose_code` del evento); null en los incidentes técnicos */
  purpose?: string | null;
  /** alerta = consulta bloqueada que alguien debe revisar (deny + incident, con tx_id); incidente = falla técnica (sin tx_id) */
  type: "alerta" | "incidente";
  attended: boolean;
  note?: string;
}

export type TramiteSummary = "confirmado" | "revision" | "bloqueado" | "pendiente";

export interface Tramite {
  id: string;
  at: number;
  folio: string;
  curpMasked: string;
  summary: TramiteSummary;
  text: string;
  review: boolean;
  txIds: string[];
}

export interface MockSwitches {
  /** custodios que no contestan (escena "custodio apagado") */
  offline: NodeId[];
  /** custodios que niegan por póliza (escena "póliza revocada") */
  policyDeny: NodeId[];
  /** la configuración firmada venció (503 CONFIG_EXPIRED) */
  configExpired: boolean;
  /** el nodo de SEJUVE no contesta (fetch falla) */
  nodeDown: boolean;
}

export interface ChainCheck {
  at: number;
  ok: boolean;
  checked: number;
  breakAt: number | null;
  /** hora (s) de la entrada que falta */
  breakTs?: number | null;
}

export interface PanelState {
  /** true en el cliente tras leer sessionStorage (al cargar el módulo) */
  hydrated: boolean;
  alerts: AlertItem[];
  tramites: Tramite[];
  quotaUsed: number;
  quotaLimit: number;
  /** ms epoch del 429 más reciente, para la cuenta regresiva */
  limitUntil: number | null;
  mock: MockSwitches;
  /** inicio de la sesión de demo: las cifras cuentan desde aquí. No borra bitácoras. */
  sessionStart: number | null;
  /** entradas de la bitácora de SEJUVE borradas "directamente en la base" (escena 3) */
  tampered: { tx_id: string; seq: number }[];
  chainChecks: ChainCheck[];
}

const initial: PanelState = {
  hydrated: false,
  alerts: [],
  tramites: [],
  quotaUsed: 0,
  quotaLimit: 30,
  limitUntil: null,
  mock: { offline: [], policyDeny: [], configExpired: false, nodeDown: false },
  sessionStart: null,
  tampered: [],
  chainChecks: [],
};

let state: PanelState = initial;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function getPanelState(): PanelState {
  return state;
}

export function setPanelState(patch: Partial<PanelState> | ((s: PanelState) => Partial<PanelState>)) {
  const p = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...p };
  persist();
  emit();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function usePanelState(): PanelState {
  return useSyncExternalStore(subscribe, getPanelState, () => initial);
}

const KEY = "arco.panel.estado";

function persist() {
  if (typeof window === "undefined" || !state.hydrated) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ tramites: state.tramites, quotaUsed: state.quotaUsed, limitUntil: state.limitUntil }));
  } catch {
    /* sin almacenamiento: queda en memoria */
  }
}

/** Una sola vez, en el cliente: trámites y cuota guardados en la pestaña. */
function hydrate() {
  if (state.hydrated || typeof window === "undefined") return;
  let saved: Partial<PanelState> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    sessionStorage.removeItem("arco.panel.sesion"); // clave vieja: el rol ahora vive en arco.sesion
  } catch {
    saved = {};
  }
  state = {
    ...state,
    tramites: Array.isArray(saved.tramites) ? saved.tramites : [],
    quotaUsed: typeof saved.quotaUsed === "number" ? saved.quotaUsed : state.quotaUsed,
    // la espera del límite sigue tras recargar (si ya pasó, la libera el siguiente envío)
    limitUntil: typeof saved.limitUntil === "number" ? saved.limitUntil : null,
    hydrated: true,
  };
  persist();
  emit();
}

export function addAlert(a: AlertItem) {
  setPanelState((s) => (s.alerts.some((x) => x.id === a.id) ? {} : { alerts: [a, ...s.alerts].slice(0, 200) }));
}

export function attendAlert(id: string, note: string) {
  attendAlerts([id], note);
}

/** Cierra varias de una vez con la misma nota (una ráfaga agrupada se atiende junta). */
export function attendAlerts(ids: string[], note: string) {
  const set = new Set(ids);
  setPanelState((s) => ({ alerts: s.alerts.map((a) => (set.has(a.id) ? { ...a, attended: true, note } : a)) }));
}

/** Un folio es un trámite: verificarlo otra vez (p. ej. al agregar la cuenta de la CEA) reemplaza su fila con el
 *  resultado nuevo, conserva la marca de revisión y junta las transacciones (#93). */
export function addTramite(t: Tramite) {
  setPanelState((s) => {
    const prev = s.tramites.find((x) => x.folio === t.folio);
    const fila = prev ? { ...t, review: prev.review || t.review, txIds: [...new Set([...t.txIds, ...prev.txIds])] } : t;
    return { tramites: [fila, ...s.tramites.filter((x) => x.id !== t.id && x.folio !== t.folio)].slice(0, 100) };
  });
}

export function markReview(id: string, review = true) {
  setPanelState((s) => ({ tramites: s.tramites.map((t) => (t.id === id ? { ...t, review } : t)) }));
}

export function setMock(patch: Partial<MockSwitches>) {
  setPanelState((s) => ({ mock: { ...s.mock, ...patch } }));
}

export function resetDemoSession() {
  setPanelState({
    sessionStart: Date.now(),
    tampered: [],
    chainChecks: [],
    alerts: [],
    // la cuota y el límite son de la operadora: el Escenario no los gasta (useVerify registra=false) ni los borra
    mock: { offline: [], policyDeny: [], configExpired: false, nodeDown: false },
  });
}

/** Al cerrar sesión: nada de lo que hizo la sesión anterior queda en la pestaña. */
export function clearPanelSession() {
  setPanelState({ alerts: [], tramites: [], quotaUsed: 0, limitUntil: null, tampered: [], chainChecks: [], sessionStart: null });
}

// En el cliente se hidrata al cargar el módulo: el primer render después de la hidratación de
// React ya trae los trámites, sin esperar a un efecto.
if (typeof window !== "undefined") hydrate();
