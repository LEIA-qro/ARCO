/**
 * CAPTCHA (issue 91): ALTCHA, CAPTCHA de código abierto por prueba de trabajo (https://altcha.org,
 * licencia MIT). El nodo firma el desafío; el navegador lo resuelve con `<altcha-widget>` (paquete
 * npm `altcha`, incluido en el build, sin CDN) en un Web Worker del mismo origen. Nadie fuera de la
 * máquina ve a la persona: funciona sin internet y cumple la CSP estricta del hub.
 *
 * Cliente de la API del nodo, por el proxy del hub (`/api/officer/captcha/*` → `/api/captcha/*`), y
 * la interfaz común que usa `components/captcha/captcha.tsx` con dos fuentes:
 *
 * - `fuenteServidor`: el desafío lo emite y lo verifica el nodo. Es la única que cuenta.
 * - `captcha-simulado.ts`: el desafío se crea en el navegador para la web de demostración, que corre
 *   sin backend. NO es un control de seguridad (la llave vive en esta misma página).
 *
 * Lo que este CAPTCHA hace es encarecer la automatización barata; no detiene a un atacante decidido
 * (un script también puede pagar la prueba de trabajo). El control fuerte del login sigue siendo
 * contraseña + TOTP + bloqueo tras 5 fallos.
 *
 * Nunca viaja la CURP ni el folio en una petición del CAPTCHA: el cuerpo es solo `{purpose, kind}` o
 * `{challenge_id, answer, purpose}`.
 */
import { OFFICER_API, isArcoApiError, request, type RequestOptions } from "./client";

export type PropositoCaptcha = "login" | "tracker";
export type TipoCaptcha = "altcha";

/** Desafío de ALTCHA (protocolo v2), tal como lo firma el nodo (`altcha.create_challenge`). */
export interface DesafioAltcha {
  parameters: {
    algorithm: string;
    nonce: string;
    salt: string;
    cost: number;
    keyLength: number;
    keyPrefix: string;
    expiresAt?: number;
    data?: Record<string, string | number | boolean | null>;
  };
  signature?: string;
}

/** `POST /api/captcha/challenge` → 200. */
export interface Desafio {
  challenge_id: string;
  kind: TipoCaptcha;
  challenge: DesafioAltcha;
  /** segundos */
  expires_in: number;
}

/** `POST /api/captcha/verify` → 200: pase de un solo uso para el rastreador. */
export interface PaseCaptcha {
  pass: string;
  expires_in: number;
}

/** Códigos del nodo (400 `{detail}`); tienen texto en `labels.ts`. */
export const CAPTCHA_CODES = ["CAPTCHA_REQUIRED", "CAPTCHA_INVALID", "CAPTCHA_EXPIRED", "CAPTCHA_USED"] as const;
export type CaptchaCodigo = (typeof CAPTCHA_CODES)[number];

export function esCodigoCaptcha(v: unknown): v is CaptchaCodigo {
  return typeof v === "string" && (CAPTCHA_CODES as readonly string[]).includes(v);
}

/** Lo que la pantalla distingue de un fallo del CAPTCHA. */
export type FalloCaptcha = CaptchaCodigo | "RATE_LIMIT" | "SIN_CONEXION" | "GENERICO";

export class CaptchaError extends Error {
  /** `esperaS`: el `Retry-After` de un 429, en segundos (null si no vino) */
  constructor(readonly codigo: FalloCaptcha, readonly esperaS: number | null = null) {
    super(codigo);
    this.name = "CaptchaError";
  }
}

/** Error del transporte → fallo del CAPTCHA. */
export function falloCaptcha(e: unknown): FalloCaptcha {
  if (e instanceof CaptchaError) return e.codigo;
  if (!isArcoApiError(e)) return "GENERICO";
  if (e.kind === "red" || e.kind === "timeout") return "SIN_CONEXION";
  if (e.kind !== "http") return "GENERICO";
  if (esCodigoCaptcha(e.code)) return e.code;
  if (e.status === 429) return "RATE_LIMIT";
  if (e.status === 502 || e.status === 504) return "SIN_CONEXION";
  return "GENERICO";
}

// ---------------------------------------------------------------- API del nodo

