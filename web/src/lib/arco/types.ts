/**
 * Contratos que cruzan del backend (Python/FastAPI) a la web.
 *
 * Copia fiel de `common/schemas.py` y de lo que devuelven de verdad `node/app.py`,
 * `node/client.py`, `node/alerts.py`, `registry/trust.py` y `common/audit.py`.
 * Si cambia uno de esos archivos, cambia este.
 * Los tests de `labels.test.ts` leen `common/schemas.py` y fallan si las listas cerradas
 * (NodeId, DenyCode, HubEventKind, PredicateName) se desincronizan.
 */

// ---------------------------------------------------------------- patrones

/** `common/schemas.py` · CURP_RE */
export const CURP_RE = /^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$/;
/** `common/schemas.py` · CUENTA_CEA_RE */
export const CUENTA_CEA_RE = /^\d{6,12}$/;
/** `common/schemas.py` · FOLIO_RE (sufijo aleatorio, nunca secuencial: C29) */
export const FOLIO_RE = /^[A-Z]{3}-\d{4}-[0-9a-f]{12}$/;
/** `common/schemas.py` · ID_RE (también es la forma de `tx_id`, que sale de `new_id()`) */
export const ID_RE = /^[0-9a-f]{32}$/;

// ---------------------------------------------------------------- listas cerradas

/** `common/schemas.py` · NodeId */
export const NODE_IDS = ["sejuve", "registro_civil", "cea", "finanzas"] as const;
export type NodeId = (typeof NODE_IDS)[number];

/** `common/schemas.py` · PredicateName */
export const PREDICATE_NAMES = ["edad_en_rango", "cuenta_activa_en_municipio", "adeudo_refrendo_vehicular"] as const;
export type PredicateName = (typeof PREDICATE_NAMES)[number];

/** `common/schemas.py` · DenyCode: lo que un custodio puede contestar en un `Deny`. */
export const DENY_CODES = [
  "POLICY_NO_PURPOSE",
  "PREDICATE_NOT_ALLOWED",
  "SUBJECT_FIELDS_NOT_ALLOWED",
  "FOLIO_MISSING",
  "FOLIO_SUBJECT_MISMATCH",
  "SUBJECT_COMMIT_MISMATCH",
  "RATE_LIMIT",
  "REPLAY",
  "EXPIRED",
  "BAD_CLAIMS",
  "BAD_SIGNATURE",
  "UNKNOWN_NODE",
] as const;
export type DenyCode = (typeof DENY_CODES)[number];

/**
 * Códigos de `registry/trust.py` · ConfigError y de `node/app.py` (registro firmado 2-de-3, C12).
 * Llegan como `reason` de un `incident` con `peer: "registry"`, o como `detail` de un HTTP 503.
 */
export const CONFIG_CODES = [
  "CONFIG_BAD_FORMAT",
  "CONFIG_BAD_SIGNATURE",
  "CONFIG_QUORUM",
  "CONFIG_NOT_YET_VALID",
  "CONFIG_EXPIRED",
  "CONFIG_ROLLBACK",
  "CONFIG_EQUIVOCATION",
  "CONFIG_UNAVAILABLE",
  "CONFIG_NODE_REVOKED",
  "CONFIG_UPDATE_REJECTED",
] as const;
export type ConfigCode = (typeof CONFIG_CODES)[number];

/** `node/alerts.py` · ALERT_CODES: un deny con uno de estos códigos emite además un `incident` de alerta. */
export const ALERT_CODES = ["RATE_LIMIT", "POLICY_NO_PURPOSE", "FOLIO_SUBJECT_MISMATCH"] as const satisfies readonly DenyCode[];

/** `common/schemas.py` · HubEvent.kind */
export const HUB_EVENT_KINDS = ["query_out", "query_in", "allow", "deny", "incident", "attack", "verify"] as const;
export type HubEventKind = (typeof HUB_EVENT_KINDS)[number];

// ---------------------------------------------------------------- SSE del hub

/**
 * `common/schemas.py` · class HubEvent. Llega por `GET /events` (hub/app.py) como
 * `data: <json>` sin `id:` ni `event:`. Siempre trae todas las llaves (model_dump),
 * con `null` donde Python tiene `None`.
 *
 * `ts` es en SEGUNDOS (common/util.py · now()), no milisegundos.
 * `node` y `peer` son `str` en el esquema, no NodeId: el hub no los valida. `peer` puede ser
 * `"registry"` (incidentes del registro firmado) o null (deny local de SEJUVE).
 * `reason` es libre: DenyCode en `deny`; DenyCode o ConfigCode en `incident`;
 * `"unauthorized_purpose"` en `attack`.
 *
 * Formas que emite el backend hoy:
 * - `incident` con `decision: "deny"` y `tx_id`: alerta determinista (node/alerts.py) que
 *   acompaña a un `deny` con código de ALERT_CODES. Es la misma transacción, no otra.
 * - `incident` sin `tx_id`: incidente de seguridad (BAD_SIGNATURE, UNKNOWN_NODE, CONFIG_*).
 * - `deny` sin `peer`: rechazo local en SEJUVE antes de preguntar a nadie (RATE_LIMIT,
 *   POLICY_NO_PURPOSE), con un `tx_id` propio.
 */
