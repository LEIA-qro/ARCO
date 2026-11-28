/**
 * El CAPTCHA de "Identifícate" (issue 91): primero se canjea la respuesta por un pase de un solo uso
 * (`POST /api/captcha/verify` con el hub; el simulado sin él) y luego se consulta con ese pase.
 *
 * - En la petición del CAPTCHA solo van `challenge_id`, `answer` y `purpose`: nunca la CURP ni el
 *   folio.
 * - El pase vive solo en esta función (memoria): no se guarda en estado de React, en la URL, en
 *   `history.state` ni en ningún almacenamiento del navegador.
 * - Hoy el rastreador es simulado (issue 26) y no comprueba el pase; cuando exista el endpoint, lo
 *   consumirá `consume_pass()` del nodo.
 */
import type { EstadoCaptcha, FuenteCaptcha } from "../arco/captcha";
import type { BuscarConsultas } from "./cliente";
import type { ConsultaCiudadana, Identificacion } from "./tipos";

/** Lanza `CaptchaError` si el desafío no pasa (y entonces ni se consulta). */
export async function consultarConCaptcha(
  deps: { fuente: FuenteCaptcha; buscar: BuscarConsultas },
  id: Identificacion,
  captcha: EstadoCaptcha,
): Promise<ConsultaCiudadana[]> {
  const { pass } = await deps.fuente.verificar(captcha.id, captcha.respuesta.trim(), "tracker");
  return deps.buscar(id, { pase: pass });
}
