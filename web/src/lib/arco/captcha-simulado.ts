/**
 * CAPTCHA simulado para la web de demostración, que corre sin backend (issue 91).
 *
 * Es el mismo ALTCHA que usa el nodo (protocolo v2, PBKDF2/SHA-256, firmado con HMAC), pero el
 * desafío se crea y se verifica aquí, en el navegador, con la biblioteca del paquete `altcha`
 * (`altcha/lib`). Por eso NO es un control de seguridad: la llave HMAC vive en esta misma página.
 * Sirve para que la demostración se vea y se use igual que la real: un solo uso, vigencia de 120 s,
 * propósito del desafío y los mismos códigos de error que el nodo.
 */
import { createChallenge, pbkdf2, verifySolution } from "altcha/lib";
import { CaptchaError, type CaptchaCodigo, type Desafio, type DesafioAltcha, type FuenteCaptcha, type PaseCaptcha, type PropositoCaptcha } from "./captcha";

export const VIGENCIA_S = 120;
/** Iteraciones de PBKDF2 por intento: menos que el nodo, porque aquí no protege nada. */
export const COSTO_SIMULADO = 2_000;

export interface SimuladorCaptcha extends FuenteCaptcha {
  readonly modo: "simulado";
  /** Lo que haría el nodo en el login: consume el desafío salga como salga. null = correcto. */
  comprobar(id: string | null | undefined, respuesta: string | null | undefined, purpose: PropositoCaptcha): Promise<CaptchaCodigo | null>;
}

function aleatorio(bytes: number): string {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

/** La carga útil de `<altcha-widget>`: base64 de `{challenge, solution}`; null si no lo es. */
function leerCarga(respuesta: string): { challenge: DesafioAltcha; solution: { counter: number; derivedKey: string } } | null {
  try {
    const d = JSON.parse(atob(respuesta.trim()));
    return d && typeof d === "object" && d.challenge && d.solution ? d : null;
  } catch {
    return null;
  }
}

export function crearSimuladorCaptcha(opts: { now?: () => number; latenciaMs?: number; costo?: number } = {}): SimuladorCaptcha {
  const now = opts.now ?? Date.now;
  const latencia = opts.latenciaMs ?? 0;
  const costo = opts.costo ?? COSTO_SIMULADO;
  const llave = aleatorio(32); // solo de esta página
  const vivos = new Map<string, { firma: string; purpose: PropositoCaptcha; vence: number }>();
  const espera = () => (latencia ? new Promise<void>((ok) => setTimeout(ok, latencia)) : Promise.resolve());

  async function comprobar(id: string | null | undefined, respuesta: string | null | undefined, purpose: PropositoCaptcha): Promise<CaptchaCodigo | null> {
    if (!id || respuesta == null || !respuesta.trim()) return "CAPTCHA_REQUIRED";
    const d = vivos.get(id);
    if (!d) return "CAPTCHA_USED";
    vivos.delete(id); // un solo uso, salga como salga
    if (d.vence <= now()) return "CAPTCHA_EXPIRED";
    if (d.purpose !== purpose) return "CAPTCHA_USED";
    const carga = leerCarga(respuesta);
    if (!carga || carga.challenge.signature !== d.firma) return "CAPTCHA_INVALID";
    try {
      const r = await verifySolution({ challenge: carga.challenge, solution: carga.solution, deriveKey: pbkdf2.deriveKey, hmacSignatureSecret: llave });
      if (r.expired) return "CAPTCHA_EXPIRED";
      return r.verified ? null : "CAPTCHA_INVALID";
    } catch {
      return "CAPTCHA_INVALID";
    }
  }

  return {
    modo: "simulado",
    comprobar,
    async pedir(purpose) {
      await espera();
      for (const [k, v] of vivos) if (v.vence <= now()) vivos.delete(k);
      const challenge = (await createChallenge({
        algorithm: "PBKDF2/SHA-256",
        cost: costo,
        deriveKey: pbkdf2.deriveKey,
        expiresAt: Math.floor(Date.now() / 1000) + VIGENCIA_S,
        hmacSignatureSecret: llave,
        data: { purpose },
      })) as DesafioAltcha;
      const id = `sim-${aleatorio(12)}`;
      vivos.set(id, { firma: challenge.signature ?? "", purpose, vence: now() + VIGENCIA_S * 1000 });
      return { challenge_id: id, kind: "altcha", challenge, expires_in: VIGENCIA_S } satisfies Desafio;
    },
    async verificar(id, respuesta, purpose): Promise<PaseCaptcha> {
      await espera();
      const fallo = await comprobar(id, respuesta, purpose);
      if (fallo) throw new CaptchaError(fallo);
      return { pass: `sim-${aleatorio(16)}`, expires_in: VIGENCIA_S };
    },
  };
}

let compartido: SimuladorCaptcha | null = null;

/** Un solo simulador por página: el componente pide y el servicio simulado comprueba en el mismo. */
export function simuladorCaptcha(): SimuladorCaptcha {
  compartido ??= crearSimuladorCaptcha({ latenciaMs: 180 });
  return compartido;
}
