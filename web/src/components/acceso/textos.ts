/** Textos exactos de archivo:doc/design/login/DISENO.md §2.3–§2.5. Un solo lugar, para que no se desvíen. */
import type { AuthErrorCode } from "./servicio";

export const T = {
  titulo: "Entrar a ARCO",
  usuario: "Usuario",
  contrasena: "Contraseña",
  mostrar: "Mostrar contraseña",
  ocultar: "Ocultar contraseña",
  mayus: "Bloq Mayús está activado.",
  continuar: "Continuar",

  codigoTitulo: "Código de verificación",
  codigoTexto: "Escribe los 6 dígitos que muestra tu aplicación de autenticación.",
  cambiar: "Cambiar",
  entrar: "Entrar",
  verificando: "Verificando…",

  vacioUsuario: "Escribe tu usuario.",
  vacioContrasena: "Escribe tu contraseña.",
  vacioCodigo: "Escribe los 6 dígitos del código.",

  demoTab: "Demo",
  demoInsignia: "Datos ficticios",
  accesoTab: "Acceso",
  demoCiudadano: "Entrar como ciudadano",
  servidores: "Servidores públicos",
  volverCiudadano: "Ciudadano",
  entrando: "Entrando…",

  expirada: "Tu sesión terminó. Vuelve a entrar para continuar.",
  salida: "Cerraste sesión.",

  hubOk: "Servidor disponible",
  hubNo: "Sin conexión con el servidor",
  hubComprobando: "Comprobando el servidor",
  hubDireccion: "127.0.0.1:8787",
  sr: "ARCO verifica requisitos sin copiar datos: la dependencia que pregunta recibe solo un sí o un no firmado, y el dato se queda con su dueño.",
} as const;

export interface TextoError {
  titulo: string;
  cuerpo?: string;
  /** acción que ofrece la alerta */
  accion?: { texto: string; tipo: "volver" | "reintentar" };
  /** destructiva (error del usuario) o neutra (problema del sistema) */
  tono: "error" | "neutro";
}

/** Clave de error tal como la muestra la pantalla. */
export type ErrorPantalla = AuthErrorCode;

export const ERRORES: Record<ErrorPantalla, TextoError> = {
  CREDENCIALES: {
    titulo: "No pudimos verificar tu acceso.",
    cuerpo: "El usuario, la contraseña o el código no coinciden. Revisa el código o vuelve a escribir tu contraseña.",
    accion: { texto: "Volver a escribir la contraseña", tipo: "volver" },
    tono: "error",
  },
  BLOQUEADO: {
    titulo: "Acceso pausado por seguridad.",
    cuerpo: "Hubo demasiados intentos fallidos. Espera 5 minutos y vuelve a intentarlo.",
    tono: "error",
  },
  SIN_CONEXION: {
    titulo: "No hay conexión con ARCO.",
    cuerpo: "No pudimos contactar al servidor. Revisa la red o avisa al equipo de soporte y vuelve a intentarlo.",
    accion: { texto: "Reintentar", tipo: "reintentar" },
    tono: "neutro",
  },
  DEMO_NO_DISPONIBLE: {
    titulo: "El Modo demo no está activo en este servidor.",
    tono: "neutro",
  },
  // el formulario lo muestra junto al CAPTCHA (lib/arco/captcha.ts · textoFalloCaptcha); esto es el respaldo
  CAPTCHA: {
    titulo: "Resuelve la nueva imagen para continuar.",
    tono: "error",
  },
  GENERICO: {
    titulo: "No pudimos completar el acceso.",
    cuerpo: "Inténtalo de nuevo en un momento.",
    tono: "error",
  },
};
