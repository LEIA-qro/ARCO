"use client";
/**
 * Acciones del panel. En hub: la API real (`@/lib/arco/client`). En mock: una simulación que
 * contesta lo mismo que `node/app.py` y empuja al almacén los eventos que emitiría el backend,
 * en el orden y con los controles ISO reales (copiados de mock.ts / node/client.py).
 */
import { ArcoApiError, demoUnauthorized, isArcoApiError, verify } from "@/lib/arco/client";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { ALERT_CODES, type CustodianResult, type DenyCode, type HubEvent, type NodeId, type VerifyRequest } from "@/lib/arco/types";
import { getPanelState, setPanelState } from "./panel-state";
import { getPanelStore } from "./source";
import { shortHex } from "./sha256";

export const PURPOSE = "SEJUVE-JUVENTUDES-2026";
export type CustodianId = "registro_civil" | "cea";
export const CUSTODIANS: CustodianId[] = ["registro_civil", "cea"];

/** Desenlace por custodio, ya traducido a lo que la operadora necesita. */
export type CustodianOutcome =
  | {
      status: "allow";
      value: boolean;
      key: string;
      tx_id: string;
      /** JWS compacto del custodio: el comprobante es esto, no un texto armado en el navegador. */
      assertion: string;
      /** ms epoch = `iat` firmado por el custodio (UNS-02, #113). Nunca el reloj del navegador. */
      signedAt: number;
      /** ms epoch = `exp` firmado. Opcional solo para los guiones del pitch, que no traen aserción. */
      expiresAt?: number;
      /** true en el modo simulación: la aserción es de relleno y nadie la verificó. */
      simulated?: boolean;
    }
  | { status: "deny"; code: string; tx_id: string }
  | { status: "skipped" }
  | { status: "unavailable" };

export type VerifyFailure =
  | { kind: "limite"; retryAfterS: number }
  | { kind: "vencida"; code: string }
  | { kind: "sin_conexion" }
  | { kind: "forma"; fields: string[] }
  | { kind: "politica_local"; code: string }
  | { kind: "error"; message: string };

