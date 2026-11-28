"use client";
import { useEffect, useState } from "react";
import { useHubEvents, useHubStatus } from "@/lib/arco/hooks";
import { getPanelStore } from "./source";

export function usePanelEvents() {
  return useHubEvents(getPanelStore());
}

export function usePanelHubStatus() {
  return useHubStatus(getPanelStore());
}

/** Lee un parámetro de la URL en el cliente (para abrir estados por URL al revisar y ensayar). */
export function useQueryParam(name: string): string | null {
  const [v, setV] = useState<string | null>(null);
  useEffect(() => {
    setV(new URLSearchParams(window.location.search).get(name));
  }, [name]);
  return v;
}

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
  return new Date(ms).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
};
