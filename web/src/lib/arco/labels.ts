/**
 * Textos en español para los códigos que llegan del backend.
 *
 * Cómo se mantiene sincronizado con el backend: `labels.test.ts` lee en cada `npm test`
 * `config/nodes.json`, `config/global_config.yaml` (pólizas firmadas), `common/schemas.py`,
 * `common/jws.py`, `node/*.py` y `registry/*.py`, y falla si aparece un nodo, un purpose_code, un
 * predicado, un `kind`, un código de rechazo o un control ISO emitido que no tenga texto aquí
 * (o si aquí sobra uno que ya no existe).
 * No se importa `config/` en tiempo de ejecución a propósito: está fuera de `web/` y la web
 * estática no debe depender de rutas del repo; el test es la compuerta.
 *
 * Las funciones `*Label` nunca truenan: con un código desconocido devuelven el código tal cual.
 */
import type { CaptchaCodigo } from "./captcha";
import type { ConfigCode, DenyCode, HubEventKind, NodeId, PredicateName } from "./types";

// ---------------------------------------------------------------- nodos (config/nodes.json)

export interface NodeLabel {
  /** como lo nombra BLUEPRINT.md (§3 Topology, §5 pitch) */
  nombre: string;
  /** papel en las pólizas de config/global_config.yaml (Finanzas no tiene póliza: solo recibe el ataque de demo) */
  papel: "solicitante" | "custodio";
}

export const NODE_LABELS: Record<NodeId, NodeLabel> = {
  sejuve: { nombre: "SEJUVE", papel: "solicitante" },
  registro_civil: { nombre: "Registro Civil", papel: "custodio" },
  cea: { nombre: "CEA", papel: "custodio" },
  finanzas: { nombre: "Secretaría de Finanzas", papel: "custodio" },
};

export function nodeLabel(id: string | null | undefined): string {
  if (!id) return "—";
  return (NODE_LABELS as Record<string, NodeLabel>)[id]?.nombre ?? id;
}

// ---------------------------------------------------------------- propósitos (config/global_config.yaml)

/**
 * Las pólizas no traen un nombre legible del propósito; este texto se deriva del código
 * (`SEJUVE-JUVENTUDES-2026`). Cambiarlo si el equipo define el nombre oficial del programa.
 */
export const PURPOSE_LABELS: Record<string, string> = {
  "SEJUVE-JUVENTUDES-2026": "SEJUVE · Juventudes 2026",
};

export function purposeLabel(code: string | null | undefined): string {
  if (!code) return "—";
  return PURPOSE_LABELS[code] ?? code;
}

// ---------------------------------------------------------------- predicados (common/schemas.py · PredicateName)

/** "Verificación de edad" es el texto del ejemplo de BLUEPRINT.md §2.Q7. */
export const PREDICATE_LABELS: Record<PredicateName, string> = {
  edad_en_rango: "Verificación de edad",
  cuenta_activa_en_municipio: "Cuenta de agua activa en el municipio",
  adeudo_refrendo_vehicular: "Adeudo de refrendo vehicular",
};

export function predicateLabel(name: string): string {
  return (PREDICATE_LABELS as Record<string, string>)[name] ?? name;
}

// ---------------------------------------------------------------- kinds (common/schemas.py · HubEvent.kind)

export const KIND_LABELS: Record<HubEventKind, string> = {
  verify: "Verificación solicitada",
  query_out: "Consulta enviada",
  query_in: "Consulta recibida y respondida",
  allow: "Respuesta permitida",
  deny: "Consulta bloqueada",
  incident: "Incidente de seguridad",
  attack: "Intento no autorizado",
};

export function kindLabel(kind: string): string {
  return (KIND_LABELS as Record<string, string>)[kind] ?? kind;
}

// ---------------------------------------------------------------- reasons

/** `node/auth.py` y `node/app.py`: errores de sesión y de permiso por rol. */
export type AuthCode = "LOGIN_FAILED" | "ROLE_FORBIDDEN";
/** `node/app.py`: el custodio contestó algo que no pasa la validación (PR 68). */
export type CustodianCode = "INVALID_RESPONSE";


/**
 * `reason` de los eventos, `code` de los Deny y `detail` de los HTTP ≠ 2xx. Incluye todo
 * `DenyCode` de common/schemas.py, los 4 del CAPTCHA (`node/captcha.py`, issue 91) (FOLIO_MISSING y FOLIO_SUBJECT_MISMATCH todavía no los emite
 * nadie), los códigos del registro firmado (registry/trust.py) y el `reason` del evento `attack`.
 */
