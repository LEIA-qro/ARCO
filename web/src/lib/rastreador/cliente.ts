/**
 * Punto único para pedir las consultas de una persona. Hoy responde la simulación (`simulado.ts`).
 * Cuando exista el endpoint (#26) será `POST /api/rastreador` con el cuerpo `{ curp, folio }`:
 * la CURP va en el cuerpo, nunca en la URL, y la respuesta no se guarda en ningún almacenamiento.
 * Antes va el CAPTCHA autoalojado (issue 91, `captcha.ts` de esta carpeta): su `pass` de un solo
 * uso viaja en `opciones.pase` y viviría en una cabecera o en el cuerpo, nunca en la URL. La
 * simulación lo ignora: hoy ningún endpoint lo consume.
 */
import type { NodeId } from "../arco/types";
import type { AcuseDenuncia, Denuncia } from "./denuncia";
import { crearDenunciaSimulada, crearSimulado, type OpcionesDenunciaSimulada, type OpcionesSimulado } from "./simulado";
import type { ConsultaCiudadana, Identificacion } from "./tipos";

export type BuscarConsultas = (id: Identificacion, opciones?: { pase?: string | null }) => Promise<ConsultaCiudadana[]>;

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
