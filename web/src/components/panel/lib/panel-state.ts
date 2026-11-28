"use client";
/**
 * Estado del panel que no es del hub: rol de la sesión (en modo demo, preautenticada), bandeja de
 * alertas, trámites de la sesión, cuota y los interruptores de las escenas de demo.
 * Vive en memoria de la pestaña (sessionStorage para rol y trámites): sin #15/#16 no hay dónde
 * persistirlo, y la interfaz lo dice en vez de fingir.
 */
import { useSyncExternalStore } from "react";
import type { NodeId } from "@/lib/arco/types";
import { isRoleId, type RoleId } from "./roles";

export interface AlertItem {
  id: string;
  /** ms epoch de cuando llegó */
  at: number;
  node: string;
  peer: string | null;
  code: string;
  tx_id: string | null;
  iso: string[];
  /** alerta de una consulta bloqueada (deny + incident) o incidente de seguridad sin tx_id */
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
  hydrated: boolean;
  role: RoleId;
  /** en el escenario el rol en pantalla puede ser "Cliente alterado" (no es un rol del sistema) */
  persona: "rol" | "cliente_alterado";
  demo: boolean;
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
  role: "operador",
  persona: "rol",
  demo: true,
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

const KEY = "arco.panel.sesion";

function persist() {
  if (typeof window === "undefined" || !state.hydrated) return;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ role: state.role, demo: state.demo, tramites: state.tramites, quotaUsed: state.quotaUsed }));
  } catch {
    /* sin almacenamiento: queda en memoria */
  }
}

/** Una sola vez, en el cliente: lee la sesión guardada y los parámetros de revisión (`?rol=`, `?demo=0`). */
export function hydratePanelState() {
  if (state.hydrated || typeof window === "undefined") return;
  let saved: Partial<PanelState> = {};
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
  } catch {
    saved = {};
  }
  const q = new URLSearchParams(window.location.search);
  const rol = q.get("rol");
  const demo = q.get("demo");
  state = {
    ...state,
    role: isRoleId(rol) ? rol : isRoleId(saved.role ?? null) ? (saved.role as RoleId) : state.role,
    demo: demo === "0" ? false : demo === "1" ? true : saved.demo ?? state.demo,
    tramites: Array.isArray(saved.tramites) ? saved.tramites : [],
    quotaUsed: typeof saved.quotaUsed === "number" ? saved.quotaUsed : state.quotaUsed,
    hydrated: true,
  };
  persist();
  emit();
}

export function setRole(role: RoleId) {
  setPanelState({ role, persona: "rol" });
}

export function addAlert(a: AlertItem) {
  setPanelState((s) => (s.alerts.some((x) => x.id === a.id) ? {} : { alerts: [a, ...s.alerts].slice(0, 200) }));
}

export function attendAlert(id: string, note: string) {
  setPanelState((s) => ({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, attended: true, note } : a)) }));
}

export function addTramite(t: Tramite) {
  setPanelState((s) => ({ tramites: [t, ...s.tramites.filter((x) => x.id !== t.id)].slice(0, 100) }));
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
    quotaUsed: 0,
    limitUntil: null,
    mock: { offline: [], policyDeny: [], configExpired: false, nodeDown: false },
  });
}

// En el cliente se hidrata al cargar el módulo: el primer render después de la hidratación de
// React ya trae el rol y los parámetros de revisión, sin esperar a un efecto.
if (typeof window !== "undefined") hydratePanelState();
