import type { LucideIcon } from "lucide-react";
import {
  Activity,
  Bell,
  Link2,
  ListChecks,
  Package,
  Presentation,
  Scale,
  ScanSearch,
  ScrollText,
  Server,
  ShieldAlert,
  TriangleAlert,
  Users,
} from "lucide-react";

export type RoleId = "operador" | "supervisor" | "dpo" | "admin";

export interface NavEntry {
  href: string;
  label: string;
  icon: LucideIcon;
  /** muestra el conteo de alertas sin atender */
  alerts?: boolean;
}

export interface Role {
  id: RoleId;
  nombre: string;
  /** cómo se nombra en una línea corta del marco */
  corto: string;
  nodo: "sejuve";
  home: string;
  nav: NavEntry[];
  /** qué no ve, en segunda persona, para la guarda (A.5.3 Segregación de funciones) */
  noVe: string;
}

export const ROLES: Record<RoleId, Role> = {
  operador: {
    id: "operador",
    nombre: "Operadora de trámite",
    corto: "Operadora",
    nodo: "sejuve",
    home: "/panel/verificar",
    nav: [
      { href: "/panel/verificar", label: "Verificar", icon: ScanSearch },
      { href: "/panel/tramites", label: "Mis trámites", icon: ListChecks },
    ],
    noVe: "No ves la bitácora ni a otras personas.",
  },
  supervisor: {
    id: "supervisor",
    nombre: "Supervisora de área",
    corto: "Supervisora",
    nodo: "sejuve",
    home: "/panel/equipo",
    nav: [
      { href: "/panel/equipo", label: "Equipo", icon: Users },
      { href: "/panel/alertas", label: "Alertas", icon: Bell, alerts: true },
    ],
    noVe: "No consultas ni ves el valor de las respuestas.",
  },
  dpo: {
    id: "dpo",
    nombre: "Oficial de Protección de Datos",
    corto: "DPO",
    nodo: "sejuve",
    home: "/panel/bitacora",
    nav: [
      { href: "/panel/bitacora", label: "Bitácora", icon: ScrollText },
      { href: "/panel/integridad", label: "Integridad", icon: Link2 },
      { href: "/panel/incidentes", label: "Incidentes", icon: ShieldAlert, alerts: true },
      { href: "/panel/evidencia", label: "Evidencia", icon: Package },
      { href: "/panel/politicas", label: "Políticas", icon: Scale },
    ],
    noVe: "No consultas a ningún ciudadano.",
  },
  admin: {
    id: "admin",
    nombre: "Admin de nodo",
    corto: "Admin",
    nodo: "sejuve",
    home: "/panel/nodo",
    nav: [
      { href: "/panel/nodo", label: "Nodo", icon: Server },
      { href: "/panel/nodo/incidentes", label: "Incidentes técnicos", icon: TriangleAlert },
    ],
    noVe: "No ves consultas, resultados, finalidades ni seudónimos.",
  },
};

export const ROLE_ORDER: RoleId[] = ["operador", "supervisor", "dpo", "admin"];

export const DEMO_NAV: NavEntry[] = [
  { href: "/panel/demo", label: "Escenario", icon: Presentation },
  { href: "/panel/red", label: "Red en vivo", icon: Activity },
];

/** Qué rol puede abrir cada ruta. Las de demo, cualquiera mientras el modo demo esté encendido. */
export function rolesForPath(path: string): RoleId[] | "demo" | null {
  const p = path.replace(/\/$/, "");
  if (p === "/panel/demo" || p === "/panel/red") return "demo";
  const out: RoleId[] = [];
  for (const id of ROLE_ORDER) if (ROLES[id].nav.some((n) => n.href === p)) out.push(id);
  if (p === "/panel/alertas") out.push("dpo");
  return out.length ? out : null;
}

export function isRoleId(v: string | null | undefined): v is RoleId {
  return v === "operador" || v === "supervisor" || v === "dpo" || v === "admin";
}