/** `POST /api/officer/captcha/challenge` (sin sesión). 429 `RATE_LIMIT` si se piden demasiados. */
export function pedirDesafio(purpose: PropositoCaptcha, opts?: RequestOptions): Promise<Desafio> {
  return request<Desafio>("POST", `${OFFICER_API}/captcha/challenge`, { purpose, kind: "altcha" }, { ...opts, auth: false });
}

/**
 * `POST /api/officer/captcha/verify` (sin sesión): canjea la respuesta por un pase de un solo uso.
 * Hoy ningún endpoint consume ese pase (el rastreador aún no existe en el backend, issue 26).
 */
export function verificar(id: string, respuesta: string, purpose: PropositoCaptcha = "tracker", opts?: RequestOptions): Promise<PaseCaptcha> {
  return request<PaseCaptcha>("POST", `${OFFICER_API}/captcha/verify`, { challenge_id: id, answer: respuesta, purpose }, { ...opts, auth: false });
}

// ---------------------------------------------------------------- fuente común

export interface FuenteCaptcha {
  /** `simulado` = generado en el navegador; solo para la demostración, no protege nada */
  readonly modo: "servidor" | "simulado";
  /** lanza `CaptchaError` */
  pedir(purpose: PropositoCaptcha): Promise<Desafio>;
  /** lanza `CaptchaError` */
  verificar(id: string, respuesta: string, purpose: PropositoCaptcha): Promise<PaseCaptcha>;
}

export function crearFuenteServidor(opts?: RequestOptions): FuenteCaptcha {
  const envolver = async <T,>(p: Promise<T>): Promise<T> => {
    try {
      return await p;
    } catch (e) {
      throw new CaptchaError(falloCaptcha(e), isArcoApiError(e) ? e.retryAfterS : null);
    }
  };
  return {
    modo: "servidor",
    pedir: (purpose) => envolver(pedirDesafio(purpose, opts)),
    verificar: (id, respuesta, purpose) => envolver(verificar(id, respuesta, purpose, opts)),
  };
}

/**
 * Lo que el componente guarda del desafío resuelto. `respuesta`: la carga útil que produce
 * `<altcha-widget>` al terminar la prueba de trabajo (base64 del desafío y su solución).
 */
export interface EstadoCaptcha {
  id: string;
  respuesta: string;
  kind: TipoCaptcha;
  /** epoch ms en que vence el desafío (para pedir otro si vence en el paso del código) */
  vence: number;
}

/** Respuesta lista para mandar: hay desafío resuelto y no venció. */
export function captchaListo(c: EstadoCaptcha | null, ahora: number = Date.now()): c is EstadoCaptcha {
  return !!c && c.respuesta.trim().length > 0 && c.vence > ahora;
}

// ---------------------------------------------------------------- textos

export const TC = {
  nombre: "Verificación contra robots",
  cargando: "Preparando la verificación…",
  verificando: "Verificando…",
  nueva: "Nueva verificación.",
  vencio: "Venció. Vuelve a marcar la casilla.",
  vacio: "Marca la casilla de verificación.",
  otra: "Otra verificación",
} as const;

/** "40 s" o "5 min", para decir cuánto falta en un 429. */
export function plazo(s: number): string {
  return s < 90 ? `${Math.ceil(s)} s` : `${Math.ceil(s / 60)} min`;
}

/** Texto del error de un CAPTCHA, junto al reto (`aria-describedby`). `esperaS`: el `Retry-After` de un 429. */
export function textoFalloCaptcha(f: FalloCaptcha, _kind?: TipoCaptcha, esperaS?: number | null): string {
  switch (f) {
    case "CAPTCHA_INVALID":
      return "La verificación no pasó. Marca otra vez la casilla.";
    case "CAPTCHA_EXPIRED":
      return "Venció antes de enviarse. Marca otra vez la casilla.";
    case "CAPTCHA_USED":
    case "CAPTCHA_REQUIRED":
      return "Marca la casilla de verificación para continuar.";
    case "RATE_LIMIT":
      return `Pediste demasiadas verificaciones seguidas. Te damos otra ${esperaS ? `en ${plazo(esperaS)}` : "en un momento"}.`;
    case "SIN_CONEXION":
      return "No pudimos preparar la verificación. Revisa la conexión.";
    case "GENERICO":
      return "No pudimos preparar la verificación. Pide otra.";
  }
}
