/**
 * Eventos sintéticos deterministas (misma semilla → mismos eventos) para construir pantallas
 * sin backend. Las secuencias copian lo que emiten de verdad node/app.py y node/client.py,
 * incluidos los controles ISO y el desorden de llegada que se ve en el stream real.
 *
 * Datos solo sintéticos (A.8.33): los eventos no llevan CURP; las CURPs de ejemplo de
 * `MOCK_APPLICANTS` empiezan con "XX" como las de data/seed.py.
 */
import { createEventBuffer, lazyLifecycle, EMPTY_EVENTS, INITIAL_STATUS, type HubStore } from "./events";
import type { HubEvent, VerifyRequest } from "./types";

/** Solicitantes de data/seed.py (DEMO_ACTAS / DEMO_CUENTAS), para formularios de prueba. */
export const MOCK_APPLICANTS = {
  /** 2005-03-12: dentro de 18–29, con cuenta CEA activa en Querétaro */
  elegible: { curp: "XXAA050312HQTXXXA1", cuenta_cea: "100200300" },
  /** 1990-01-01: fuera de rango de edad */
  fueraDeRango: { curp: "XXAB900101MQTXXXA2", cuenta_cea: "100200301" },
  /** no existe en Registro Civil ("no encontrado" contesta false, sin oráculo) */
  inexistente: { curp: "XXAC060606HQTXXXA3", cuenta_cea: "100200999" },
} satisfies Record<string, Pick<VerifyRequest, "curp" | "cuenta_cea">>;

// ---------------------------------------------------------------- PRNG

/** mulberry32: rápido, 32 bits, suficiente para datos de demo. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexId(rng: () => number, len = 32): string {
  let s = "";
  for (let i = 0; i < len; i++) s += Math.floor(rng() * 16).toString(16);
  return s;
}

// ---------------------------------------------------------------- escenarios

export type MockScenario = "permitida" | "fuera_de_rango" | "ataque" | "incidente";

/** Rotación por defecto: verificación permitida (RC + CEA), una fuera de rango, un ataque bloqueado. */
export const DEFAULT_ROTATION: readonly MockScenario[] = ["permitida", "fuera_de_rango", "ataque"];

const PURPOSE = "SEJUVE-JUVENTUDES-2026";

function ev(p: Partial<HubEvent> & Pick<HubEvent, "ts" | "node" | "kind">): HubEvent {
  return { peer: null, purpose_code: null, decision: null, reason: null, tx_id: null, iso: [], ...p };
}

/** Una consulta permitida SEJUVE → custodio (node/client.py + node/app.py, rama allow). */
function allowedQuery(rng: () => number, ts: number, custodian: string): HubEvent[] {
  const tx_id = hexId(rng);
  const out = ev({ ts, node: "sejuve", kind: "query_out", peer: custodian, purpose_code: PURPOSE, tx_id, iso: ["A.5.14"] });
  const qin = ev({ ts, node: custodian, kind: "query_in", peer: "sejuve", purpose_code: PURPOSE, decision: "allow", tx_id, iso: ["A.5.14", "A.5.34", "A.8.15"] });
  const allow = ev({ ts, node: "sejuve", kind: "allow", peer: custodian, purpose_code: PURPOSE, decision: "allow", tx_id, iso: ["A.5.14", "A.8.15", "A.8.24"] });
  // en el stream real el allow del solicitante a veces llega antes que el query_in del custodio
  return rng() < 0.5 ? [out, qin, allow] : [out, allow, qin];
}

/**
 * Eventos de un escenario, en el orden en que llegarían al hub.
 * Nota: "fuera_de_rango" produce los MISMOS tipos de evento que "permitida" (el custodio
 * contesta allow con `result: false`); el evento no trae el resultado. Aquí solo se distingue
 * porque pregunta a un custodio (sin cuenta CEA), como el segundo caso de prueba real.
 */
