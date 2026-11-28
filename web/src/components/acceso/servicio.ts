/**
 * Capa de acceso, tipada. Dos implementaciones con la misma interfaz:
 *
 * - `createHubAcceso()`: el backend real (node/auth.py vía el proxy del hub). Una sola petición
 *   `POST /api/officer/auth/login { username, password, totp }`; la salud es
 *   `GET /api/officer/auth/session` sin token (401 = el servidor contesta). Sin Modo demo: el backend
 *   no tiene `/api/auth/demo`.
 * - `createSimulacion()`: simulación determinista para `fuente=mock`, con las mismas reglas que el
 *   servidor (C29, #16): 5 intentos fallidos → bloqueo de 5 min, por usuario escrito y aunque no
 *   exista; contraseña o código malos dan la misma respuesta; un código fallido cuenta como intento.
 *
 * CAPTCHA (issue 91): el desafío resuelto viaja en la misma petición de login (`captcha`). Con el
 * hub lo genera y verifica el nodo; en la simulación sale de `simuladorCaptcha()`, que se dibuja en
 * el navegador y NO es un control de seguridad (solo hace que la demostración se use igual).
 *
 * `crearAcceso()` elige según la fuente del panel (`?fuente=hub`). La sesión que devuelven es la de
 * `@/lib/sesion/sesion`.
 *
 * Para provocar cada estado en la simulación (nada de esto se muestra en pantalla):
 * - Usuarios: sejuve_op01, sejuve_sup01, sejuve_dpo, rc_admin (el backend exige
 *   `^[a-z][a-z0-9_]{2,31}$`). Contraseña: `verificar-sin-copiar`. Código válido: `135790`.
 * - Código `000000` → el servidor no contesta (sin conexión). Código `999999` → error no previsto.
 * - Cinco intentos fallidos con cualquier usuario → cuenta bloqueada.
 * - `?hub=caido` en la URL → el hub no responde a nada (indicador al pie y alerta al enviar).
 * - `?modo-demo=no` → sin pestaña de Modo demo.
 */
import { esCodigoCaptcha, type CaptchaCodigo, type FuenteCaptcha } from "@/lib/arco/captcha";
import { fuenteServidor } from "@/components/captcha/fuente";
import { simuladorCaptcha, type SimuladorCaptcha } from "@/lib/arco/captcha-simulado";
import { isArcoApiError, login as hubLogin, session as hubSession, type CaptchaRespuesta } from "@/lib/arco/client";
import type { Dependencia, FirmanteId, RolId } from "@/lib/permisos/tipos";
import { desdeLogin, guardarSesion as guardar, sesionDemo, type Sesion as SesionArco } from "@/lib/sesion/sesion";
import { readSource } from "@/components/panel/lib/source";
import { eleccionDemo } from "./eleccion-demo";

/** Solo queda la variante de una petición (el backend valida usuario, contraseña y código juntos). */
export type Validacion = "una";

export interface AuthConfig {
  demo: boolean;
  validacion: Validacion;
}

export type Sesion = SesionArco;

/** Lista permitida: solo estos códigos tienen texto propio en la pantalla. */
export const AUTH_ERROR_CODES = ["CREDENCIALES", "BLOQUEADO", "DEMO_NO_DISPONIBLE", "SIN_CONEXION", "GENERICO", "CAPTCHA"] as const;
export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

export class AuthError extends Error {
  constructor(
    public readonly code: AuthErrorCode,
    /** segundos de `Retry-After` en un bloqueo, si el servidor lo dijo */
    public readonly retryAfterS: number | null = null,
    /** con `code` "CAPTCHA": qué falló del desafío (las credenciales no se evaluaron) */
    public readonly captcha: CaptchaCodigo | null = null,
  ) {
    super(code);
    this.name = "AuthError";
  }
}

/** Cualquier cosa que no sea un `AuthError` conocido se trata como error genérico. */
export function authErrorCode(e: unknown): AuthErrorCode {
  if (e instanceof AuthError && (AUTH_ERROR_CODES as readonly string[]).includes(e.code)) return e.code;
  return "GENERICO";
}

