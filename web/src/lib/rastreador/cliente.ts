/**
 * Punto único para pedir las consultas de una persona. Hoy responde la simulación (`simulado.ts`).
 * Cuando exista el endpoint (#26) será `POST /api/rastreador` con el cuerpo `{ curp, folio }`:
 * la CURP va en el cuerpo, nunca en la URL, y la respuesta no se guarda en ningún almacenamiento.
 * En producción, antes de esta llamada va el CAPTCHA autoalojado (C32); aquí es solo esta nota.
 */
import type { NodeId } from "../arco/types";
import type { AcuseDenuncia, Denuncia } from "./denuncia";
import { crearDenunciaSimulada, crearSimulado, type OpcionesDenunciaSimulada, type OpcionesSimulado } from "./simulado";
import type { ConsultaCiudadana, Identificacion } from "./tipos";

export type BuscarConsultas = (id: Identificacion) => Promise<ConsultaCiudadana[]>;

/** Siempre simulado mientras no exista #26. La UI lo rotula como demostración. */
export const ES_SIMULADO = true;

export function crearCliente(opciones?: OpcionesSimulado): BuscarConsultas {
  return crearSimulado(opciones);
}

export const buscarConsultas: BuscarConsultas = crearCliente();

/**
 * Presenta la denuncia de una consulta. `solicitante` es la dependencia que preguntó: a su unidad se
 * turna. Hoy es simulada (el acuse sale con `simulada: true`); el endpoint real irá con #26, con el
 * cuerpo en POST y sin CURP: la consulta va por su referencia.
 */
export type PresentarDenuncia = (d: Denuncia, solicitante: NodeId) => Promise<AcuseDenuncia>;

export function crearPresentarDenuncia(opciones?: OpcionesDenunciaSimulada): PresentarDenuncia {
  return crearDenunciaSimulada(opciones);
}
