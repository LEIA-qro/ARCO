/**
 * Lo que ve el ciudadano de una consulta sobre sus datos. Es la proyección de la matriz §4 nota 9:
 * dependencia, fecha, propósito, fundamento y si se permitió o se bloqueó. Nunca lleva el `tx_id`
 * completo, el `officer_ref`, el `subject_pseudonym` ni la CURP.
 */
import type { NodeId } from "../arco/types";

export type Desenlace = "respondio" | "bloqueada";

export interface ConsultaCiudadana {
  /** clave local para React; no se muestra ni sale del navegador */
  clave: string;
  /** 8 caracteres derivados del tx_id, para llevar a ventanilla */
  referencia: string;
  /** ISO 8601 con zona; se muestra con `fechaLegible` */
  fecha: string;
  /** dependencia que preguntó */
  solicitante: NodeId;
  /** dependencia a la que se preguntó */
  custodio: NodeId;
  /** nombre del trámite en palabras ("Juventudes 2026") */
  tramite: string;
  /** qué se preguntó, como continuación de "SEJUVE preguntó a Registro Civil…" ("si cumples la edad del programa") */
  pregunta: string;
  /** fundamento legal en palabras; null si se bloqueó sin fundamento */
  fundamento: string | null;
  desenlace: Desenlace;
}

export interface Identificacion {
  curp: string;
  folio: string;
}

export type CodigoError = "IDENTIFICACION" | "CONEXION";

export class ErrorRastreador extends Error {
  constructor(readonly codigo: CodigoError) {
    super(codigo);
    this.name = "ErrorRastreador";
  }
}