export interface AccesoServicio {
  config(): Promise<AuthConfig>;
  health(): Promise<boolean>;
  /** usuario, contraseña, código y el CAPTCHA resuelto, en una sola petición */
  login(body: { usuario: string; contrasena: string; codigo: string; captcha?: CaptchaRespuesta | null }): Promise<Sesion>;
  /** de dónde sale el CAPTCHA del login; sin él, el formulario no lo muestra */
  captcha?: FuenteCaptcha;
  /** Modo demo. Sin `dep`/`firmante`, toma lo elegido en el selector (`eleccion-demo.ts`). */
  demo(rol: RolId, dep?: Dependencia | null, firmante?: FirmanteId): Promise<Sesion>;
  /**
   * Solo la simulación: lo que ya se sabe sin esperar la red (bandera de demo y salud del hub), para
   * pintar el primer cuadro completo. El servicio real no lo implementa.
   */
  instantanea?(): { config: AuthConfig; salud: boolean };
}

// ---------------------------------------------------------------- backend real

/** Errores del backend → códigos de la pantalla (ESPEC §2.4). */
export function errorDeHub(e: unknown): AuthError {
  if (!isArcoApiError(e)) return new AuthError("GENERICO");
  if (e.kind === "red" || e.kind === "timeout") return new AuthError("SIN_CONEXION");
  if (e.kind !== "http") return new AuthError("GENERICO");
  if (e.status === 400 && esCodigoCaptcha(e.code)) return new AuthError("CAPTCHA", null, e.code);
  if (e.status === 429) return new AuthError("BLOQUEADO", e.retryAfterS);
  // 422: el usuario no tiene la forma que exige el backend; se responde igual que credenciales malas
  if (e.status === 401 || e.status === 422) return new AuthError("CREDENCIALES");
  if (e.status === 502 || e.status === 504) return new AuthError("SIN_CONEXION");
  return new AuthError("GENERICO");
}

export function createHubAcceso(opts: { now?: () => number } = {}): AccesoServicio {
  const now = opts.now ?? Date.now;
  return {
    config: () => Promise.resolve({ demo: false, validacion: "una" }),
    health: async () => {
      try {
        await hubSession({ auth: false, timeoutMs: 2000 });
        return true;
      } catch (e) {
        return isArcoApiError(e) && e.kind === "http" && e.status === 401;
      }
    },
    captcha: fuenteServidor(), // estable: recrear el servicio no pide otro desafío
    login: async ({ usuario, contrasena, codigo, captcha }) => {
      try {
        return desdeLogin(await hubLogin({ username: usuario.trim(), password: contrasena, totp: codigo, captcha }), now());
      } catch (e) {
        throw errorDeHub(e);
      }
    },
    demo: () => Promise.reject(new AuthError("DEMO_NO_DISPONIBLE")),
  };
}

// ---------------------------------------------------------------- simulación

export interface SimOptions {
  demo?: boolean;
  /** se acepta por compatibilidad; solo existe "una" */
  validacion?: Validacion;
  hubCaido?: boolean;
  /** latencia de una petición de acceso (ms) */
  latenciaMs?: number;
  now?: () => number;
  /** CAPTCHA simulado (por omisión el compartido de la página); `false` = no se exige */
  captcha?: SimuladorCaptcha | false;
}

const CONTRASENA = "verificar-sin-copiar";
const CODIGO_VALIDO = "135790";
const CODIGO_SIN_RED = "000000";
const CODIGO_ERROR = "999999";
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 5 * 60_000;

/** Cuentas de la simulación: las mismas que se provisionarían con `python -m node.auth`. */
export const CUENTAS_SIMULADAS: Record<string, { rol: RolId; dependencia: Dependencia }> = {
  sejuve_op01: { rol: "operador", dependencia: "sejuve" },
  sejuve_sup01: { rol: "supervisor", dependencia: "sejuve" },
  sejuve_dpo: { rol: "dpo", dependencia: "sejuve" },
  rc_admin: { rol: "admin", dependencia: "registro_civil" },
};

