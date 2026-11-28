/**
 * A dónde lleva "Cambiar de rol" desde cualquier superficie (#74). Solo existe en modo demo: lleva al
 * selector del acceso con el rol actual preseleccionado (no entra solo). Una sesión real del backend
 * o el portal ciudadano público sin sesión no reciben un cambio de rol preautenticado: null.
 */
import type { Sesion } from "./sesion";

export function rutaCambioRol(s: Pick<Sesion, "origen" | "rol"> | null): string | null {
  return s?.origen === "demo" ? `/acceso/?demo=${s.rol}` : null;
}
