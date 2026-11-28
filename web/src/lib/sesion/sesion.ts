"use client";
/**
 * La sesión de quien usa el panel: rol, dependencia y de dónde salió (backend real o modo demo).
 *
 * - Backend (`origen: "backend"`): `POST /api/officer/auth/login` → `desdeLogin()`. El bearer vive
 *   SOLO en memoria de la pestaña; en sessionStorage queda el resto (rol, officer_ref, propósitos)
 *   para que la guarda sepa a dónde mandar al recargar. Con hub, recargar pierde el token y se
 *   vuelve a pedir el acceso (`motivo=expirada`).
 * - Demo (`origen: "demo"`): solo con la simulación (`fuente=mock`). Se entra por la pestaña Modo
 *   demo del acceso o, para revisión, con `?rol=<rol>&dep=<dependencia>&firmante=<id>` en la URL.
 *   `?demo=0` crea la misma sesión pero sin modo demo (para ver la guarda de las vistas de demo).
 *
 * El escenario puede mostrar a otro actor en el indicador con `actuarComo()` sin tocar la sesión.
 */
import { createContext, useContext, useSyncExternalStore } from "react";
import { logout, setAuth, type LoginResponse } from "@/lib/arco/client";
import { propositosDe } from "@/lib/arco/config-firmada";
import { NODE_IDS } from "@/lib/arco/types";
import { readSource } from "@/components/panel/lib/source";
import { ROLES } from "@/lib/permisos/matriz";
import { ROL_IDS, type Dependencia, type FirmanteId, type RolBackend, type RolId } from "@/lib/permisos/tipos";

export interface Sesion {
  rol: RolId;
  dependencia: Dependencia | null;
  firmante: FirmanteId | null;
  officer_ref: string | null;
  purpose_codes: string[];
  origen: "backend" | "demo";
  /** bearer, solo origen "backend" */
  token: string | null;
  /** ms epoch (login devuelve expires_in: 1800) */
  expira: number | null;
  /** demo_label del backend ("Modo demo" si ARCO_DEMO_MODE=1) */
  etiquetaDemo: string | null;
}

export const ROL_DEL_BACKEND: Record<RolBackend, RolId> = {
  operador_tramite: "operador",
  supervisor_area: "supervisor",
  dpo: "dpo",
  admin_nodo: "admin",
};

export const FIRMANTE_IDS = ["sti", "dpo_sejuve", "dpo_registro_civil", "dpo_cea"] as const satisfies readonly FirmanteId[];

/** Cómo se nombra cada firmante en pantalla. */
export const FIRMANTE_LABELS: Record<FirmanteId, string> = {
  sti: "STI",
  dpo_sejuve: "DPO SEJUVE",
  dpo_registro_civil: "DPO Registro Civil",
  dpo_cea: "DPO CEA",
};

export const SESION_KEY = "arco.sesion";

export function isRolId(v: unknown): v is RolId {
  return typeof v === "string" && (ROL_IDS as readonly string[]).includes(v);
}
export function isDependencia(v: unknown): v is Dependencia {
  return typeof v === "string" && (NODE_IDS as readonly string[]).includes(v);
}
export function isFirmanteId(v: unknown): v is FirmanteId {
  return typeof v === "string" && (FIRMANTE_IDS as readonly string[]).includes(v);
}

/** "sejuve:op:3f9a…" → "sejuve" (node/auth.py: `f"{node_id}:op:{new_id()}"`, para cualquier rol). */
export function dependenciaDeOfficerRef(ref: string): Dependencia | null {
  const pre = ref.split(":")[0];
  return isDependencia(pre) ? pre : null;
}

/** Respuesta del login → sesión. Un rol que la web no conoce es un error, no un rol por defecto. */
export function desdeLogin(r: LoginResponse, ahoraMs: number): Sesion {
  const rol = ROL_DEL_BACKEND[r.role];
  if (!rol) throw new Error(`rol desconocido del backend: ${String(r.role)}`);
  return {
    rol,
    // el proxy del hub solo llega a SEJUVE (hub/app.py:83): sin prefijo legible, es SEJUVE
    dependencia: dependenciaDeOfficerRef(r.officer_ref) ?? "sejuve",
    firmante: null,
    officer_ref: r.officer_ref,
    purpose_codes: [...r.purpose_codes],
    origen: "backend",
    token: r.access_token,
    expira: ahoraMs + r.expires_in * 1000,
    etiquetaDemo: r.demo_label ?? null,
  };
}

