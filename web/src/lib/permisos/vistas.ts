/**
 * Todas las rutas de la UI (ESPEC §3 y §4), incluidas las que construyen los lotes A–D: así ningún
 * lote toca este archivo. Cada vista cita el recurso de la matriz que muestra; `derivar.test.ts`
 * obliga a que el rol que la ve tenga ese recurso en la matriz.
 */
import {
  Activity,
  ArrowLeftRight,
  Bell,
  FileCheck2,
  Link2,
  ListChecks,
  Package,
  Presentation,
  Scale,
  ScanSearch,
  ScrollText,
  Server,
  ShieldAlert,
  Swords,
  UserRound,
  Users,
} from "lucide-react";
import type { Vista } from "./tipos";

export const VISTAS: Vista[] = [
  // R2 · Operador (Lote A)
  { ruta: "/panel/verificar", titulo: "Verificar", icono: ScanSearch, superficie: "funcionario", recurso: "O2", acciones: ["A1"], roles: { operador: { alcance: "propio", orden: 1 } } },
  { ruta: "/panel/tramites", titulo: "Mis trámites", icono: ListChecks, superficie: "funcionario", recurso: "O2", acciones: [], roles: { operador: { alcance: "propio", orden: 2, desfase: "nota-local" } } },

  // R3 · Supervisor (Lote A)
  { ruta: "/panel/equipo", titulo: "Equipo", icono: Users, superficie: "funcionario", recurso: "O4", acciones: ["A3"], roles: { supervisor: { alcance: "equipo", orden: 1, desfase: "supervisor-equipo" } } },
  { ruta: "/panel/alertas", titulo: "Alertas", icono: Bell, superficie: "funcionario", recurso: "O5", acciones: [], roles: { supervisor: { alcance: "equipo", orden: 2, desfase: "nota-memoria" } } },

  // R4 · DPO, R6 · Ciberseguridad, R7 · Firmante (Lote B)
  {
    ruta: "/panel/bitacora",
    titulo: "Bitácora",
    icono: ScrollText,
    superficie: "funcionario",
    recurso: "O4",
    acciones: ["A3"],
    roles: { dpo: { alcance: "nodo", orden: 1 }, ciberseguridad: { alcance: "red", orden: 3 } },
  },
  {
    ruta: "/panel/integridad",
    titulo: "Integridad",
    icono: Link2,
    superficie: "funcionario",
    recurso: "O4",
    acciones: ["A12"],
    roles: { dpo: { alcance: "nodo", orden: 2 }, ciberseguridad: { alcance: "red", orden: 4 } },
  },
  {
    ruta: "/panel/incidentes",
    titulo: "Incidentes",
    icono: ShieldAlert,
    superficie: "funcionario",
    recurso: "O5",
    acciones: [],
    roles: {
      dpo: { alcance: "nodo", orden: 3 },
      admin: { alcance: "nodo", orden: 2, desfase: "admin-bitacora" },
      ciberseguridad: { alcance: "red", orden: 2 },
    },
  },
  { ruta: "/panel/evidencia", titulo: "Evidencia", icono: Package, superficie: "funcionario", recurso: "O8", acciones: ["A13"], roles: { dpo: { alcance: "nodo", orden: 4, desfase: "evidencia-cli" } } },
  {
    ruta: "/panel/politicas",
    titulo: "Políticas",
    icono: Scale,
    superficie: "funcionario",
    recurso: "O7",
    acciones: ["A16"],
    roles: { dpo: { alcance: "nodo", orden: 5, desfase: "config-estatica" }, firmante: { alcance: "red", orden: 1, desfase: "firma-offline" } },
  },

  // R5 · Admin, R6 · Ciberseguridad (Lote C)
  { ruta: "/panel/nodo", titulo: "Nodo", icono: Server, superficie: "funcionario", recurso: "O7", acciones: ["A4"], roles: { admin: { alcance: "nodo", orden: 1, desfase: "config-estatica" } } },
  {
    ruta: "/panel/eventos",
    titulo: "Eventos",
    icono: ArrowLeftRight,
    superficie: "funcionario",
    recurso: "O6",
    acciones: ["A6"],
    roles: { admin: { alcance: "red", orden: 3 }, ciberseguridad: { alcance: "red", orden: 5 } },
  },
  { ruta: "/panel/ataques", titulo: "Ataques", icono: Swords, superficie: "funcionario", recurso: "O9", acciones: ["A2", "A14"], roles: { ciberseguridad: { alcance: "red", orden: 1, desfase: "ataque-rol" } } },

  // Grupo Demo: solo con sesión de origen "demo" (cualquier rol del panel)
  { ruta: "/panel/demo", titulo: "Escenario", icono: Presentation, superficie: "demo", recurso: "O6", acciones: [], roles: {}, soloDemo: true },
  { ruta: "/panel/red", titulo: "Red en vivo", icono: Activity, superficie: "demo", recurso: "O6", acciones: [], roles: {}, soloDemo: true },

  // Superficies propias, sin el shell del funcionario
  { ruta: "/auditoria", titulo: "Auditoría", icono: FileCheck2, superficie: "auditor", recurso: "O8", acciones: ["A12"], roles: { auditor: { alcance: "red", orden: 1, desfase: "rol-sin-cuenta" } } },
  { ruta: "/mis-datos", titulo: "Mis datos", icono: UserRound, superficie: "ciudadano", recurso: "O4", acciones: ["A15"], roles: { ciudadano: { alcance: "propio", orden: 1, desfase: "rastreador-simulado" } } },
];