export interface HubEvent {
  ts: number;
  node: string;
  kind: HubEventKind;
  peer: string | null;
  purpose_code: string | null;
  decision: "allow" | "deny" | null;
  reason: string | null;
  tx_id: string | null;
  iso: string[];
}

// ---------------------------------------------------------------- API del oficial

/**
 * `common/schemas.py` · class VerifyRequest. Cuerpo de `/api/verify` y de
 * `/api/demo/unauthorized`. El modelo es `extra="forbid"`: una llave de más da 422.
 */
export interface VerifyRequest {
  folio: string;
  /** default en Python: "SEJUVE-JUVENTUDES-2026" */
  purpose_code?: string;
  curp: string;
  cuenta_cea?: string | null;
  /**
   * Lo acepta el modelo (default "sejuve:op:demo", máx. 64) pero node/app.py lo IGNORA y usa
   * `"<nodo>:op:demo"` del lado del servidor, para que nadie esquive el límite por funcionario.
   */
  officer_ref?: string;
}

/** `node/client.py` · query_custodian(), rama allow. */
export interface CustodianAllow {
  status: "allow";
  /** Llave = `predicates.result_key()`: p. ej. `edad_en_rango_18_29`, `cuenta_activa_en_municipio`. */
  result: Record<string, boolean>;
  tx_id: string;
  /** JWS compacto (EdDSA) del custodio, ya verificado por el nodo de SEJUVE con la llave del registro. */
  assertion: string;
  /** Claims de esa aserción: emisor y segundos epoch de firma y vencimiento (UNS-02, #113). */
  iss: NodeId;
  iat: number;
  exp: number;
  // Sin `subject_salt`: se queda en expedientes.db (#15, D6 de archivo:doc/qa/politica-legal-seudonimos.md).
}

/** `node/client.py` · query_custodian(), rama deny (la respuesta HTTP es 200). */
export interface CustodianDeny {
  status: "deny";
  code: DenyCode;
  tx_id: string;
}

/** `node/app.py` · verify_applicant(): la póliza pide un campo que no vino (p. ej. sin cuenta CEA). */
export interface CustodianSkipped {
  status: "skipped";
  reason: "missing input";
}

/** `node/client.py` · query_custodian(): el custodio no contestó (caído, 5 s sin respuesta o error HTTP). Las demás respuestas sí llegan. */
export interface CustodianUnavailable {
  status: "unavailable";
  reason: "CUSTODIAN_UNAVAILABLE" | "CUSTODIAN_ERROR";
  tx_id: string;
}

export type CustodianResult = CustodianAllow | CustodianDeny | CustodianSkipped | CustodianUnavailable;

/** `node/app.py` · verify_applicant(). Una llave por custodio con póliza para ese propósito. */
export interface VerifyResponse {
  folio: string;
  results: Partial<Record<NodeId, CustodianResult>>;
}

/** `node/app.py` · demo_unauthorized(): lo que devuelve query_custodian() contra Finanzas. En la práctica, deny. */
export type DemoUnauthorizedResponse = CustodianAllow | CustodianDeny;

// ---------------------------------------------------------------- rechazos HTTP

/**
 * Una entrada de `detail` en el 422. Desde el PR 64 el nodo quita `input` y `ctx`
 * (repetían el valor rechazado: una contraseña, un TOTP o una CURP): solo llegan estas tres llaves.
 */
export interface ValidationIssue {
  type: string;
  loc: (string | number)[];
  msg: string;
}

/**
 * Cuerpo de un HTTP ≠ 2xx que sí es JSON (`{"detail": ...}` de FastAPI).
 * - 403 `{"detail":"POLICY_NO_PURPOSE"}`: `node/app.py` · local_denial(), propósito sin póliza.
 * - 429 `{"detail":"RATE_LIMIT"}`: límite por funcionario (node/ratelimit.py).
 * - 503 `{"detail":"CONFIG_..."}`: registro firmado vencido/inválido, o refresh rechazado.
 * - 422 `{"detail":[ValidationIssue...]}`: VerifyRequest inválido.
 * - 404 `{"detail":"Not Found"}`: ruta inexistente.
 * Un 500 del nodo o del proxy del hub es texto plano ("Internal Server Error"), no llega aquí.
 * El nodo manda además `X-ARCO-Tx-Id` (y `Retry-After` en el 429), pero el proxy del hub
 * (`hub/app.py` · officer_proxy) hoy NO reenvía cabeceras: por el hub no llegan.
 */