export function scenarioEvents(kind: MockScenario, rng: () => number, ts: number): HubEvent[] {
  switch (kind) {
    case "permitida":
      return [
        ev({ ts, node: "sejuve", kind: "verify", purpose_code: PURPOSE, iso: ["A.5.15"] }),
        ...allowedQuery(rng, ts, "registro_civil"),
        ...allowedQuery(rng, ts, "cea"),
      ];
    case "fuera_de_rango":
      return [
        ev({ ts, node: "sejuve", kind: "verify", purpose_code: PURPOSE, iso: ["A.5.15"] }),
        ...allowedQuery(rng, ts, "registro_civil"),
      ];
    case "ataque": {
      const tx_id = hexId(rng);
      const denyIso = ["A.5.15", "A.8.15"];
      const alertIso = ["A.5.15", "A.8.16", "A.8.15"];
      // cada deny con código de ALERT_CODES va seguido de su incident de alerta (node/alerts.py)
      const side = (node: string, peer: string) => [
        ev({ ts, node, kind: "deny", peer, purpose_code: PURPOSE, decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id, iso: denyIso }),
        ev({ ts, node, kind: "incident", peer, purpose_code: PURPOSE, decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id, iso: alertIso }),
      ];
      const custodian = side("finanzas", "sejuve");
      const requester = side("sejuve", "finanzas");
      return [
        ev({ ts, node: "sejuve", kind: "attack", peer: "finanzas", reason: "unauthorized_purpose", iso: ["A.5.15"] }),
        ev({ ts, node: "sejuve", kind: "query_out", peer: "finanzas", purpose_code: PURPOSE, tx_id, iso: ["A.5.14"] }),
        ...(rng() < 0.5 ? [...custodian, ...requester] : [...requester, ...custodian]),
      ];
    }
    case "incidente": {
      const custodian = ["registro_civil", "cea", "finanzas"][Math.floor(rng() * 3)];
      return [ev({ ts, node: custodian, kind: "incident", peer: "sejuve", reason: "BAD_SIGNATURE", iso: ["A.5.24", "A.8.15"] })];
    }
  }
}

export interface MockOptions {
  seed?: number;
  /** cuántos escenarios generar */
  count?: number;
  /** ts (segundos) del primer escenario; fijo por defecto para que sea determinista */
  startTs?: number;
  /** segundos entre escenarios */
  gapS?: number;
  rotation?: readonly MockScenario[];
}

/** Lista determinista de eventos. Mismas opciones → misma lista, byte por byte. */
export function generateMockEvents(opts: MockOptions = {}): HubEvent[] {
  const { seed = 2026, count = 6, startTs = 1_795_820_000, gapS = 7, rotation = DEFAULT_ROTATION } = opts;
  const rng = seededRandom(seed);
  const out: HubEvent[] = [];
  for (let i = 0; i < count; i++) out.push(...scenarioEvents(rotation[i % rotation.length], rng, startTs + i * gapS));
  return out;
}

// ---------------------------------------------------------------- almacén de mock

export interface MockHubStoreOptions {
  seed?: number;
  /** escenarios que ya "estaban" en el hub al conectar (como el historial real) */
  initial?: number;
  /** cada cuánto llega un escenario nuevo; 0 = ninguno */
  intervalMs?: number;
  /** separación entre eventos de un mismo escenario */
  stepMs?: number;
  rotation?: readonly MockScenario[];
  maxEvents?: number;
  flushMs?: number;
  stopGraceMs?: number;
  autoStart?: boolean;
  now?: () => number;
}

/**
 * Misma interfaz que `createHubStore`, alimentada por escenarios sintéticos en vez del SSE.
 * Los ts son de reloj real; el contenido (tipos, ids, orden) es determinista con la semilla.
 */
export function createMockHubStore(opts: MockHubStoreOptions = {}): HubStore {
  const { seed = 2026, initial = 3, intervalMs = 4000, stepMs = 180, rotation = DEFAULT_ROTATION, now = Date.now } = opts;
  const buf = createEventBuffer({ maxEvents: opts.maxEvents, flushMs: opts.flushMs });
  const rng = seededRandom(seed);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let interval: ReturnType<typeof setInterval> | null = null;
  let running = false;
  let i = 0;

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };

  function emitNext(spread: boolean) {
    const evs = scenarioEvents(rotation[i++ % rotation.length], rng, Math.floor(now() / 1000));
    evs.forEach((e, k) => {
      const push = () => {
        if (!running) return;
        buf.push(e);
        buf.patchLater({ lastEventAt: now() });
      };
      if (spread && stepMs > 0) later(push, k * stepMs);
      else push();
    });
  }

  function start() {
    if (running) return;
    running = true;
    buf.setStatus({ state: "abierto", failures: 0, openedAt: now(), lastError: null, nextRetryAt: null });
    if (i === 0) for (let k = 0; k < initial; k++) emitNext(false);
    if (intervalMs > 0) interval = setInterval(() => emitNext(true), intervalMs);
  }

  function stop() {
    running = false;
    if (interval !== null) clearInterval(interval);
    interval = null;
    timers.forEach(clearTimeout);
    timers.clear();
    buf.setStatus({ state: "sin_conexion", nextRetryAt: null });
  }

  const life = lazyLifecycle(start, stop, opts.stopGraceMs ?? 1000);
  const autoStart = opts.autoStart ?? true;

  return {
    subscribe(listener) {
      buf.listeners.add(listener);
      if (autoStart) life.acquire();
      return () => {
        buf.listeners.delete(listener);
        if (autoStart) life.release();
      };
    },
    getEvents: buf.getEvents,
    getStatus: buf.getStatus,
    getServerEvents: () => EMPTY_EVENTS,
    getServerStatus: () => INITIAL_STATUS,
    start,
    stop,
    clear: buf.clear,
  };
}
