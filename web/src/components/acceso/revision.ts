/**
 * Parámetros de URL que lee la pantalla de acceso, en el cliente.
 *
 * Producto:   ?motivo=expirada|salida · ?volver=/panel/… · ?demo=<rol> (selecciona, no entra sola)
 * Revisión y ensayo (la captura no puede hacer clic, así que cada estado se abre por URL):
 *   ?estado=codigo | vacio | vacio-codigo | mayus | validando | credenciales | credenciales-paso1 |
 *           codigo-incorrecto | bloqueada | sin-conexion | generico | demo | entrando | demo-no-disponible
 *   ?hub=caido · ?validacion=dos · ?modo-demo=no · ?movimiento=reducido
 */
import { isRoleId, type RoleId } from "./roles";
import type { Validacion } from "./servicio";

export const ESTADOS = [
  "codigo",
  "vacio",
  "vacio-codigo",
  "mayus",
  "validando",
  "credenciales",
  "credenciales-paso1",
  "codigo-incorrecto",
  "bloqueada",
  "sin-conexion",
  "generico",
  "demo",
  "entrando",
  "demo-no-disponible",
] as const;
export type EstadoForzado = (typeof ESTADOS)[number];

export interface Revision {
  motivo: "expirada" | "salida" | null;
  volver: string | null;
  demoRol: RoleId | null;
  estado: EstadoForzado | null;
  hubCaido: boolean;
  validacion: Validacion;
  demoActivo: boolean;
  movimientoReducido: boolean;
}

export const REVISION_VACIA: Revision = {
  motivo: null,
  volver: null,
  demoRol: null,
  estado: null,
  hubCaido: false,
  validacion: "una",
  demoActivo: true,
  movimientoReducido: false,
};

export function leerRevision(search: string): Revision {
  const q = new URLSearchParams(search);
  const motivo = q.get("motivo");
  const estado = q.get("estado");
  const demo = q.get("demo");
  const forzado = (ESTADOS as readonly string[]).includes(estado ?? "") ? (estado as EstadoForzado) : null;
  return {
    motivo: motivo === "expirada" || motivo === "salida" ? motivo : null,
    volver: q.get("volver"),
    demoRol: isRoleId(demo) ? demo : null,
    estado: forzado,
    hubCaido: q.get("hub") === "caido" || forzado === "sin-conexion",
    validacion: q.get("validacion") === "dos" || forzado === "credenciales-paso1" || forzado === "codigo-incorrecto" ? "dos" : "una",
    demoActivo: q.get("modo-demo") !== "no" && forzado !== "demo-no-disponible",
    movimientoReducido: q.get("movimiento") === "reducido",
  };
}
