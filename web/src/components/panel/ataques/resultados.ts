"use client";
/**
 * Lo que pasó en cada ataque, en memoria del módulo: sobrevive a salir y volver a Ataques (como la
 * simulación conserva lo que dejaron), pero no a recargar. Es de la sesión: al cerrarla, entrar con
 * otra o empezar el escenario de nuevo (`sessionStart`), todo vuelve a "listo".
 */
import { useSyncExternalStore } from "react";
import { sesionActual, type Sesion } from "@/lib/sesion/sesion";
import { getPanelState } from "../lib/panel-state";

export type AtaqueId = "predial" | "rafaga" | "firma" | "borrado";

export interface Registro {
  href: string;
  /** "Bitácora de SEJUVE" */
  donde: string;
  /** "tx 6a16514d9b6d…" (mono) */
  texto?: string;
}

export interface Observado {
  /** true = la defensa lo detuvo (o lo detectó) */
  ok: boolean;
  texto: string;
  /** dónde quedó: enlaces a la bitácora (o a Integridad, para un borrado) */
  registros: Registro[];
}

export type Estado =
  | { fase: "listo" }
  | { fase: "corriendo" }
  | { fase: "hecho"; obs: Observado }
  | { fase: "error"; texto: string }
  /** solo el borrado: se deshizo y la cadena se volvió a revisar */
  | { fase: "restaurado"; texto: string };

export type Resultados = Record<AtaqueId, Estado>;

export const LISTO: Resultados = { predial: { fase: "listo" }, rafaga: { fase: "listo" }, firma: { fase: "listo" }, borrado: { fase: "listo" } };

let res: Resultados = LISTO;
/** tx del último "Propósito no autorizado": el siguiente borrado la usa */
let ultimoTx: string | null = null;
let dueno: { sesion: Sesion | null; inicio: number | null } | null = null;
const listeners = new Set<() => void>();

/** Si cambió la sesión o el escenario empezó de nuevo, lo guardado ya no es de esta sesión. */
function vigente() {
  const sesion = sesionActual();
  const inicio = getPanelState().sessionStart;
  if (dueno && (dueno.sesion !== sesion || dueno.inicio !== inicio)) {
    res = LISTO;
    ultimoTx = null;
  }
  dueno = { sesion, inicio };
}

export function getResultados(): Resultados {
  vigente();
  return res;
}

export function setResultado(id: AtaqueId, e: Estado) {
  vigente();
  res = { ...res, [id]: e };
  listeners.forEach((l) => l());
}

export function getUltimoTx(): string | null {
  vigente();
  return ultimoTx;
}

export function setUltimoTx(tx: string | null) {
  vigente();
  ultimoTx = tx;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useResultados(): Resultados {
  return useSyncExternalStore(subscribe, getResultados, () => LISTO);
}
