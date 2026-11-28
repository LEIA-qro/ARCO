"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useHubEvents, useHubStatus } from "@/lib/arco/hooks";
import { enPresentacion, getPanelStore } from "./source";

export function usePanelEvents() {
  return useHubEvents(getPanelStore());
}

export function usePanelHubStatus() {
  return useHubStatus(getPanelStore());
}

/*
 * La búsqueda de la URL como almacén externo. `router.push` a la misma ruta con otra búsqueda (⌘K
 * a una transacción estando ya en la Bitácora) no vuelve a montar la vista: `SincronizaBusqueda`
 * (en el shell, bajo su propio Suspense) avisa del cambio y `useQueryParam` relee. Atrás/Adelante
 * llegan por `popstate`.
 */
const oyentes = new Set<() => void>();

export function avisarCambioDeBusqueda() {
  for (const o of oyentes) o();
}

export function suscribirBusqueda(o: () => void) {
  oyentes.add(o);
  window.addEventListener("popstate", o);
  return () => {
    oyentes.delete(o);
    window.removeEventListener("popstate", o);
  };
}

/** Lee un parámetro de la URL en el cliente (para abrir estados por URL al revisar y ensayar); se actualiza si la búsqueda cambia. */
export function useQueryParam(name: string): string | null {
  return useSyncExternalStore(suscribirBusqueda, () => leerParam(name), () => null);
}

export const leerParam = (name: string) => new URLSearchParams(window.location.search).get(name);

/** Reloj que se actualiza cada `ms` (para horas relativas y cuentas regresivas). */
export function useNow(ms = 1000): number {
  const [n, setN] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setN(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}

export const fmtHora = (msOrS: number) => {
  const ms = msOrS < 1e12 ? msOrS * 1000 : msOrS;
  // en la presentación las horas del guion son fijas: se leen igual en cualquier zona horaria del equipo
  const timeZone = enPresentacion() ? "America/Mexico_City" : undefined;
  return new Date(ms).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false, timeZone });
};
