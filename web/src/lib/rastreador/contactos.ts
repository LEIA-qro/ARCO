/**
 * A quién se dirige el ciudadano en cada dependencia. El repo no trae los datos de las unidades de
 * transparencia (duda 5 de la espec): `contacto` y `plazo` quedan en null y la UI no muestra esas
 * filas (ni "Cómo" en "¿Qué puedo hacer?", ni "Contacto de la unidad" y "Plazo" en el acuse).
 * Nunca se inventan teléfono, correo, dirección ni plazo; cuando el equipo los tenga, van aquí y las
 * filas vuelven a aparecer solas.
 */
import type { NodeId } from "../arco/types";

export interface ContactoDependencia {
  /** nombre completo para el ciudadano */
  nombre: string;
  /** quién atiende */
  unidad: string;
  /** teléfono, correo o ventanilla; null mientras no se confirme */
  contacto: string | null;
  /** plazo de respuesta a una denuncia ("10 días hábiles"); null mientras no se confirme */
  plazo: string | null;
}

export const CONTACTOS: Record<NodeId, ContactoDependencia> = {
  sejuve: {
    nombre: "Secretaría de la Juventud (SEJUVE)",
    unidad: "Unidad de Transparencia de SEJUVE",
    contacto: null,
    plazo: null,
  },
  registro_civil: {
    nombre: "Registro Civil del Estado de Querétaro",
    unidad: "Oficialía del Registro Civil",
    contacto: null,
    plazo: null,
  },
  cea: {
    nombre: "Comisión Estatal de Aguas (CEA)",
    unidad: "Atención a usuarios de la CEA",
    contacto: null,
    plazo: null,
  },
  finanzas: {
    nombre: "Secretaría de Finanzas",
    unidad: "Unidad de Transparencia de la Secretaría de Finanzas",
    contacto: null,
    plazo: null,
  },
};

export function contactoDe(id: NodeId): ContactoDependencia {
  return CONTACTOS[id];
}
