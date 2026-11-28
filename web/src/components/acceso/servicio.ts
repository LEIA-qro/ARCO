/**
 * Capa de acceso, tipada y LOCAL. El hub todavía no tiene autenticación (#16), así que esta capa
 * simula, de forma determinista, los endpoints que propone doc/design/login/DISENO.md §3.5:
 *
 *   GET  /api/auth/config   → { demo, validacion }
 *   POST /api/auth/login    → sesión | 401 CREDENCIALES | 423 BLOQUEADO      (variante "una" petición)
 *   POST /api/auth/login    → { desafio } y POST /api/auth/totp → sesión      (variante "dos")
 *   POST /api/auth/demo     → sesión (solo con la bandera de demo)
 *   GET  /api/health        → { ok: true }
 *
 * Cuando exista el backend, se escribe otro `AccesoServicio` con `fetch` y la pantalla no cambia.
 *
 * Reglas que la simulación cumple igual que el servidor (C29, #16):
 * - 5 intentos fallidos → bloqueo de 5 min. El contador es por usuario escrito y cuenta IGUAL si el
 *   usuario no existe; si no, el bloqueo revelaría qué usuarios existen.
 * - En la variante de una petición, contraseña mala y código malo dan la misma respuesta.
 * - Un código fallido cuenta como intento.
 *
 * Para provocar cada estado en revisión (nada de esto se muestra en pantalla):
 * - Usuarios: sejuve.op01, sejuve.sup01, sejuve.dpo, rc.admin. Contraseña: `verificar-sin-copiar`.
 *   Código válido: `135790`.
 * - Código `000000` → el servidor no contesta (sin conexión). Código `999999` → error no previsto.
 * - Cinco intentos fallidos con cualquier usuario → cuenta bloqueada.
 * - `?hub=caido` en la URL → el hub no responde a nada (indicador al pie y alerta al enviar).
 * - `?validacion=dos` → variante de dos peticiones (estado propio "código incorrecto").
 * - `?modo-demo=no` → el servidor arrancó sin la bandera de demo (no hay pestaña).
 */
import { ROLES, type RoleId } from "./roles";

export type Validacion = "una" | "dos";

export interface AuthConfig {
  demo: boolean;
  validacion: Validacion;
}

export interface Sesion {
  rol: RoleId;
  dependencia: string;
  nombre_visible: string;
  aterrizaje: string;
  demo: boolean;
}

/** Lista permitida: solo estos códigos tienen texto propio en la pantalla. */
export const AUTH_ERROR_CODES = ["CREDENCIALES", "CODIGO", "BLOQUEADO", "DEMO_NO_DISPONIBLE", "SIN_CONEXION", "GENERICO"] as const;
export type AuthErrorCode = (typeof AUTH_ERROR_CODES)[number];

