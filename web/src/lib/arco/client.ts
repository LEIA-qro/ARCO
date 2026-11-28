/**
 * Cliente tipado de la API del oficial. Todo pasa por el proxy del hub
 * (`hub/app.py` · `/api/officer/{path}` → API local de SEJUVE `/api/{path}`), en el mismo
 * origen que la web. En `npm run dev` el puente de `next.config.mjs` lleva estas rutas al hub.
 *
 * Sesión (node/auth.py, PR #58): `login()` devuelve un bearer de 30 min. `lib/sesion` lo guarda en
 * memoria y lo registra con `setAuth()`; desde ahí cada llamada lleva `Authorization: Bearer …` y un
 * 401 `AUTH_REQUIRED` avisa a `onAuthRequired` (la sesión venció o el nodo se reinició).
 */
import {
  CUENTA_CEA_RE,
  CURP_RE,
  FOLIO_RE,
  type AuditEntry,
  type DemoUnauthorizedResponse,
  type HttpRejectionBody,
  type ValidationIssue,
  type VerifyRequest,
  type VerifyResponse,
} from "./types";

export const OFFICER_API = "/api/officer";
export const DEFAULT_TIMEOUT_MS = 10_000; // el proxy del hub corta a los 10 s (httpx timeout=10)

// ---------------------------------------------------------------- errores

export type ArcoErrorKind =
  /** no hubo respuesta: hub apagado, puente de dev sin backend, CORS, DNS */
  | "red"
  /** se acabó `timeoutMs` */
  | "timeout"
  /** quien llamó abortó con su propia señal */
  | "abortado"
  /** HTTP 2xx pero el cuerpo no es JSON */
  | "no_json"
  /** HTTP ≠ 2xx; `rejection` trae el `{detail}` si el cuerpo era JSON */
  | "http";

export class ArcoApiError extends Error {
  readonly kind: ArcoErrorKind;
  readonly status: number | null;
  /** cuerpo JSON de un HTTP ≠ 2xx (403 POLICY_NO_PURPOSE, 422 validación, 404) */
  readonly rejection: HttpRejectionBody | null;
  /** texto crudo cuando el cuerpo no era JSON (p. ej. "Internal Server Error") */
  readonly bodyText: string | null;
  /** cabecera `X-ARCO-Tx-Id` del rechazo local (hoy el proxy del hub no la reenvía) */
  readonly txId: string | null;
  /** cabecera `Retry-After` del 429, en segundos (hoy el proxy del hub no la reenvía) */
  readonly retryAfterS: number | null;

  constructor(
    kind: ArcoErrorKind,
    message: string,
    opts: {
      status?: number | null;
      rejection?: HttpRejectionBody | null;
      bodyText?: string | null;
      txId?: string | null;
      retryAfterS?: number | null;
      cause?: unknown;
    } = {},
  ) {
    super(message, { cause: opts.cause });
    this.name = "ArcoApiError";
    this.kind = kind;
    this.status = opts.status ?? null;
    this.rejection = opts.rejection ?? null;
    this.bodyText = opts.bodyText ?? null;
    this.txId = opts.txId ?? null;
    this.retryAfterS = opts.retryAfterS ?? null;
  }

  /** `"POLICY_NO_PURPOSE"`, `"RATE_LIMIT"`, `"CONFIG_EXPIRED"`… cuando `detail` es un código. */
  get code(): string | null {
    const d = this.rejection?.detail;
    return typeof d === "string" ? d : null;
  }

  /** Errores de validación del 422, si los hay. */
  get issues(): ValidationIssue[] {
    const d = this.rejection?.detail;
    return Array.isArray(d) ? d : [];
  }
}

export function isArcoApiError(err: unknown): err is ArcoApiError {
  return err instanceof ArcoApiError;
}

// ---------------------------------------------------------------- transporte

export interface RequestOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  /** prefijo de origen; vacío = mismo origen (lo normal) */
  baseUrl?: string;
  /** para tests o para Node: otra implementación de fetch */
  fetch?: typeof fetch;
  /** false = sin `Authorization` y sin avisar a `onAuthRequired` (login y sondeo de salud) */
  auth?: boolean;
}

// ---------------------------------------------------------------- sesión

export interface AuthHooks {
  /** bearer vigente o null */
  token: () => string | null;
  /** un 401 AUTH_REQUIRED con token: la sesión ya no vale */
  onAuthRequired: () => void;
}

let authHooks: AuthHooks | null = null;