/** Sesión del modo demo. Los roles sin dependencia la ignoran; los de nodo toman la primera si falta. */
export function sesionDemo(rol: RolId, dep: Dependencia | null, firmante?: FirmanteId): Sesion {
  const r = ROLES[rol];
  const dependencia = Array.isArray(r.dependencias) ? (dep && r.dependencias.includes(dep) ? dep : r.dependencias[0]) : null;
  return {
    rol,
    dependencia,
    firmante: r.dependencias === "firmante" ? (firmante ?? "sti") : null,
    officer_ref: r.backend && dependencia ? `${dependencia}:op:demo` : null,
    purpose_codes: rol === "operador" && dependencia ? propositosDe(dependencia) : [],
    origen: "demo",
    token: null,
    expira: null,
    etiquetaDemo: "Modo demo",
  };
}

/**
 * Parámetros de revisión: `?rol=` crea una sesión demo (`&dep=`, `&firmante=`); con `&demo=0`, la
 * misma sesión sin modo demo. Con la fuente hub no hay modo demo: se ignora.
 */
export function sesionDeRevision(search: string, fuente: "mock" | "hub"): Sesion | null {
  if (fuente === "hub") return null;
  const q = new URLSearchParams(search);
  const rol = q.get("rol");
  if (!isRolId(rol)) return null;
  const dep = q.get("dep");
  const firm = q.get("firmante");
  const s = sesionDemo(rol, isDependencia(dep) ? dep : null, isFirmanteId(firm) ? firm : undefined);
  return q.get("demo") === "0" ? { ...s, origen: "backend", etiquetaDemo: null } : s;
}

function valida(v: unknown): v is Sesion {
  if (typeof v !== "object" || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    isRolId(s.rol) &&
    (s.dependencia === null || isDependencia(s.dependencia)) &&
    (s.firmante === null || isFirmanteId(s.firmante)) &&
    (s.origen === "backend" || s.origen === "demo") &&
    Array.isArray(s.purpose_codes) &&
    (s.expira === null || typeof s.expira === "number")
  );
}

// ---------------------------------------------------------------- almacén

let actual: Sesion | null = null;
let cargada = false;
/** por qué no hay sesión: la había y venció o se perdió el token al recargar */
let perdida: "expirada" | "salida" | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function persistir(s: Sesion | null) {
  try {
    if (s) sessionStorage.setItem(SESION_KEY, JSON.stringify({ ...s, token: null }));
    else sessionStorage.removeItem(SESION_KEY);
  } catch {
    /* sin almacenamiento: queda en memoria */
  }
}

/** La sesión guardada en la pestaña. Vencida, o con hub y sin token (se recargó), → null. */
export function cargarSesion(ahoraMs = Date.now(), fuente: "mock" | "hub" = readSource()): Sesion | null {
  let raw: unknown = null;
  try {
    raw = JSON.parse(sessionStorage.getItem(SESION_KEY) ?? "null");
  } catch {
    raw = null;
  }
  if (!valida(raw)) return null;
  const s: Sesion = { ...raw, token: null };
  if (s.expira !== null && s.expira <= ahoraMs) {
    perdida = "expirada";
    return null;
  }
  if (s.origen === "backend" && fuente === "hub") {
    perdida = "expirada";
    return null;
  }
  return s;
}

export function guardarSesion(s: Sesion): void {
  actual = s;
  cargada = true;
  perdida = null;
  persistir(s);
  emit();
}

function borrar(motivo: "expirada" | "salida" | null) {
  actual = null;
  perdida = motivo;
  actorOverride = null;
  persistir(null);
  emit();
}

/**
 * Cierra la sesión: revoca el bearer en el nodo si lo hay (sin esperar a que conteste bien) y la
 * borra. La guarda ve `motivoSinSesion() === "salida"` y lleva a `/acceso?motivo=salida`.
 */
