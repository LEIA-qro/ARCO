/**
 * Dependencia o firmante elegidos en el selector del Modo demo, por rol. El selector los escribe y
 * `servicio.demo(rol)` los lee: así la pantalla solo pasa el rol.
 */
import { ROLES } from "@/lib/permisos/matriz";
import type { Dependencia, FirmanteId, RolId } from "@/lib/permisos/tipos";

const eleccion = new Map<RolId, { dependencia: Dependencia | null; firmante: FirmanteId | null }>();

export function eleccionDemo(rol: RolId): { dependencia: Dependencia | null; firmante: FirmanteId | null } {
  const r = ROLES[rol];
  const e = eleccion.get(rol);
  return {
    dependencia: e?.dependencia ?? (Array.isArray(r.dependencias) ? r.dependencias[0] : null),
    firmante: e?.firmante ?? (r.dependencias === "firmante" ? "sti" : null),
  };
}

export function elegirDemo(rol: RolId, e: { dependencia?: Dependencia | null; firmante?: FirmanteId | null }): void {
  const prev = eleccionDemo(rol);
  eleccion.set(rol, { dependencia: e.dependencia ?? prev.dependencia, firmante: e.firmante ?? prev.firmante });
}

export type EventoSelector = "clic" | "toque" | "flecha" | "numero" | "enter" | "dobleclic" | "boton";

/**
 * Qué hace cada gesto en el selector del Modo demo. Igual para todos los roles: los que piden
 * dependencia o firmante la muestran al seleccionarse y entran con la elección vigente.
 */
export function accionSelector(e: EventoSelector): "seleccionar" | "entrar" {
  return e === "enter" || e === "dobleclic" || e === "boton" ? "entrar" : "seleccionar";
}
