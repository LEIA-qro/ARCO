/**
 * Hooks de datos para componentes cliente ("use client"). Durante el prerender estático
 * devuelven la instantánea de servidor (lista vacía, estado "conectando") y se hidratan solos.
 *
 * Almacén por defecto: el SSE real del hub. Con `NEXT_PUBLIC_ARCO_MOCK=1` (en el entorno de
 * `npm run dev` o del build) usa el generador sintético de mock.ts. También se puede pasar un
 * almacén propio como argumento.
 */
import { useSyncExternalStore } from "react";

import { createHubStore, type HubStatus, type HubStore } from "./events";
import { createMockHubStore } from "./mock";
import type { HubEvent } from "./types";

let defaultStore: HubStore | null = null;

/** Singleton del almacén por defecto (se crea al primer uso, solo en el navegador). */
export function getHubStore(): HubStore {
  if (!defaultStore) {
    defaultStore = process.env.NEXT_PUBLIC_ARCO_MOCK === "1" ? createMockHubStore() : createHubStore();
  }
  return defaultStore;
}

/** Eventos en vivo, en orden de llegada. La identidad del arreglo cambia solo si llegan nuevos. */
export function useHubEvents(store?: HubStore): readonly HubEvent[] {
  const s = store ?? getHubStore();
  return useSyncExternalStore(s.subscribe, s.getEvents, s.getServerEvents);
}

/** Estado de la conexión con /events (`conectando | abierto | reconectando | sin_conexion`). */
export function useHubStatus(store?: HubStore): HubStatus {
  const s = store ?? getHubStore();
  return useSyncExternalStore(s.subscribe, s.getStatus, s.getServerStatus);
}