/** Lo que devolvería el backend para esa cuenta: origen "backend", sin token (no hay servidor). */
function sesionSimulada(c: { rol: RolId; dependencia: Dependencia }, ahora: number): Sesion {
  return { ...sesionDemo(c.rol, c.dependencia), origen: "backend", etiquetaDemo: null, expira: ahora + 1800_000 };
}

export function createSimulacion(opts: SimOptions = {}): AccesoServicio {
  const { demo = true, hubCaido = false, latenciaMs = 750, now = Date.now } = opts;
  const captcha = opts.captcha === false ? null : (opts.captcha ?? simuladorCaptcha());
  const intentos = new Map<string, { fallos: number; hasta: number }>();

  const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const clave = (u: string) => u.trim().toLowerCase();

  async function red<T>(ms: number, fn: () => T | Promise<T>): Promise<T> {
    await espera(ms);
    if (hubCaido) throw new AuthError("SIN_CONEXION");
    return await fn();
  }

  function revisarBloqueo(u: string) {
    const s = intentos.get(clave(u));
    if (s && s.hasta > now()) throw new AuthError("BLOQUEADO", Math.ceil((s.hasta - now()) / 1000));
  }

  function fallo(u: string): never {
    const k = clave(u);
    const s = intentos.get(k) ?? { fallos: 0, hasta: 0 };
    s.fallos += 1;
    if (s.fallos >= MAX_INTENTOS) {
      s.fallos = 0;
      s.hasta = now() + BLOQUEO_MS;
      intentos.set(k, s);
      throw new AuthError("BLOQUEADO", BLOQUEO_MS / 1000);
    }
    intentos.set(k, s);
    throw new AuthError("CREDENCIALES");
  }

  return {
    instantanea: () => ({ config: { demo, validacion: "una" }, salud: !hubCaido }),
    config: () => red(120, () => ({ demo, validacion: "una" as const })),
    health: () =>
      espera(160).then(
        () => !hubCaido,
        () => false,
      ),

    ...(captcha ? { captcha } : {}),
    login: ({ usuario, contrasena, codigo, captcha: resuelto }) =>
      red(latenciaMs, async () => {
        if (codigo === CODIGO_SIN_RED) throw new AuthError("SIN_CONEXION");
        if (codigo === CODIGO_ERROR) throw new Error("500");
        // como el nodo: primero el CAPTCHA (se gasta siempre); si falla, ni se miran las credenciales
        const malCaptcha = await captcha?.comprobar(resuelto?.id, resuelto?.respuesta, "login");
        if (malCaptcha) throw new AuthError("CAPTCHA", null, malCaptcha);
        revisarBloqueo(usuario);
        const cuenta = CUENTAS_SIMULADAS[clave(usuario)];
        if (!cuenta || contrasena !== CONTRASENA || codigo !== CODIGO_VALIDO) fallo(usuario);
        intentos.delete(clave(usuario));
        return sesionSimulada(cuenta, now());
      }),

    demo: (rol, dep, firmante) =>
      red(Math.round(latenciaMs * 0.6), () => {
        if (!demo) throw new AuthError("DEMO_NO_DISPONIBLE");
        const e = eleccionDemo(rol);
        return sesionDemo(rol, dep ?? e.dependencia, firmante ?? e.firmante ?? undefined);
      }),
  };
}

/** El servicio que corresponde a la fuente del panel: hub real con `?fuente=hub`, si no la simulación. */
export function crearAcceso(opts: SimOptions = {}): AccesoServicio {
  return readSource() === "hub" ? createHubAcceso() : createSimulacion(opts);
}

/**
 * @deprecated Nombre que usa `pantalla.tsx` (otra rama la está reemplazando). Elige la fuente igual
 * que `crearAcceso()`; la simulación pura es `createSimulacion()`.
 */
export const createSimAcceso = crearAcceso;

// ---------------------------------------------------------------- sesión en el navegador

/** La sesión vive en `@/lib/sesion/sesion` (token solo en memoria). */
export function guardarSesion(s: Sesion): void {
  guardar(s);
}
