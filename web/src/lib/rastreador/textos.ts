/**
 * Textos y formato del portal ciudadano (/mis-datos/). Un solo lugar, en tuteo como el resto de la
 * web. Sin jerga: aquí no aparecen hash, JWS, nodo, política, purpose_code, tx_id ni ISO.
 */
import { nodeLabel } from "../arco/labels";
import { maskCurp } from "../../components/panel/lib/curp";
import type { ConsultaCiudadana } from "./tipos";

export const T = {
  marca: "Mis datos",
  demo: "Demostración con datos de ejemplo. El servicio real aún no está conectado.",
  /** rótulo del CAPTCHA simulado (sin hub): se genera en el navegador y no protege nada */
  captchaDemo: "Demostración",

  // 1 · identifícate
  titulo: "Consulta quién ha revisado tus datos",
  curp: "CURP",
  folio: "Folio de tu solicitud",
  folioAyuda: "Viene en el comprobante que te dio la dependencia.",
  consultar: "Consultar",
  consultando: "Consultando…",
  privacidad: "No guardamos tu CURP. Al salir se borra.",
  faltaCurp: "Escribe tu CURP completa: son 18 letras y números.",
  faltaFolio: "Escribe el folio de tu solicitud.",
  errorIdentificacion: "No encontramos una solicitud con esa CURP y ese folio. Revisa los dos datos.",
  errorConexion: "No pudimos consultar en este momento. Intenta de nuevo en unos minutos.",
  reintentar: "Intentar de nuevo",
  ejemplos: "Usar datos de ejemplo",
  saliste: "Saliste. Borramos tus datos de esta pantalla.",
  expiro: "Por seguridad borramos tus datos tras 10 minutos sin uso.",

  // 2 · tus consultas
  consultasTitulo: "Consultas sobre tus datos",
  salir: "Salir",
  vacioTitulo: "Nadie ha consultado tus datos.",
  vacioTexto: "Si una dependencia lo hace, aparecerá aquí.",
  pista: "Abre una consulta para ver el detalle o denunciarla.",

  // 3 · detalle
  atras: "Atrás",
  quien: "Quién preguntó",
  aQuien: "A quién",
  cuando: "Cuándo",
  tramite: "Para qué trámite",
  pregunta: "Qué preguntó",
  fundamento: "Con qué fundamento",
  respuesta: "Qué se respondió",
  sinFundamento: "Ninguno: no tenía permiso para esta consulta.",

  // 4 · qué puedo hacer
  queHacer: "¿Qué puedo hacer?",
  noReconozco: "No reconozco esta consulta",
  corregir: "Corregir un dato",
  aclaracion: "Pedir aclaración",
  copiar: "Copiar número de referencia",
  copiado: "Copiado",
  enPersona: "También puedes ir en persona:",

  // 5 · denuncia
  denunciar: "Denunciar esta consulta",
  denunciada: "Ya denunciaste esta consulta.",
  marcaDenunciada: "Denunciada",
  verAcuse: "Ver acuse",
  denunciaConsulta: "Consulta que denuncias",
  denunciaTramite: "Trámite",
  denunciaResultado: "Resultado",
  denunciaMotivo: "¿Por qué la denuncias?",
  denunciaMotivoCorto: "Motivo",
  denunciaDescripcion: "Cuéntanos más",
  denunciaDescripcionOtro: "Cuéntanos el motivo",
  denunciaDescripcionCorto: "Lo que nos contaste",
  opcional: "(opcional)",
  denunciaRespuesta: "¿Dónde te respondemos?",
  denunciaRespuestaAyuda: "Solo lo usamos para darte respuesta.",
  correo: "Correo",
  telefono: "Teléfono",
  tuCorreo: "Tu correo",
  tuTelefono: "Tu teléfono (10 dígitos)",
  respuestaCorreo: "Te respondemos por correo",
  respuestaTelefono: "Te respondemos por teléfono",
  denunciaDeclaro: "Lo que digo es cierto.",
  denunciaRevisar: "Revisar denuncia",
  denunciaRevisa: "Revisa tu denuncia",
  corregirDenuncia: "Corregir",
  enviarDenuncia: "Enviar denuncia",
  enviando: "Enviando…",
  denunciaDemoAviso: "Es una demostración: la denuncia no se enviará a ninguna autoridad.",
  denunciaError: "No pudimos enviar tu denuncia. Lo que escribiste sigue aquí.",
  acuseTitulo: "Denuncia registrada",
  /** título del acuse cuando la denuncia es simulada: no afirma que se registró */
  acuseTituloPrueba: "Denuncia de prueba",
  // nombres únicos: "número de referencia" (la consulta), "folio de tu solicitud" (el del trámite) y "folio de tu denuncia" (el del acuse)
  folioDenuncia: "Folio de tu denuncia",
  queLlevar: "El folio de tu solicitud y el número de referencia",
  acuseDemo: "Demostración: esta denuncia no se envió a ninguna autoridad.",
  acuseFolio: "Folio de tu denuncia",
  acuseTurnada: "Se turna a",
  acuseContactoUnidad: "Contacto de la unidad",
  acuseSigue: "Qué sigue",
  acuseSigueCorreo: "La unidad revisa tu denuncia y te responde por correo.",
  acuseSigueTelefono: "La unidad revisa tu denuncia y te llama por teléfono.",
  acusePlazo: "Plazo de respuesta",
  acusePlazoPendiente: "Pendiente de confirmar",
  copiarAcuse: "Copiar acuse",
  guardarAcuse: "Guardar acuse",
  guardado: "Guardado",
  acuseFallo: "No se pudo. Anota el folio de tu denuncia.",
  volverConsultas: "Volver a tus consultas",

  // navegación
  volverInicio: "Volver al inicio",
  cambiarRol: "Cambiar de rol",
} as const;

