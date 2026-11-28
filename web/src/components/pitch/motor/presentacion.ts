"use client";
/**
 * Reloj compartido de la presentación encadenada (`/pitch/`).
 *
 * El gancho arranca un contador con el primer clic y el cierre vuelve a él: las dos escenas tienen que
 * leer EL MISMO instante de arranque. La presentación lo publica por este contexto y `EscenaViva` lo usa
 * como `cuadro.pitch` (segundos desde aquel clic) y marca `cuadro.presentacion`. Fuera de `/pitch/` (el
 * laboratorio) el contexto no existe y todo sigue como antes: reloj por pestaña en `parametros.ts`.
 */
import { createContext } from "react";

export interface RelojCompartido {
  /** ms epoch del primer clic de la presentación; null si todavía no arranca. Se lee en cada cuadro. */
  origen: () => number | null;
}

export const RelojPresentacion = createContext<RelojCompartido | null>(null);