export class VerifyFailed extends Error {
  constructor(readonly failure: VerifyFailure) {
    super(failure.kind);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const nowS = () => Math.floor(Date.now() / 1000);
function hex32(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
function ev(p: Partial<HubEvent> & Pick<HubEvent, "node" | "kind">): HubEvent {
  return { ts: nowS(), peer: null, purpose_code: PURPOSE, decision: null, reason: null, tx_id: null, iso: [], ...p };
}

// ---------------------------------------------------------------- mock: qué contesta cada custodio

/** Actas que existen en el Registro Civil sintético (data/seed.py). Todo lo demás es "no encontrado". */
const ACTAS = new Set([MOCK_APPLICANTS.elegible.curp, MOCK_APPLICANTS.fueraDeRango.curp]);
const CUENTAS_ACTIVAS = new Set([MOCK_APPLICANTS.elegible.cuenta_cea, MOCK_APPLICANTS.fueraDeRango.cuenta_cea]);

function edadEnRango(curp: string): boolean {
  if (!ACTAS.has(curp)) return false; // no encontrado → mismo false (sin oráculo, C29)
  const yy = Number(curp.slice(4, 6));
  const year = yy > 30 ? 1900 + yy : 2000 + yy;
  const age = new Date().getFullYear() - year;
  return age >= 18 && age <= 29;
}

const folios = new Map<string, string>();

function allowEvents(c: string, tx_id: string): HubEvent[] {
  return [
    ev({ node: "sejuve", kind: "query_out", peer: c, tx_id, iso: ["A.5.14"] }),
    ev({ node: c, kind: "query_in", peer: "sejuve", decision: "allow", tx_id, iso: ["A.5.14", "A.5.34", "A.8.15"] }),
    ev({ node: "sejuve", kind: "allow", peer: c, decision: "allow", tx_id, iso: ["A.5.14", "A.8.15", "A.8.24"] }),
  ];
}

function denyEvents(c: string, tx_id: string, code: string): HubEvent[] {
  const alert = (ALERT_CODES as readonly string[]).includes(code);
  const side = (node: string, peer: string) => [
    ev({ node, kind: "deny", peer, decision: "deny", reason: code, tx_id, iso: ["A.5.15", "A.8.15"] }),
    ...(alert ? [ev({ node, kind: "incident", peer, decision: "deny", reason: code, tx_id, iso: ["A.5.15", "A.8.16", "A.8.15"] })] : []),
  ];
  return [ev({ node: "sejuve", kind: "query_out", peer: c, tx_id, iso: ["A.5.14"] }), ...side(c, "sejuve"), ...side("sejuve", c)];
}

function localDenyEvents(code: "RATE_LIMIT" | "POLICY_NO_PURPOSE"): HubEvent[] {
  const tx_id = hex32();
  return [
    ev({ node: "sejuve", kind: "deny", decision: "deny", reason: code, tx_id, iso: ["A.5.15", "A.8.15"] }),
    ev({ node: "sejuve", kind: "incident", decision: "deny", reason: code, tx_id, iso: ["A.5.15", "A.8.16", "A.8.15"] }),
  ];
}

/** Simulación: la aserción imita la forma del JWS (firma de relleno) y los tiempos que pondría el custodio. */
const MOCK_TTL_S = 600; // node/client.py exige 0 < exp - iat <= 600

function assertionFor(c: string, tx_id: string, key: string, value: boolean, iat: number): string {
  const payload = btoa(JSON.stringify({ iss: c, in_reply_to: tx_id, result: { [key]: value }, iat, exp: iat + MOCK_TTL_S })).replace(/=+$/, "");
  return `eyJhbGciOiJFZERTQSJ9.${payload}.${shortHex(tx_id + c, 43)}`;
}

async function mockOne(c: CustodianId, req: VerifyRequest): Promise<CustodianOutcome> {
  const store = getPanelStore();
  const { mock } = getPanelState();
  const tx_id = hex32();
  if (c === "cea" && !req.cuenta_cea) return { status: "skipped" };
  if (mock.offline.includes(c)) {
    await store.inject([ev({ node: "sejuve", kind: "query_out", peer: c, tx_id, iso: ["A.5.14"] })]);
    await sleep(5000); // el nodo deja de esperar a los 5 s
    return { status: "unavailable" };
  }
  const prev = req.folio ? folios.get(req.folio) : undefined;
  if (c === "registro_civil" && prev && prev !== req.curp) {
    await store.inject(denyEvents(c, tx_id, "FOLIO_SUBJECT_MISMATCH"), 240);
    return { status: "deny", code: "FOLIO_SUBJECT_MISMATCH", tx_id };
  }
  if (mock.policyDeny.includes(c)) {
    await store.inject(denyEvents(c, tx_id, "POLICY_NO_PURPOSE"), 240);
    return { status: "deny", code: "POLICY_NO_PURPOSE", tx_id };
  }
  await store.inject(allowEvents(c, tx_id), 260);
  const key = c === "registro_civil" ? "edad_en_rango_18_29" : "cuenta_activa_en_municipio";
  const value = c === "registro_civil" ? edadEnRango(req.curp) : CUENTAS_ACTIVAS.has(req.cuenta_cea ?? "");
  const iat = nowS();
  return { status: "allow", key, value, tx_id, assertion: assertionFor(c, tx_id, key, value, iat), signedAt: iat * 1000, expiresAt: (iat + MOCK_TTL_S) * 1000, simulated: true };
}

/** Ya pasó la espera del límite: se libera y, en la simulación, la cuota de la hora vuelve a 0. */
export function liberarLimiteVencido() {
  const { limitUntil } = getPanelState();
  if (limitUntil === null || limitUntil > Date.now()) return;
  setPanelState(getPanelStore().source === "mock" ? { limitUntil: null, quotaUsed: 0 } : { limitUntil: null });
}

async function mockVerify(req: VerifyRequest, onPartial: (c: CustodianId, o: CustodianOutcome) => void, cuota: boolean) {
  liberarLimiteVencido();
  const s = getPanelState();
  const store = getPanelStore();
  await sleep(180);
  if (s.mock.nodeDown) throw new VerifyFailed({ kind: "sin_conexion" });
  if (s.mock.configExpired) throw new VerifyFailed({ kind: "vencida", code: "CONFIG_EXPIRED" });
  if (cuota && s.quotaUsed >= s.quotaLimit) {
    await store.inject(localDenyEvents("RATE_LIMIT"), 120);
    setPanelState({ limitUntil: Date.now() + 12 * 60_000 });
    throw new VerifyFailed({ kind: "limite", retryAfterS: 12 * 60 });
  }
  if (cuota) setPanelState((x) => ({ quotaUsed: x.quotaUsed + 1 }));
  await store.inject([ev({ node: "sejuve", kind: "verify", iso: ["A.5.15"] })]);
  await Promise.all(
    CUSTODIANS.map(async (c, k) => {
      await sleep(k * 160);
      onPartial(c, await mockOne(c, req));
    }),
  );
  if (req.folio && !folios.has(req.folio)) folios.set(req.folio, req.curp);
}

// ---------------------------------------------------------------- hub real

/** Exportada para las pruebas. */
export function fromResult(r: CustodianResult | undefined): CustodianOutcome {
  if (!r) return { status: "skipped" };
  if (r.status === "skipped") return { status: "skipped" };
  if (r.status === "deny") return { status: "deny", code: r.code, tx_id: r.tx_id };
  if (r.status === "unavailable") return { status: "unavailable" }; // ese custodio no contestó; los demás sí
  const [key, value] = Object.entries(r.result)[0] ?? ["", false];
  // iat/exp vienen de la aserción que el nodo de SEJUVE ya verificó (node/client.py, rama allow)
  return { status: "allow", key, value: Boolean(value), tx_id: r.tx_id, assertion: r.assertion, signedAt: r.iat * 1000, expiresAt: r.exp * 1000 };
}

function toFailure(e: unknown): VerifyFailure {
  if (!isArcoApiError(e)) return { kind: "error", message: String(e) };
  if (e.kind === "red") return { kind: "sin_conexion" };
  if (e.kind === "http") {
    if (e.status === 429 || e.code === "RATE_LIMIT") return { kind: "limite", retryAfterS: e.retryAfterS ?? 60 * 60 };
    if (e.status === 503 && e.code?.startsWith("CONFIG_")) return { kind: "vencida", code: e.code };
    if (e.status === 422) return { kind: "forma", fields: e.issues.map((i) => String(i.loc[i.loc.length - 1])) };
    if (e.status === 403 && e.code) return { kind: "politica_local", code: e.code };
  }
  return { kind: "error", message: e.message };
}

async function hubVerify(req: VerifyRequest, onPartial: (c: CustodianId, o: CustodianOutcome) => void, cuota: boolean) {
  try {
    const r = await verify(req);
    if (cuota) setPanelState((x) => ({ quotaUsed: x.quotaUsed + 1 }));
    for (const c of CUSTODIANS) onPartial(c, fromResult(r.results[c as NodeId]));
  } catch (e) {
    const f = toFailure(e);
    // un 500 o un corte del proxy: hoy el nodo no distingue qué custodio falló (DISENO §1.6)
    if (f.kind === "error" || (isArcoApiError(e) && e.kind === "timeout")) {
      for (const c of CUSTODIANS) onPartial(c, { status: "unavailable" });
      return;
    }
    if (f.kind === "limite") setPanelState({ limitUntil: Date.now() + f.retryAfterS * 1000 });
    throw new VerifyFailed(f);
  }
}

/**
 * `cuota: false` (el Escenario): no cuenta en la cuota de la operadora ni la frena su límite. Con el
 * hub el nodo de SEJUVE lleva su propia cuenta; esa no se puede saltar desde aquí.
 */
export function verifyApplicant(req: VerifyRequest, onPartial: (c: CustodianId, o: CustodianOutcome) => void, { cuota = true }: { cuota?: boolean } = {}): Promise<void> {
  return getPanelStore().source === "hub" ? hubVerify(req, onPartial, cuota) : mockVerify(req, onPartial, cuota);
}

/** Escena 2: el "cliente alterado" pregunta a Finanzas el adeudo de refrendo vehicular. */
export async function unauthorizedPredial(req: VerifyRequest): Promise<{ code: DenyCode | string; tx_id: string }> {
  const store = getPanelStore();
  if (store.source === "hub") {
    try {
      const r = await demoUnauthorized(req);
      return r.status === "deny" ? { code: r.code, tx_id: r.tx_id } : { code: "ALLOW", tx_id: r.tx_id };
    } catch (e) {
      throw new VerifyFailed(toFailure(e));
    }
  }
  // sale del nodo de SEJUVE: si no hay conexión, ni siquiera llega a Finanzas (como mockVerify)
  await sleep(180);
  if (getPanelState().mock.nodeDown) throw new VerifyFailed({ kind: "sin_conexion" });
  const tx_id = hex32();
  await store.inject([ev({ node: "sejuve", kind: "attack", peer: "finanzas", purpose_code: null, reason: "unauthorized_purpose", iso: ["A.5.15"] })], 0);
  await store.inject(denyEvents("finanzas", tx_id, "POLICY_NO_PURPOSE"), 260);
  return { code: "POLICY_NO_PURPOSE", tx_id };
}

export { ArcoApiError };

export { maskCurp } from "./curp";
