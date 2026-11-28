/**
 * Denuncia de una consulta sobre los datos de la persona: tipos, validación y el texto del acuse.
 * Funciones puras (probadas en `denuncia.test.ts`). Lo capturado vive solo en memoria de React:
 * nada de esto va a la URL, al historial ni a ningún almacenamiento del navegador.
 *
 * El acuse nunca lleva la CURP completa: la denuncia se refiere a la consulta por su número de
 * referencia (8 caracteres, el mismo que se lleva a ventanilla).
 */
import { nodeLabel } from "../arco/labels";
import { contactoDe } from "./contactos";
import { fechaLegible, referenciaLegible } from "./textos";
import type { ConsultaCiudadana } from "./tipos";

export const MOTIVOS = ["no_hice_tramite", "no_autorice", "no_corresponde", "otro"] as const;
export type MotivoDenuncia = (typeof MOTIVOS)[number];

export const MOTIVO_TEXTO: Record<MotivoDenuncia, string> = {
  no_hice_tramite: "No hice ese trámite",
  no_autorice: "No autoricé esta consulta",
  no_corresponde: "La consulta no corresponde al trámite",
  otro: "Otro motivo",
};

export type ViaContacto = "correo" | "telefono";

export const DESCRIPCION_MAX = 500;

/** Lo que la persona va escribiendo. `clave` es la de la consulta denunciada. */
export interface BorradorDenuncia {
  clave: string;
  motivo: MotivoDenuncia | null;
  descripcion: string;
  via: ViaContacto;
  contacto: string;
  declaro: boolean;
}

export function borradorNuevo(clave: string): BorradorDenuncia {
  return { clave, motivo: null, descripcion: "", via: "correo", contacto: "", declaro: false };
}

/** Lo que se envía. Sin CURP: la consulta va por su referencia. */
export interface Denuncia {
  referencia: string;
  motivo: MotivoDenuncia;
  descripcion: string;
  contacto: { via: ViaContacto; valor: string };
}

export interface AcuseDenuncia {
  folio: string;
  /** ISO 8601 */
  recibida: string;
  /** unidad a la que se turna (la de la dependencia que preguntó) */
  turnadaA: string;
  /** true mientras no exista el servicio (issue #26): no se envió a ninguna autoridad */
  simulada: boolean;
}

export type CampoDenuncia = "motivo" | "descripcion" | "contacto" | "declaro";
export type ErroresDenuncia = Partial<Record<CampoDenuncia, string>>;

/** Orden en el que aparecen en pantalla: el foco va al primero con error. */
export const ORDEN_CAMPOS: readonly CampoDenuncia[] = ["motivo", "descripcion", "contacto", "declaro"];

const CORREO_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function correoValido(v: string): boolean {
  return CORREO_RE.test(v.trim());
}

/** Solo dígitos; acepta espacios, guiones, paréntesis y el +52 del país. */
export function normalizarTelefono(v: string): string {
  const d = v.replace(/\D/g, "");
  return d.length === 12 && d.startsWith("52") ? d.slice(2) : d;
}

export function telefonoValido(v: string): boolean {
  return /^\d{10}$/.test(normalizarTelefono(v)) && !/[^\d\s()+-]/.test(v.trim());
}

export function validarDenuncia(b: BorradorDenuncia): ErroresDenuncia {
  const e: ErroresDenuncia = {};
  if (!b.motivo) e.motivo = "Elige un motivo.";
  const desc = b.descripcion.trim();
  if (b.motivo === "otro" && !desc) e.descripcion = "Cuéntanos el motivo en pocas palabras.";
  else if (b.descripcion.length > DESCRIPCION_MAX) e.descripcion = `Usa ${DESCRIPCION_MAX} caracteres o menos.`;
  if (b.via === "correo") {
    if (!b.contacto.trim()) e.contacto = "Escribe tu correo para recibir la respuesta.";
    else if (!correoValido(b.contacto)) e.contacto = "Revisa el correo: debe verse como nombre@correo.com.";
  } else {
    if (!b.contacto.trim()) e.contacto = "Escribe tu teléfono para recibir la respuesta.";
    else if (!telefonoValido(b.contacto)) e.contacto = "Revisa el teléfono: son 10 dígitos.";
  }
  if (!b.declaro) e.declaro = "Confirma que lo que dices es cierto.";
  return e;
}

export function primerError(e: ErroresDenuncia): CampoDenuncia | null {
  return ORDEN_CAMPOS.find((c) => e[c]) ?? null;
}

/** Borrador ya validado → lo que se envía. */
export function aDenuncia(b: BorradorDenuncia, c: ConsultaCiudadana): Denuncia {
  if (!b.motivo) throw new Error("denuncia sin motivo");
  return {
    referencia: c.referencia,
    motivo: b.motivo,
    descripcion: b.descripcion.trim(),
    contacto: { via: b.via, valor: b.via === "telefono" ? normalizarTelefono(b.contacto) : b.contacto.trim() },
  };
}

/** "55 1234 5678" */
export function telefonoLegible(v: string): string {
  const d = normalizarTelefono(v);
  return d.length === 10 ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : v.trim();
}

export function contactoLegible(b: Pick<BorradorDenuncia, "via" | "contacto">): string {
  return b.via === "telefono" ? telefonoLegible(b.contacto) : b.contacto.trim();
}

/** El acuse en texto plano, para copiarlo o guardarlo. Sin CURP. */
export function acuseTexto(a: AcuseDenuncia, c: ConsultaCiudadana, b: BorradorDenuncia): string {
  const unidad = contactoDe(c.solicitante);
  const lineas = [
    "ACUSE DE DENUNCIA · ARCO · Mis datos",
    ...(a.simulada ? ["", "DEMOSTRACIÓN: esta denuncia NO se envió a ninguna autoridad.", "El servicio real aún no está conectado."] : []),
    "",
    `Folio: ${a.folio}`,
    `Recibida: ${fechaLegible(a.recibida)}`,
    `Se turna a: ${a.turnadaA}`,
    ...(unidad.contacto ? [`Contacto de la unidad: ${unidad.contacto}`] : []),
    "",
    "Consulta denunciada",
    `  Quién preguntó: ${nodeLabel(c.solicitante)}`,
    `  A quién: ${nodeLabel(c.custodio)}`,
    `  Cuándo: ${fechaLegible(c.fecha)}`,
    `  Trámite: ${c.tramite}`,
    `  Resultado: ${c.desenlace === "bloqueada" ? "Se bloqueó" : "Respondió sí o no"}`,
    `  Número de referencia: ${referenciaLegible(c.referencia)}`,
    "",
    `Motivo: ${b.motivo ? MOTIVO_TEXTO[b.motivo] : ""}`,
    ...(b.descripcion.trim() ? [`Descripción: ${b.descripcion.trim()}`] : []),
    `Respuesta por ${b.via === "telefono" ? "teléfono" : "correo"}: ${contactoLegible(b)}`,
    "",
    "Qué sigue: la unidad revisa tu denuncia y te responde por el medio que elegiste.",
    ...(unidad.plazo ? [`Plazo de respuesta: ${unidad.plazo}`] : []),
  ];
  return lineas.join("\n") + "\n";
}

/** Nombre del archivo del acuse: "acuse-DEMO-4F2A-9C1B.txt". */
export function nombreAcuse(a: AcuseDenuncia): string {
  return `acuse-${a.folio.replace(/[^A-Z0-9-]/gi, "")}.txt`;
}
