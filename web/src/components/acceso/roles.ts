/**
 * Los cuatro roles de ARCO (BLUEPRINT §2.Q7, doc/design/login/DISENO.md §2.1 y §2.4) y a dónde aterriza
 * cada uno en el panel. Las rutas son las "casas" de doc/design/panel/DISENO.md §2.3.
 *
 * Vive en la carpeta de acceso porque esta ronda solo puede tocar esta superficie; el panel necesita
 * la misma tabla (franja de Modo demo, menú por rol). Ver el reporte: conviene moverla a `lib/`.
 */

export const ROLE_IDS = ["operador", "supervisor", "dpo", "admin"] as const;
export type RoleId = (typeof ROLE_IDS)[number];

export interface Role {
  id: RoleId;
  /** nombre del rol, como se dice en voz alta */
  nombre: string;
  /** dependencia (texto ya legible) */
  dependencia: string;
  /** usuario de la sesión preparada en Modo demo */
  usuarioDemo: string;
  /** lo que puede y lo que no, en una línea (textos exactos de §2.4) */
  alcance: string;
  /** casa del rol en el panel */
  aterrizaje: `/panel/${string}`;
  /** rutas del panel a las que este rol puede volver con `?volver=` */
  rutas: readonly `/panel/${string}`[];
}

export const ROLES: Record<RoleId, Role> = {
  operador: {
    id: "operador",
    nombre: "Operador de trámite",
    dependencia: "SEJUVE",
    usuarioDemo: "sejuve.op01",
    alcance: "Consulta con folio. No ve bitácoras.",
    aterrizaje: "/panel/verificar",
    rutas: ["/panel/verificar", "/panel/tramites"],
  },
  supervisor: {
    id: "supervisor",
    nombre: "Supervisor de área",
    dependencia: "SEJUVE",
    usuarioDemo: "sejuve.sup01",
    alcance: "Revisa la actividad del equipo. No consulta fuera de su propósito.",
    aterrizaje: "/panel/equipo",
    rutas: ["/panel/equipo", "/panel/alertas"],
  },
  dpo: {
    id: "dpo",
    nombre: "Oficial de Protección de Datos",
    dependencia: "SEJUVE",
    usuarioDemo: "sejuve.dpo",
    alcance: "Lee la bitácora y exporta evidencia. No consulta.",
    aterrizaje: "/panel/bitacora",
    rutas: [
      "/panel/bitacora",
      "/panel/integridad",
      "/panel/incidentes",
      "/panel/evidencia",
      "/panel/politicas",
      "/panel/solicitudes",
      "/panel/alertas",
    ],
  },
  admin: {
    id: "admin",
    nombre: "Admin de nodo",
    dependencia: "Registro Civil",
    usuarioDemo: "rc.admin",
    alcance: "Configura el nodo. No consulta ni ve resultados.",
    aterrizaje: "/panel/nodo",
    rutas: ["/panel/nodo", "/panel/nodo/incidentes"],
  },
};

export const ROLE_LIST: readonly Role[] = ROLE_IDS.map((id) => ROLES[id]);

export function isRoleId(v: string | null | undefined): v is RoleId {
  return !!v && (ROLE_IDS as readonly string[]).includes(v);
}

/**
 * A dónde va una sesión nueva. `volver` solo se respeta si es una ruta interna del panel que el rol
 * puede ver (evita redirecciones abiertas y que un enlace lleve a un rol a una vista ajena).
 */
export function destino(rol: RoleId, volver: string | null | undefined): string {
  const role = ROLES[rol];
  if (!volver) return role.aterrizaje;
  // solo rutas relativas del panel: nada de "//host", esquemas, ".." ni barras invertidas
  if (!/^\/panel\/[a-z0-9/-]*$/.test(volver) || volver.includes("//") || volver.includes("..")) return role.aterrizaje;
  const limpio = volver.replace(/\/+$/, "");
  const ok = role.rutas.some((r) => limpio === r || limpio.startsWith(`${r}/`));
  return ok ? limpio : role.aterrizaje;
}
