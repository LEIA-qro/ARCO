/**
 * Punto único para pedir las consultas de una persona. Hoy responde la simulación (`simulado.ts`).
 * Cuando exista el endpoint (#26) será `POST /api/rastreador` con el cuerpo `{ curp, folio }`:
 * la CURP va en el cuerpo, nunca en la URL, y la respuesta no se guarda en ningún almacenamiento.
 * En producción, antes de esta llamada va el CAPTCHA autoalojado (C32); aquí es solo esta nota.
 */
import { crearSimulado, type OpcionesSimulado } from "./simulado";
import type { ConsultaCiudadana, Identificacion } from "./tipos";

export type BuscarConsultas = (id: Identificacion) => Promise<ConsultaCiudadana[]>;

/** Siempre simulado mientras no exista #26. La UI lo rotula como demostración. */
export const ES_SIMULADO = true;

export function crearCliente(opciones?: OpcionesSimulado): BuscarConsultas {
  return crearSimulado(opciones);
}

export const buscarConsultas: BuscarConsultas = crearCliente();
