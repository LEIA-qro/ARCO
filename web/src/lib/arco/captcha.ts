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
  /** siempre null: quedó del desafío de caracteres; las imágenes van en `images` */
  image: string | null;
  /**
   * En `imagen`: las 9 casillas de la cuadrícula de 3 × 3, en orden de lectura, como
   * `data:image/png;base64,…` del nodo (o `data:image/svg+xml` del simulador). null en `texto`.
   */
  images: string[] | null;
  /** "Selecciona todas las imágenes con una llave" | "¿Cuánto es siete más cuatro?" */
  prompt: string;
  /** en `imagen`, lo que hay que buscar ("una llave"), para destacarlo; null en `texto` */
  target: string | null;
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

/**
 * Lo que el componente guarda del desafío vigente (contrato del issue 91, más `vence`).
 * `respuesta`: en `imagen`, las casillas elegidas como índices separados por comas ("0,4,7");
 * en `texto`, lo que la persona escribió.
 */
export interface EstadoCaptcha {
  id: string;
  respuesta: string;
  kind: TipoCaptcha;
  /** epoch ms en que vence el desafío (para pedir otro si vence en el paso del código) */
  vence: number;
}

/** Casillas de la cuadrícula: 3 × 3. */
export const CASILLAS = 9;

/** "4,0,7" → [0, 4, 7] (sin repetidos ni basura). */
export function casillasElegidas(respuesta: string): number[] {
  const vistos = new Set<number>();
  for (const parte of respuesta.split(",")) {
    const n = Number(parte.trim());
    if (parte.trim() !== "" && Number.isInteger(n) && n >= 0 && n < CASILLAS) vistos.add(n);
  }
  return [...vistos].sort((a, b) => a - b);
}

/** Marca o desmarca una casilla y devuelve la respuesta en su forma canónica ("0,4,7"). */
export function alternarCasilla(respuesta: string, i: number): string {
  const actuales = casillasElegidas(respuesta);
  const sin = actuales.filter((n) => n !== i);
  return (sin.length === actuales.length ? [...actuales, i].sort((a, b) => a - b) : sin).join(",");
}

/** Respuesta lista para mandar: hay desafío, no venció y la persona eligió o escribió algo. */
export function captchaListo(c: EstadoCaptcha | null, ahora: number = Date.now()): c is EstadoCaptcha {
  return !!c && c.respuesta.trim().length > 0 && c.vence > ahora;
}

// ---------------------------------------------------------------- textos

export const TC = {
  /** antes de lo que hay que buscar: "Selecciona todas las imágenes con" + "una llave" */
  instruccion: "Selecciona todas las imágenes con",
  /** nombre accesible de cada casilla; nunca dice qué muestra */
  casilla: (i: number, total: number) => `Imagen ${i} de ${total}`,
  otraImagen: "Otro reto",
  otraPregunta: "Otra pregunta",
  noVeo: "No puedo ver las imágenes",
  usarImagen: "Usar imágenes",
  cargando: "Cargando…",
  verificando: "Verificando…",
  nueva: "Nuevo reto.",
  nuevaPregunta: "Nueva pregunta.",
  vencio: "Venció. Te mostramos otro.",
  vacioImagen: "Selecciona las imágenes que correspondan.",
  vacioTexto: "Escribe la respuesta.",
} as const;

/** "40 s" o "5 min", para decir cuánto falta en un 429. */
export function plazo(s: number): string {
  return s < 90 ? `${Math.ceil(s)} s` : `${Math.ceil(s / 60)} min`;
}

/** Texto del error de un CAPTCHA, junto al reto (`aria-describedby`). `esperaS`: el `Retry-After` de un 429. */
export function textoFalloCaptcha(f: FalloCaptcha, kind: TipoCaptcha, esperaS?: number | null): string {
  const imagen = kind === "imagen";
  const cosa = imagen ? "el nuevo reto" : "la nueva pregunta";
  switch (f) {
    case "CAPTCHA_INVALID":
      return imagen ? "La selección no coincide. Intenta con el nuevo reto." : "No es correcta. Responde la nueva pregunta.";
    case "CAPTCHA_EXPIRED":
      return `Venció antes de enviarse. Resuelve ${cosa}.`;
    case "CAPTCHA_USED":
    case "CAPTCHA_REQUIRED":
      return `Resuelve ${cosa} para continuar.`;
    case "RATE_LIMIT": {
      const cuando = esperaS ? `en ${plazo(esperaS)}` : "en un momento";
      return imagen ? `Pediste demasiados seguidos. Te mostramos otro ${cuando}.` : `Pediste demasiadas seguidas. Te mostramos otra ${cuando}.`;
    }
    case "SIN_CONEXION":
      return imagen ? "No pudimos cargarlo. Revisa la conexión." : "No pudimos cargarla. Revisa la conexión.";
    case "GENERICO":
      return imagen ? "No pudimos cargarlo. Pide otro." : "No pudimos cargarla. Pide otra.";
  }
}
