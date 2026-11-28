/**
 * Puente para `pantalla.tsx` (otra rama la está reemplazando): los roles y `destino()` ya viven en
 * `@/lib/permisos`. No agregar nada aquí; el código nuevo importa de `@/lib/permisos/*`.
 */
import { destino as destinoBase } from "@/lib/permisos/derivar";
import { ROLES as ROLES_MATRIZ } from "@/lib/permisos/matriz";
import { ROL_IDS, type Rol, type RolId } from "@/lib/permisos/tipos";
import { sesionActual } from "@/lib/sesion/sesion";

export const ROLE_IDS = ROL_IDS;
export type RoleId = RolId;
export const ROLES: Record<RolId, Rol> = ROLES_MATRIZ;
export const ROLE_LIST: readonly Rol[] = ROL_IDS.map((id) => ROLES[id]);

export function isRoleId(v: string | null | undefined): v is RoleId {
  return !!v && (ROL_IDS as readonly string[]).includes(v);
}

/** `destino()` de `@/lib/permisos/derivar` con el origen de la sesión recién guardada. */
export function destino(rol: RoleId, volver: string | null | undefined): string {
  return destinoBase(rol, volver, sesionActual()?.origen ?? "backend");
}
