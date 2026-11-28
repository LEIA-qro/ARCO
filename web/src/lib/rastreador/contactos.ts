/**
 * A quién se dirige el ciudadano en cada dependencia. El repo no trae los datos de las unidades de
 * transparencia (duda 5 de la espec): `contacto` queda en null y la UI dice "Dato de contacto
 * pendiente". Nunca se inventan teléfono, correo ni dirección; cuando el equipo los tenga, van aquí.
 */
import type { NodeId } from "../arco/types";

export interface ContactoDependencia {
  /** nombre completo para el ciudadano */
  nombre: string;
  /** quién atiende */
  unidad: string;
  /** teléfono, correo o ventanilla; null mientras no se confirme */
  contacto: string | null;
}

export const CONTACTOS: Record<NodeId, ContactoDependencia> = {
  sejuve: {
    nombre: "Secretaría de la Juventud (SEJUVE)",
    unidad: "Unidad de Transparencia de SEJUVE",
    contacto: null,
  },
  registro_civil: {
    nombre: "Registro Civil del Estado de Querétaro",
    unidad: "Oficialía del Registro Civil",
    contacto: null,
  },
  cea: {
    nombre: "Comisión Estatal de Aguas (CEA)",
    unidad: "Atención a usuarios de la CEA",
    contacto: null,
  },
  finanzas: {
    nombre: "Secretaría de Finanzas",
    unidad: "Unidad de Transparencia de Finanzas",
    contacto: null,
  },
};

export const CONTACTO_PENDIENTE = "Dato de contacto pendiente";

export function contactoDe(id: NodeId): ContactoDependencia {
  return CONTACTOS[id];
}