export const REASON_LABELS: Record<DenyCode | ConfigCode | AuthCode | CustodianCode | CaptchaCodigo | "unauthorized_purpose", string> = {
  POLICY_NO_PURPOSE: "No hay política para ese propósito",
  PREDICATE_NOT_ALLOWED: "Pregunta no permitida por la política",
  SUBJECT_FIELDS_NOT_ALLOWED: "Se enviaron datos que la política no permite",
  FOLIO_MISSING: "Falta el folio del trámite",
  FOLIO_SUBJECT_MISMATCH: "El folio no corresponde a la persona",
  SUBJECT_COMMIT_MISMATCH: "El compromiso de la persona no coincide",
  RATE_LIMIT: "Demasiadas consultas seguidas",
  REPLAY: "Consulta repetida (reenvío)",
  EXPIRED: "Consulta vencida",
  BAD_CLAIMS: "Consulta mal formada",
  BAD_SIGNATURE: "Firma inválida",
  UNKNOWN_NODE: "Nodo desconocido",
  unauthorized_purpose: "Consulta sin propósito autorizado",
  LOGIN_FAILED: "Usuario, contraseña o código incorrectos",
  ROLE_FORBIDDEN: "Tu rol no permite esta acción",
  INVALID_RESPONSE: "La dependencia dio una respuesta inválida",
  CAPTCHA_REQUIRED: "Falta resolver el CAPTCHA",
  CAPTCHA_INVALID: "La respuesta del CAPTCHA no coincide",
  CAPTCHA_EXPIRED: "El CAPTCHA venció",
  CAPTCHA_USED: "El CAPTCHA ya se usó o no existe",
  CONFIG_BAD_FORMAT: "Registro firmado mal formado",
  CONFIG_BAD_SIGNATURE: "Firma del registro inválida",
  CONFIG_QUORUM: "El registro no tiene las firmas requeridas (2 de 3)",
  CONFIG_NOT_YET_VALID: "El registro todavía no es válido",
  CONFIG_EXPIRED: "Registro firmado vencido",
  CONFIG_ROLLBACK: "Intento de volver a un registro anterior",
  CONFIG_EQUIVOCATION: "Dos registros distintos con la misma versión",
  CONFIG_UNAVAILABLE: "No se pudo obtener el registro",
  CONFIG_NODE_REVOKED: "Nodo dado de baja en el registro",
  CONFIG_UPDATE_REJECTED: "Actualización del registro rechazada",
};

export function reasonLabel(code: string | null | undefined): string {
  if (!code) return "—";
  return (REASON_LABELS as Record<string, string>)[code] ?? code;
}

// ---------------------------------------------------------------- ISO/IEC 27001:2022 (documentation/cumplimiento.md)

/**
 * Solo controles que están en la tabla "Controles del Anexo A" de documentation/cumplimiento.md.
 * Las filas dobles de la tabla (A.5.17 / A.8.5, A.8.20 / A.8.22) llevan el mismo texto en ambos.
 */
export const ISO_LABELS: Record<string, string> = {
  "A.5.3": "Segregación de funciones",
  "A.5.14": "Transferencia de información",
  "A.5.15": "Control de acceso",
  "A.5.17": "Autenticación",
  "A.5.18": "Derechos de acceso",
  "A.5.28": "Recolección de evidencia",
  "A.5.31": "Requisitos legales",
  "A.5.34": "Privacidad y protección de datos personales",
  "A.8.3": "Restricción de acceso a la información",
  "A.8.5": "Autenticación",
  "A.8.11": "Enmascaramiento de datos",
  "A.8.12": "Prevención de fuga de datos",
  "A.8.15": "Registro (bitácora)",
  "A.8.16": "Monitoreo de actividades",
  "A.8.17": "Sincronización de relojes",
  "A.8.20": "Seguridad de redes",
  "A.8.22": "Segregación de redes",
  "A.8.24": "Uso de criptografía",
  "A.8.26": "Requisitos de seguridad de aplicaciones",
  "A.8.28": "Codificación segura",
  "A.8.29": "Pruebas de seguridad",
  "A.8.33": "Información de prueba",
};

/**
 * Controles que `node/app.py` emite y que la tabla de documentation/cumplimiento.md no describe. No se inventa texto:
 * `isoLabel` devuelve el código. Hoy: A.5.24 (en el incidente BAD_SIGNATURE).
 * A.8.16 (alertas de node/alerts.py) sí está en la tabla.
 */
export const ISO_SIN_DESCRIPCION: readonly string[] = ["A.5.24"];

export function isoLabel(code: string): string {
  return ISO_LABELS[code] ?? code;
}

export function hasIsoLabel(code: string): boolean {
  return code in ISO_LABELS;
}
