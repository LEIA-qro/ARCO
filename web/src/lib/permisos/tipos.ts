/**
 * Tipos del modelo de permisos (archivo:doc/qa/matriz-permisos-roles.md, "la matriz"). Sin React: solo el
 * tipo del icono de una vista. Las tablas viven en `matriz.ts` y `vistas.ts`; las funciones en
 * `derivar.ts`.
 */
import type { LucideIcon } from "lucide-react";
import type { NodeId } from "@/lib/arco/types";

export const ROL_IDS = ["ciudadano", "operador", "supervisor", "dpo", "admin", "ciberseguridad", "firmante", "auditor"] as const;
export type RolId = (typeof ROL_IDS)[number];
export type RolMatriz = "R1" | "R2" | "R3" | "R4" | "R5" | "R6" | "R7" | "R8";
/** node/auth.py · ROLES */
export type RolBackend = "operador_tramite" | "supervisor_area" | "dpo" | "admin_nodo";
/** sejuve | registro_civil | cea | finanzas. La dependencia sale de la sesión, no es fija. */
export type Dependencia = NodeId;
/** config/trust_roots.json · signers */
export type FirmanteId = "sti" | "dpo_sejuve" | "dpo_registro_civil" | "dpo_cea";

export type RecursoId = "O1" | "O2" | "O3" | "O4" | "O5" | "O6" | "O7" | "O8" | "O9" | "O10" | "O11" | "O12";
export type AccionId =
  | "A1" | "A2" | "A3" | "A4" | "A5" | "A6" | "A7" | "A8" | "A9" | "A10"
  | "A11" | "A12" | "A13" | "A14" | "A15" | "A16" | "A17" | "A18" | "A19";
/** propio = solo lo suyo (su trámite, su persona) · equipo = sus officer_ref · nodo = su dependencia · red = los 4 nodos */
export type Alcance = "propio" | "equipo" | "nodo" | "red";

export type Acceso =
  | { nivel: "total"; alcance: Alcance }
  /** nota = número de nota de la matriz §4; 0 = la condición viene de la matriz §5 y no tiene nota numerada */
  | { nivel: "parcial"; alcance: Alcance; condicion: string; nota: number }
  | { nivel: "ninguno" };

/** matriz §5.1 */
export type EstadoBackend = "cerrada" | "parcial" | "abierta";
export type DesfaseId =
  | "supervisor-equipo"
  | "admin-bitacora"
  | "ataque-rol"
  | "rol-sin-cuenta"
  | "proxy-sejuve"
  | "config-estatica"
  | "nota-local"
  | "nota-memoria"
  | "testigo-api"
  | "evidencia-cli"
  | "firma-offline"
  | "rastreador-simulado";

export interface PermisoAccion {
  acceso: Acceso;
  backend: { estado: EstadoBackend; hoy: string; ref: string; desfase?: DesfaseId };
}

export type Superficie = "funcionario" | "ciudadano" | "auditor" | "demo";

export interface Rol {
  id: RolId;
  matriz: RolMatriz;
  /** "Oficial de Protección de Datos" */
  nombre: string;
  /** "DPO" */
  corto: string;
  /** null = sin cuenta en el backend (R1, R6, R7, R8) */
  backend: RolBackend | null;
  /** de qué dependencias puede ser; "firmante" = se elige FirmanteId; "ninguna" = R1, R6 (red), R8 */
  dependencias: readonly Dependencia[] | "firmante" | "ninguna";
  superficie: Exclude<Superficie, "demo">;
  /** ruta de aterrizaje */
  inicio: string;
  /** una línea, segunda persona, de la matriz §6 "Lo que nunca debe ver" */
  nuncaVe: string;
}

export interface VistaRol {
  alcance: Alcance;
  /** posición en el menú del rol */
  orden: number;
  desfase?: DesfaseId;
}

export interface Vista {
  /** sin barra final: "/panel/bitacora" */
  ruta: string;
  titulo: string;
  icono: LucideIcon;
  superficie: Superficie;
  /** lo que muestra, según la matriz §3 */
  recurso: RecursoId;
  /** lo que se puede ejecutar ahí */
  acciones: AccionId[];
  /** quién la ve y con qué alcance */
  roles: Partial<Record<RolId, VistaRol>>;
  soloDemo?: true;
}
