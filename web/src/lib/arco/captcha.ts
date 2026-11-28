/**
 * CAPTCHA autoalojado (issue 91). Cliente de la API del nodo, por el proxy del hub
 * (`/api/officer/captcha/*` → `/api/captcha/*`), y la interfaz común que usa el componente
 * `components/captcha/captcha.tsx` con dos fuentes:
 *
 * - `fuenteServidor`: el desafío lo genera y lo verifica el nodo. Es la única que cuenta.
 * - `captcha-simulado.ts`: el desafío se genera en el navegador para la web de demostración, que
 *   corre sin backend. NO es un control de seguridad (la respuesta vive en esta misma página).
 *
 * Lo que este CAPTCHA hace es encarecer la automatización barata; no detiene a un atacante
 * decidido. El control fuerte del login sigue siendo contraseña + TOTP + bloqueo tras 5 fallos.
 *
 * Nunca viaja la CURP ni el folio en una petición del CAPTCHA: el cuerpo es solo
 * `{purpose, kind}` o `{challenge_id, answer, purpose}`.
 */
import { OFFICER_API, isArcoApiError, request, type RequestOptions } from "./client";

export type PropositoCaptcha = "login" | "tracker";
export type TipoCaptcha = "imagen" | "texto";

/** `POST /api/captcha/challenge` → 200. */
export interface Desafio {
  challenge_id: string;
  kind: TipoCaptcha;
  /** `data:image/png;base64,…` del nodo (o `data:image/svg+xml` del simulador) en `imagen`; null en `texto` */
  image: string | null;
  /** "Escribe los 5 caracteres" | "¿Cuánto es siete más cuatro?" */
  prompt: string;
  /** segundos */
  expires_in: number;
}

/** `POST /api/captcha/verify` → 200: pase de un solo uso para el rastreador. */
export interface PaseCaptcha {
  pass: string;
  expires_in: number;
}

/** Códigos nuevos del nodo (400 `{detail}`); tienen texto en `labels.ts`. */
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
export function pedirDesafio(purpose: PropositoCaptcha, kind: TipoCaptcha = "imagen", opts?: RequestOptions): Promise<Desafio> {
  return request<Desafio>("POST", `${OFFICER_API}/captcha/challenge`, { purpose, kind }, { ...opts, auth: false });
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
  pedir(purpose: PropositoCaptcha, kind: TipoCaptcha): Promise<Desafio>;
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
    pedir: (purpose, kind) => envolver(pedirDesafio(purpose, kind, opts)),
    verificar: (id, respuesta, purpose) => envolver(verificar(id, respuesta, purpose, opts)),
  };
}

/** Lo que el componente guarda del desafío vigente (contrato del issue 91, más `vence`). */
export interface EstadoCaptcha {
  id: string;
  respuesta: string;
  kind: TipoCaptcha;
  /** epoch ms en que vence el desafío (para pedir otro si vence en el paso del código) */
  vence: number;
}

/** Respuesta lista para mandar: hay desafío, no venció y la persona escribió algo. */
export function captchaListo(c: EstadoCaptcha | null, ahora: number = Date.now()): c is EstadoCaptcha {
  return !!c && c.respuesta.trim().length > 0 && c.vence > ahora;
}

// ---------------------------------------------------------------- textos

export const TC = {
  altImagen: "Imagen con caracteres distorsionados",
  otraImagen: "Otra imagen",
  otraPregunta: "Otra pregunta",
  noVeo: "No puedo ver la imagen",
  usarImagen: "Usar imagen",
  cargando: "Cargando…",
  nueva: "Nueva imagen.",
  nuevaPregunta: "Nueva pregunta.",
  vencio: "Venció. Te mostramos otra.",
  vacioImagen: "Escribe los caracteres de la imagen.",
  vacioTexto: "Escribe la respuesta.",
} as const;

/** "40 s" o "5 min", para decir cuánto falta en un 429. */
export function plazo(s: number): string {
  return s < 90 ? `${Math.ceil(s)} s` : `${Math.ceil(s / 60)} min`;
}

/** Texto del error de un CAPTCHA, para el campo (`aria-describedby`). `esperaS`: el `Retry-After` de un 429. */
export function textoFalloCaptcha(f: FalloCaptcha, kind: TipoCaptcha, esperaS?: number | null): string {
  const cosa = kind === "imagen" ? "la nueva imagen" : "la nueva pregunta";
  switch (f) {
    case "CAPTCHA_INVALID":
      return kind === "imagen" ? "No coincide. Prueba con la nueva imagen." : "No es correcta. Responde la nueva pregunta.";
    case "CAPTCHA_EXPIRED":
      return `Venció antes de enviarse. Resuelve ${cosa}.`;
    case "CAPTCHA_USED":
    case "CAPTCHA_REQUIRED":
      return `Resuelve ${cosa} para continuar.`;
    case "RATE_LIMIT":
      return esperaS ? `Pediste demasiadas seguidas. Te mostramos otra en ${plazo(esperaS)}.` : "Pediste demasiadas seguidas. Te mostramos otra en un momento.";
    case "SIN_CONEXION":
      return "No pudimos cargarla. Revisa la conexión.";
    case "GENERICO":
      return "No pudimos cargarla. Pide otra.";
  }
}