/** Lo registra `lib/sesion` una vez, en el cliente. `null` lo quita (tests). */
export function setAuth(hooks: AuthHooks | null): void {
  authHooks = hooks;
}

/** Los hooks registrados (o null). Los usa el lector de `/events`, que también manda el bearer. */
export function currentAuth(): AuthHooks | null {
  return authHooks;
}

function isRejectionBody(v: unknown): v is HttpRejectionBody {
  return typeof v === "object" && v !== null && "detail" in v;
}

/** Transporte común (también lo usa `captcha.ts`). */
export async function request<T>(method: "GET" | "POST", path: string, body: unknown, opts: RequestOptions = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal, baseUrl = "", fetch: doFetch = globalThis.fetch, auth = true } = opts;
  const token = auth ? (authHooks?.token() ?? null) : null;
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);
  const onOuterAbort = () => ctrl.abort();
  if (signal) {
    if (signal.aborted) ctrl.abort();
    else signal.addEventListener("abort", onOuterAbort, { once: true });
  }

  try {
    let res: Response;
    try {
      const headers: Record<string, string> = { accept: "application/json" };
      if (body !== undefined) headers["content-type"] = "application/json";
      if (token) headers.authorization = `Bearer ${token}`;
      res = await doFetch(baseUrl + path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: ctrl.signal,
        cache: "no-store",
      });
    } catch (cause) {
      if (timedOut) throw new ArcoApiError("timeout", `${method} ${path}: sin respuesta en ${timeoutMs} ms`, { cause });
      if (ctrl.signal.aborted) throw new ArcoApiError("abortado", `${method} ${path}: cancelado`, { cause });
      throw new ArcoApiError("red", `${method} ${path}: no se pudo conectar con el hub`, { cause });
    }

    let text: string;
    try {
      text = await res.text();
    } catch (cause) {
      if (timedOut) throw new ArcoApiError("timeout", `${method} ${path}: respuesta incompleta en ${timeoutMs} ms`, { status: res.status, cause });
      throw new ArcoApiError("red", `${method} ${path}: se cortó la respuesta`, { status: res.status, cause });
    }

    let json: unknown;
    let parsed = false;
    try {
      json = JSON.parse(text);
      parsed = true;
    } catch {
      /* se decide abajo según el status */
    }

    if (!res.ok) {
      const rejection = parsed && isRejectionBody(json) ? json : null;
      const detail = rejection ? (typeof rejection.detail === "string" ? rejection.detail : "validación") : text.slice(0, 120);
      const retry = Number(res.headers.get("retry-after"));
      if (res.status === 401 && token && rejection?.detail === "AUTH_REQUIRED") authHooks?.onAuthRequired();
      throw new ArcoApiError("http", `${method} ${path}: HTTP ${res.status} (${detail})`, {
        status: res.status,
        rejection,
        bodyText: rejection ? null : text,
        txId: res.headers.get("x-arco-tx-id"),
        retryAfterS: Number.isFinite(retry) && retry > 0 ? retry : null,
      });
    }
    if (!parsed) {
      throw new ArcoApiError("no_json", `${method} ${path}: HTTP ${res.status} pero el cuerpo no es JSON`, { status: res.status, bodyText: text });
    }
    return json as T;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onOuterAbort);
  }
}

// ---------------------------------------------------------------- endpoints

/** `POST /api/officer/verify` → `node/app.py` · verify_applicant(). */
export function verify(body: VerifyRequest, opts?: RequestOptions): Promise<VerifyResponse> {
  return request<VerifyResponse>("POST", `${OFFICER_API}/verify`, body, opts);
}

/** `POST /api/officer/demo/unauthorized` → ataque simulado contra Finanzas. Contesta 200 con status "deny". */
export function demoUnauthorized(body: VerifyRequest, opts?: RequestOptions): Promise<DemoUnauthorizedResponse> {
  return request<DemoUnauthorizedResponse>("POST", `${OFFICER_API}/demo/unauthorized`, body, opts);
}

/** `GET /api/officer/audit` → bitácora completa de SEJUVE, en orden de `seq`. */
export function audit(opts?: RequestOptions): Promise<AuditEntry[]> {
  return request<AuditEntry[]>("GET", `${OFFICER_API}/audit`, undefined, opts);
}

