/**
 * Lo que la UI deriva de la matriz: menú, inicio, permisos y el veredicto de una ruta para una
 * sesión. Funciones puras: el shell (`components/panel/shell/*`) solo las aplica.
 */
import type { Sesion } from "@/lib/sesion/sesion";
import { ACCIONES, PERMISOS, ROLES } from "./matriz";
import { ROL_IDS, type Acceso, type AccionId, type Alcance, type DesfaseId, type PermisoAccion, type RecursoId, type RolId, type Vista } from "./tipos";
import { VISTAS } from "./vistas";

export type Veredicto =
  | { tipo: "ok"; vista: Vista; alcance: Alcance; desfase?: DesfaseId }
  /** → /acceso?volver=<ruta> */
  | { tipo: "sin_sesion" }
  /** → <SinPermiso> */
  | { tipo: "no_es_tuya"; duenos: RolId[] }
  | { tipo: "solo_demo" }
  /** ciudadano o auditor en /panel → su superficie */
  | { tipo: "otra_superficie"; destino: string }
  /** ruta fuera de VISTAS (/acceso, /panel, /mis-datos) */
  | { tipo: "libre" };

export const ORDEN_ALCANCE: Record<Alcance, number> = { propio: 0, equipo: 1, nodo: 2, red: 3 };

/** "/panel/bitacora/?q=x#y" → "/panel/bitacora" */
export function normalizarRuta(ruta: string): string {
  const sinQuery = ruta.split(/[?#]/)[0];
  return sinQuery.replace(/\/+$/, "") || "/";
}

/** La vista de una ruta (la ruta exacta o una subruta suya). */
export function vistaDe(ruta: string): Vista | null {
  const p = normalizarRuta(ruta);
  return VISTAS.find((v) => p === v.ruta || p.startsWith(`${v.ruta}/`)) ?? null;
}

/** Vistas del funcionario que ve el rol, en el orden de su menú. Ciudadano y auditor: []. */
export function menuDe(rol: RolId): Vista[] {
  return VISTAS.filter((v) => v.superficie === "funcionario" && v.roles[rol]).sort((a, b) => (a.roles[rol]!.orden ?? 0) - (b.roles[rol]!.orden ?? 0));
}

/** Grupo Demo de la barra: solo con sesión de origen "demo" y un rol del panel. */
export function menuDemo(s: Pick<Sesion, "origen" | "rol">): Vista[] {
  if (s.origen !== "demo" || ROLES[s.rol].superficie !== "funcionario") return [];
  return VISTAS.filter((v) => v.superficie === "demo");
}

export function inicioDe(rol: RolId): string {
  return ROLES[rol].inicio;
}

export function acceso(rol: RolId, recurso: RecursoId): Acceso {
  return PERMISOS[rol][recurso];
}

/** null si la matriz no le da esa acción al rol. */
export function puede(rol: RolId, accion: AccionId): PermisoAccion | null {
  const p = ACCIONES[rol][accion];
  return p && p.acceso.nivel !== "ninguno" ? p : null;
}

/** El rol ve pendientes de alertas o incidentes (contador del menú y avisos en vivo). */
export function veAlertas(rol: RolId): boolean {
  return menuDe(rol).some((v) => v.recurso === "O5");
}

/** Dónde ve el rol un suceso avisado: la transacción en su bitácora o en eventos; si no, su bandeja. */
export function rutaDeSuceso(rol: RolId, tx_id: string | null): string | null {
  const menu = menuDe(rol);
  const tiene = (ruta: string) => menu.some((v) => v.ruta === ruta);
  if (tx_id && tiene("/panel/bitacora")) return `/panel/bitacora?q=${tx_id}`;
  if (tx_id && tiene("/panel/eventos")) return `/panel/eventos?tx=${tx_id}`;
  return menu.find((v) => v.recurso === "O5")?.ruta ?? null;
}

export function veredictoRuta(s: Sesion | null, ruta: string): Veredicto {
  const p = normalizarRuta(ruta);
  const v = vistaDe(p);
  if (!v) {
    if (p === "/panel") {
      if (!s) return { tipo: "sin_sesion" };
      if (ROLES[s.rol].superficie !== "funcionario") return { tipo: "otra_superficie", destino: inicioDe(s.rol) };
    }
    return { tipo: "libre" };
  }
  // el portal del ciudadano es público: no pide sesión
  if (v.superficie === "ciudadano") return { tipo: "libre" };
  if (!s) return { tipo: "sin_sesion" };
  const sup = ROLES[s.rol].superficie;
  if ((v.superficie === "funcionario" || v.superficie === "demo") && sup !== "funcionario") return { tipo: "otra_superficie", destino: inicioDe(s.rol) };
  if (v.soloDemo) return s.origen === "demo" ? { tipo: "ok", vista: v, alcance: "red" } : { tipo: "solo_demo" };
  if (v.superficie === "auditor" && s.rol === "ciudadano") return { tipo: "otra_superficie", destino: inicioDe(s.rol) };
  const r = v.roles[s.rol];
  if (r) return { tipo: "ok", vista: v, alcance: r.alcance, ...(r.desfase ? { desfase: r.desfase } : {}) };
  return { tipo: "no_es_tuya", duenos: ROL_IDS.filter((id) => v.roles[id]) };
}

/**
 * A dónde va una sesión nueva. `volver` solo se respeta si es una ruta interna que el rol puede ver
 * (evita redirecciones abiertas y que un enlace lleve a un rol a una vista ajena).
 */
export function destino(rol: RolId, volver: string | null | undefined, origen: Sesion["origen"] = "backend"): string {
  const casa = inicioDe(rol);
  if (!volver) return casa;
  // solo rutas relativas propias: nada de "//host", esquemas, ".." ni barras invertidas
  if (!/^\/[a-z0-9/-]*$/.test(volver) || volver.includes("//") || volver.includes("..")) return casa;
  const limpio = normalizarRuta(volver);
  const prueba = { rol, origen } as Sesion;
  return veredictoRuta(prueba, limpio).tipo === "ok" ? limpio : casa;
}