export class AuthError extends Error {
  constructor(public readonly code: AuthErrorCode) {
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
  /** variante "una": usuario, contraseña y código en una sola petición */
  login(body: { usuario: string; contrasena: string; codigo: string }): Promise<Sesion>;
  /** variante "dos", paso 1: valida la contraseña y entrega un desafío de un solo uso */
  loginPaso1(body: { usuario: string; contrasena: string }): Promise<{ desafio: string }>;
  /** variante "dos", paso 2 */
  loginPaso2(body: { desafio: string; codigo: string }): Promise<Sesion>;
  demo(rol: RoleId): Promise<Sesion>;
  /**
   * Solo la simulación: lo que ya se sabe sin esperar la red (bandera de demo y salud del hub), para
   * pintar el primer cuadro completo. Un servicio real con `fetch` no lo implementa.
   */
  instantanea?(): { config: AuthConfig; salud: boolean };
}

// ---------------------------------------------------------------- simulación

export interface SimOptions {
  demo?: boolean;
  validacion?: Validacion;
  hubCaido?: boolean;
  /** latencia de una petición de acceso (ms) */
  latenciaMs?: number;
  now?: () => number;
}

const CONTRASENA = "verificar-sin-copiar";
const CODIGO_VALIDO = "135790";
const CODIGO_SIN_RED = "000000";
const CODIGO_ERROR = "999999";
const MAX_INTENTOS = 5;
const BLOQUEO_MS = 5 * 60_000;

const CUENTAS: Record<string, RoleId> = Object.fromEntries(
  Object.values(ROLES).map((r) => [r.usuarioDemo, r.id]),
);

function sesionDe(rol: RoleId, demo: boolean): Sesion {
  const r = ROLES[rol];
  return { rol, dependencia: r.dependencia, nombre_visible: r.nombre, aterrizaje: r.aterrizaje, demo };
}

export function createSimAcceso(opts: SimOptions = {}): AccesoServicio {
  const { demo = true, validacion = "una", hubCaido = false, latenciaMs = 750, now = Date.now } = opts;
  const intentos = new Map<string, { fallos: number; hasta: number }>();
  const desafios = new Map<string, string>();
  let n = 0;

  const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const clave = (u: string) => u.trim().toLowerCase();

  async function red<T>(ms: number, fn: () => T): Promise<T> {
    await espera(ms);
    if (hubCaido) throw new AuthError("SIN_CONEXION");
    return fn();
  }

  function revisarBloqueo(u: string) {
    const s = intentos.get(clave(u));
    if (s && s.hasta > now()) throw new AuthError("BLOQUEADO");
  }

  function fallo(u: string, code: AuthErrorCode): never {
    const k = clave(u);
    const s = intentos.get(k) ?? { fallos: 0, hasta: 0 };
    s.fallos += 1;
    if (s.fallos >= MAX_INTENTOS) {
      s.fallos = 0;
      s.hasta = now() + BLOQUEO_MS;
      intentos.set(k, s);
      throw new AuthError("BLOQUEADO");
    }
    intentos.set(k, s);
    throw new AuthError(code);
  }

  function exito(u: string): RoleId {
    intentos.delete(clave(u));
    return CUENTAS[clave(u)];
  }

  function codigoEspecial(codigo: string) {
    if (codigo === CODIGO_SIN_RED) throw new AuthError("SIN_CONEXION");
    if (codigo === CODIGO_ERROR) throw new Error("500");
  }

  return {
    instantanea: () => ({ config: { demo, validacion }, salud: !hubCaido }),
    config: () => red(120, () => ({ demo, validacion })),
    health: () =>
      espera(160).then(
        () => !hubCaido,
        () => false,
      ),

    login: ({ usuario, contrasena, codigo }) =>
      red(latenciaMs, () => {
        codigoEspecial(codigo);
        revisarBloqueo(usuario);
        const existe = clave(usuario) in CUENTAS;
        if (!existe || contrasena !== CONTRASENA || codigo !== CODIGO_VALIDO) fallo(usuario, "CREDENCIALES");
        return sesionDe(exito(usuario), false);
      }),

    loginPaso1: ({ usuario, contrasena }) =>
      red(latenciaMs, () => {
        revisarBloqueo(usuario);
        if (!(clave(usuario) in CUENTAS) || contrasena !== CONTRASENA) fallo(usuario, "CREDENCIALES");
        const desafio = `d${++n}`;
        desafios.set(desafio, usuario);
        return { desafio };
      }),

    loginPaso2: ({ desafio, codigo }) =>
      red(latenciaMs, () => {
        codigoEspecial(codigo);
        const usuario = desafios.get(desafio);
        if (!usuario) throw new AuthError("GENERICO");
        revisarBloqueo(usuario);
        if (codigo !== CODIGO_VALIDO) fallo(usuario, "CODIGO");
        desafios.delete(desafio);
        return sesionDe(exito(usuario), false);
      }),

    demo: (rol) =>
      red(Math.round(latenciaMs * 0.6), () => {
        if (!demo) throw new AuthError("DEMO_NO_DISPONIBLE");
        return sesionDe(rol, true);
      }),
  };
}

// ---------------------------------------------------------------- sesión en el navegador

/**
 * Hasta que exista la cookie HttpOnly del hub, la sesión simulada se deja en sessionStorage para que
 * el panel sepa qué rol entró. No guarda contraseña ni código: solo rol y si es Modo demo.
 */
export const SESION_KEY = "arco.sesion";

export function guardarSesion(s: Sesion) {
  try {
    sessionStorage.setItem(SESION_KEY, JSON.stringify(s));
  } catch {
    /* modo privado o almacenamiento lleno: el panel pedirá entrar de nuevo */
  }
}