/** `node/auth.py` · Auth.login(): el actor de la sesión más el bearer. */
export interface SessionActor {
  officer_ref: string;
  role: "operador_tramite" | "supervisor_area" | "dpo" | "admin_nodo";
  purpose_codes: string[];
  /** "Modo demo" si el nodo corre con ARCO_DEMO_MODE=1 */
  demo_label: string | null;
}
export interface LoginResponse extends SessionActor {
  access_token: string;
  token_type: "bearer";
  /** segundos (1800) */
  expires_in: number;
}

/** Desafío resuelto que viaja con el login (issue 91). */
export interface CaptchaRespuesta {
  id: string;
  respuesta: string;
}

/**
 * `POST /api/officer/auth/login`. 401 `LOGIN_FAILED` (usuario, contraseña o código, sin distinguir),
 * 429 `LOGIN_LOCKED` con `Retry-After`, 422 si el usuario no cumple `^[a-z][a-z0-9_]{2,31}$`.
 * Con `captcha` agrega `captcha_id` y `captcha_answer` (cambio aditivo del issue 91); el nodo
 * contesta 400 `CAPTCHA_REQUIRED` · `CAPTCHA_INVALID` · `CAPTCHA_EXPIRED` · `CAPTCHA_USED` y, en ese
 * caso, no evalúa las credenciales. El desafío se gasta en cada intento, salga como salga.
 */
export function login(
  body: { username: string; password: string; totp: string; captcha?: CaptchaRespuesta | null },
  opts?: RequestOptions,
): Promise<LoginResponse> {
  const { captcha, ...resto } = body;
  const payload = captcha ? { ...resto, captcha_id: captcha.id, captcha_answer: captcha.respuesta } : resto;
  return request<LoginResponse>("POST", `${OFFICER_API}/auth/login`, payload, { ...opts, auth: false });
}

/**
 * `GET /api/officer/auth/session`: el actor de la sesión vigente. Sin token sirve de sondeo de
 * salud (no hay `/api/health`): un 401 quiere decir que el servidor contesta.
 */
export function session(opts?: RequestOptions): Promise<SessionActor> {
  return request<SessionActor>("GET", `${OFFICER_API}/auth/session`, undefined, opts);
}

/** `POST /api/officer/auth/logout`: revoca el bearer en el nodo. */
export function logout(opts?: RequestOptions): Promise<{ ok: true }> {
  return request<{ ok: true }>("POST", `${OFFICER_API}/auth/logout`, undefined, opts);
}

/**
 * `POST /api/officer/registry/refresh` (solo `admin_nodo`). 200 `{ version }`; 503
 * `CONFIG_UPDATE_REJECTED` si el registro ofreció una configuración inválida (se conserva la anterior).
 */
export function refreshRegistry(opts?: RequestOptions): Promise<{ version: number }> {
  return request<{ version: number }>("POST", `${OFFICER_API}/registry/refresh`, undefined, opts);
}

// ---------------------------------------------------------------- folios y validación local

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  globalThis.crypto.getRandomValues(buf);
  return Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Folio válido para `FOLIO_RE` (`^[A-Z]{3}-\d{4}-[0-9a-f]{12}$`), con sufijo aleatorio
 * criptográfico (C29: nunca secuencial). `newFolio()` → `"SEJ-2026-3f9a1c7e5b2d"`.
 */
export function newFolio(prefix = "SEJ", year: number = new Date().getFullYear()): string {
  if (!/^[A-Z]{3}$/.test(prefix)) throw new RangeError(`prefijo de folio inválido: ${prefix} (3 letras mayúsculas)`);
  if (!Number.isInteger(year) || year < 0 || year > 9999) throw new RangeError(`año de folio inválido: ${year}`);
  return `${prefix}-${String(year).padStart(4, "0")}-${randomHex(6)}`;
}

export type VerifyField = "folio" | "curp" | "cuenta_cea" | "officer_ref";

/**
 * Las mismas reglas que pydantic aplica a VerifyRequest, para avisar antes de mandar.
 * Devuelve los campos inválidos; vacío = el backend no lo va a rechazar por forma.
 */
export function validateVerifyRequest(body: VerifyRequest): VerifyField[] {
  const bad: VerifyField[] = [];
  if (!FOLIO_RE.test(body.folio)) bad.push("folio");
  if (!CURP_RE.test(body.curp)) bad.push("curp");
  if (body.cuenta_cea != null && !CUENTA_CEA_RE.test(body.cuenta_cea)) bad.push("cuenta_cea");
  if (body.officer_ref !== undefined && body.officer_ref.length > 64) bad.push("officer_ref");
  return bad;
}