/** Número de consultas en palabras: "1 consulta", "3 consultas". */
export function cuantas(n: number): string {
  return n === 1 ? "1 consulta" : `${n} consultas`;
}

/** CURP enmascarada para el encabezado: solo `XX` y los dos últimos caracteres. */
export function curpVisible(curp: string): string {
  return maskCurp(curp);
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "27 nov 2026, 10:42", siempre en hora de Querétaro. */
export function fechaLegible(iso: string): string {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const p = (t: string) => partes.find((x) => x.type === t)?.value ?? "";
  return `${Number(p("day"))} ${MESES[Number(p("month")) - 1]} ${p("year")}, ${p("hour")}:${p("minute")}`;
}

/** Partes de la frase de una fila, para poner en negritas las dependencias y el trámite. */
export function frase(c: ConsultaCiudadana): { quien: string; verbo: string; aQuien: string; pregunta: string; tramite: string } {
  return {
    quien: nodeLabel(c.solicitante),
    verbo: c.desenlace === "bloqueada" ? "intentó preguntar a" : "preguntó a",
    aQuien: nodeLabel(c.custodio),
    pregunta: c.pregunta,
    tramite: c.tramite,
  };
}

/** La frase completa en texto plano (lectores de pantalla y pruebas). */
export function fraseTexto(c: ConsultaCiudadana): string {
  const f = frase(c);
  return `${f.quien} ${f.verbo} ${f.aQuien} ${f.pregunta}, para ${f.tramite}.`;
}

/**
 * Desenlace en palabras. La bitácora no guarda el sí o el no (A19), así que nunca se dice cuál fue.
 */
export function desenlaceTexto(c: ConsultaCiudadana): { titulo: string; detalle: string } {
  if (c.desenlace === "bloqueada") return { titulo: "Se bloqueó", detalle: "no tenía permiso. No se entregó nada." };
  const doc = c.custodio === "registro_civil" ? "No envió tu acta." : "No envió ningún documento.";
  return { titulo: "Respondió sí o no", detalle: doc };
}

/** El desenlace en una sola línea: "Se bloqueó: no tenía permiso…" o "Respondió sí o no. No envió…". */
export function desenlaceLinea(c: ConsultaCiudadana): string {
  const d = desenlaceTexto(c);
  return `${d.titulo}${c.desenlace === "bloqueada" ? ":" : "."} ${d.detalle}`;
}

/** Referencia en dos grupos para leerla en voz alta: "4F2A 9C1B". */
export function referenciaLegible(ref: string): string {
  return `${ref.slice(0, 4)} ${ref.slice(4)}`;
}

/** De reciente a antigua. No muta la entrada. */
export function ordenarConsultas(cs: readonly ConsultaCiudadana[]): ConsultaCiudadana[] {
  return [...cs].sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha));
}

/** Normaliza lo que escribe la persona: sin espacios y en mayúsculas. */
export function normalizarCurp(v: string): string {
  return v.replace(/\s+/g, "").toUpperCase();
}

const CURP_RE = /^[A-Z]{4}\d{6}[HM][A-Z]{5}[A-Z0-9]\d$/;
/** Formato de CURP (18 caracteres). Las sintéticas empiezan con `XX` y también lo cumplen. */
export function curpValida(v: string): boolean {
  return CURP_RE.test(normalizarCurp(v));
}