export type HttpRejectionBody =
  | { detail: string }
  | { detail: ValidationIssue[] };

// ---------------------------------------------------------------- bitácora

/**
 * Campos que `common/audit.py` · AuditLog.append()/entries() pone en TODA entrada.
 * `/api/audit` solo existe en la API local de cada nodo; por el hub (`/api/officer/audit`)
 * solo se llega a la de SEJUVE.
 */
interface AuditBase {
  ts: number;
  node: string;
  seq: number;
  /** hash de la entrada anterior; la primera usa 64 ceros (GENESIS) */
  prev: string;
  hash: string;
}

/** Campos de la petición que arma el solicitante (`node/client.py` · `base`). */
interface AuditRequesterFields {
  tx_id: string;
  peer: string;
  purpose_code: string;
  policy_id: string;
  officer_ref: string;
  subject_pseudonym: string;
  predicates: PredicateName[];
  req_hash: string;
}

/** `node/client.py`: el solicitante manda la consulta. */
export interface AuditRequesterSent extends AuditBase, AuditRequesterFields {
  direction: "out";
  decision: "sent";
}

/** `node/client.py`: el solicitante recibe un allow. */
export interface AuditRequesterAllow extends AuditBase, AuditRequesterFields {
  direction: "in";
  decision: "allow";
  assertion_hash: string;
}

/** `node/client.py`: el solicitante recibe un deny. */
export interface AuditRequesterDeny extends AuditBase, AuditRequesterFields {
  direction: "in";
  decision: "deny";
  reason: DenyCode;
  /** el código está en ALERT_CODES */
  alert: boolean;
}

/** `node/app.py` · local_denial(): SEJUVE rechaza antes de preguntar (límite o propósito sin póliza). */
export interface AuditLocalDeny extends AuditBase {
  tx_id: string;
  direction: "local";
  scope: "local";
  officer_ref: string;
  /** null si el propósito pedido no existe en el registro (no se registra texto arbitrario) */
  purpose_code: string | null;
  decision: "deny";
  reason: "RATE_LIMIT" | "POLICY_NO_PURPOSE";
  alert: boolean;
}

/** `node/app.py` · `log` del custodio: los valores salen de los claims sin validar, por eso nullable. */
interface AuditCustodianFields {
  tx_id: string;
  peer: string;
  req_hash: string;
  purpose_code: string | null;
  policy_id: string | null;
  officer_ref: string | null;
}

/** `node/app.py` · deny() del custodio. */
export interface AuditCustodianDeny extends AuditBase, AuditCustodianFields {
  direction: "in";
  decision: "deny";
  reason: DenyCode;
  alert: boolean;
}

/** `node/app.py`: el custodio contesta allow. */
export interface AuditCustodianAllow extends AuditBase, AuditCustodianFields {
  direction: "in";
  decision: "allow";
  subject_pseudonym: string;
  predicates: PredicateName[];
  assertion_hash: string;
}

/** `node/app.py` · incident(): firma inválida o nodo desconocido en el puerto peer. No hay tx_id. */
export interface AuditIncident extends AuditBase {
  direction: "in";
  decision: "incident";
  reason: "BAD_SIGNATURE" | "UNKNOWN_NODE";
  /** el `from` del sobre, o el `iss` que no coincidió */
  peer: string;
  req_hash: string;
}

/** `node/app.py` · refresh_registry() y el middleware: problema con el registro firmado. */
export interface AuditRegistryIncident extends AuditBase {
  direction: "in";
  decision: "incident";
  reason: ConfigCode;
  peer: "registry";
}

/**
 * `GET /api/audit` → `list[dict]` (`node/app.py` · audit_entries). No hay discriminante
 * propio de "lado": el solicitante y el custodio comparten `direction: "in"`. Distíngase con
 * `"subject_pseudonym" in e` o comparando `e.node` con quien inició. La columna `sig` de la
 * tabla no se devuelve.
 */
export type AuditEntry =
  | AuditRequesterSent
  | AuditRequesterAllow
  | AuditRequesterDeny
  | AuditLocalDeny
  | AuditCustodianDeny
  | AuditCustodianAllow
  | AuditIncident
  | AuditRegistryIncident;