export async function cerrarSesion(): Promise<void> {
  const token = actual?.token;
  if (token) {
    try {
      await logout({ timeoutMs: 3000 });
    } catch {
      /* el token vence solo a los 30 min; la pestaña lo olvida ya */
    }
  }
  borrar("salida");
}

/** La sesión actual, fuera de React. */
export function sesionActual(): Sesion | null {
  return actual && vencida(actual) ? null : actual;
}

function vencida(s: Sesion) {
  return s.expira !== null && s.expira <= Date.now();
}

/** Por qué no hay sesión, o null. Lo usa la guarda para el aviso del acceso (`?motivo=`). */
export function motivoSinSesion(): "expirada" | "salida" | null {
  return perdida ?? (actual && vencida(actual) ? "expirada" : null);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/**
 * Sesión puesta desde afuera para un subárbol (`<SesionInyectada value={…}>`): quien lo monta decide
 * la sesión (o `null`, sin sesión) y la de la pestaña ni se lee ni se toca. Lo usa el arnés del pitch
 * para montar el panel con una sesión de guion. Sin proveedor (`undefined`), todo sigue igual.
 */
export const SesionInyectada = createContext<Sesion | null | undefined>(undefined);

export function useSesion(): Sesion | null {
  const inyectada = useContext(SesionInyectada);
  const deLaPestana = useSyncExternalStore(subscribe, sesionActual, () => null);
  return inyectada === undefined ? deLaPestana : inyectada;
}

/** false durante el render del servidor y la hidratación: la guarda no decide hasta que sea true. */
export function useSesionCargada(): boolean {
  const inyectada = useContext(SesionInyectada);
  const lista = useSyncExternalStore(subscribe, () => cargada, () => false);
  return inyectada === undefined ? lista : true;
}

// ---------------------------------------------------------------- actor del escenario

let actorOverride: { rol: RolId; etiqueta: string | null } | null = null;
let actorSnap: { rol: RolId; dependencia: Dependencia | null; etiqueta: string | null } | null = null;

/** Solo el escenario: muestra a otro actor en el indicador sin cambiar la sesión. null = vuelve a la sesión. */
export function actuarComo(rol: RolId | null, etiqueta?: string): void {
  actorOverride = rol ? { rol, etiqueta: etiqueta ?? null } : null;
  emit();
}

function actorActual() {
  const s = actual;
  const rol = actorOverride?.rol ?? s?.rol ?? "operador";
  const r = ROLES[rol];
  const dependencia = actorOverride ? (Array.isArray(r.dependencias) ? (s?.dependencia && r.dependencias.includes(s.dependencia) ? s.dependencia : r.dependencias[0]) : null) : (s?.dependencia ?? null);
  const etiqueta = actorOverride?.etiqueta ?? null;
  if (!actorSnap || actorSnap.rol !== rol || actorSnap.dependencia !== dependencia || actorSnap.etiqueta !== etiqueta) actorSnap = { rol, dependencia, etiqueta };
  return actorSnap;
}

/** Quién aparece en el indicador: el actor del escenario si lo hay; si no, la sesión. */
export function useActor(): { rol: RolId; dependencia: Dependencia | null; etiqueta: string | null } {
  return useSyncExternalStore(subscribe, actorActual, actorActual);
}

/** true mientras el escenario actúa por otro. */
export function useActuando(): boolean {
  return useSyncExternalStore(subscribe, () => actorOverride !== null, () => false);
}

// ---------------------------------------------------------------- arranque en el cliente

function volverAlAcceso() {
  borrar("expirada");
  const p = window.location.pathname.replace(/\/+$/, "");
  if (p === "/acceso") return;
  window.location.replace(`/acceso/?motivo=expirada&volver=${encodeURIComponent(p)}`);
}

/** Una vez al cargar el módulo: `?rol=` de revisión o la sesión de la pestaña, y el bearer al cliente. */
function iniciar() {
  const fuente = readSource();
  const rev = sesionDeRevision(window.location.search, fuente);
  if (rev) {
    actual = rev;
    persistir(rev);
  } else actual = cargarSesion(Date.now(), fuente);
  cargada = true;
  setAuth({ token: () => sesionActual()?.token ?? null, onAuthRequired: volverAlAcceso });
}

if (typeof window !== "undefined") iniciar();
