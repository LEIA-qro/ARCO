/**
 * Almacén de eventos en vivo del hub (`GET /events`, `hub/app.py`).
 *
 * Lo que hace el hub y que este módulo compensa:
 * - Cada conexión nueva recibe primero TODO el historial (`deque(maxlen=500)`) y después lo
 *   nuevo. Al reconectar llegan otra vez eventos que ya tenemos.
 * - Los eventos no traen `id:` (no hay Last-Event-ID) ni un identificador propio, y `ts` es
 *   en segundos: dos eventos legítimos pueden ser idénticos (p. ej. dos `verify` en el mismo
 *   segundo). Por eso la de-duplicación cuenta repeticiones (multiconjunto), no solo llaves.
 * - Manda `: ping` cada 15 s.
 * - Pide `Authorization: Bearer …` de una sesión de SEJUVE con rol que ve la red (issue #97,
 *   ARCO-LIVE-01): sin sesión responde 401, con rol fuera de la matriz 403. EventSource no puede
 *   mandar ese header, así que el stream se lee con fetch + ReadableStream (`fetchEventSource`).
 *   El token nunca va en la URL. Cuando la sesión vence o se cierra, el hub manda
 *   `event: session_end` y corta.
 *
 * La API (`subscribe` / `getEvents` / `getStatus`) es la que pide `useSyncExternalStore`:
 * las instantáneas son inmutables y solo cambian de identidad cuando cambia algo.
 */
import { currentAuth, type AuthHooks } from "./client";
import { HUB_EVENT_KINDS, type HubEvent } from "./types";

export const EVENTS_URL = "/events";
/** `hub/app.py` · `_history = deque(maxlen=500)` */
export const HUB_HISTORY_SIZE = 500;

// ---------------------------------------------------------------- estado

export type HubConnectionState = "conectando" | "abierto" | "reconectando" | "sin_conexion";

export interface HubStatus {
  state: HubConnectionState;
  /** fallos seguidos desde la última conexión abierta */
  failures: number;
  /** ms epoch de la última vez que abrió el stream */
  openedAt: number | null;
  /** ms epoch del último evento nuevo (no cuenta los repetidos del historial) */
  lastEventAt: number | null;
  /** ms epoch del próximo intento, si hay uno programado */
  nextRetryAt: number | null;
  /** último problema: error de conexión o mensaje que no se pudo leer */
  lastError: string | null;
  /** eventos descartados por llegar repetidos (historial reenviado) */
  duplicates: number;
}

export interface HubStore {
  subscribe(listener: () => void): () => void;
  getEvents(): readonly HubEvent[];
  getStatus(): HubStatus;
  getServerEvents(): readonly HubEvent[];
  getServerStatus(): HubStatus;
  start(): void;
  stop(): void;
  /** vacía la lista local. No toca el hub, y lo ya visto no vuelve al reconectar. */
  clear(): void;
}

export const EMPTY_EVENTS: readonly HubEvent[] = Object.freeze([]);
export const INITIAL_STATUS: HubStatus = Object.freeze({
  state: "conectando",
  failures: 0,
  openedAt: null,
  lastEventAt: null,
  nextRetryAt: null,
  lastError: null,
  duplicates: 0,
});

// ---------------------------------------------------------------- de-duplicación

/** Llave canónica: todos los campos, en orden fijo. Dos eventos con la misma llave son indistinguibles. */
export function eventKey(e: HubEvent): string {
  return JSON.stringify([e.ts, e.node, e.kind, e.peer, e.purpose_code, e.decision, e.reason, e.tx_id, e.iso]);
}

/**
 * Descarta el historial que el hub reenvía al reconectar sin perder eventos idénticos
 * legítimos. Regla: dentro de una conexión, la n-ésima aparición de una llave es nueva solo si
 * ya habíamos aceptado menos de n. Como el hub reenvía su historial completo y en orden, las
 * apariciones repetidas cuadran exactamente con las que ya teníamos.
 *
 * La memoria está acotada por `window` (≥ HUB_HISTORY_SIZE): una llave que salió de la ventana
 * también salió del historial del hub, así que ya no puede volver repetida.
 */
export class ReplayDeduper {
  private readonly window: number;
  private readonly order: string[] = [];
  private head = 0;
  private readonly accepted = new Map<string, number>();
  private seenThisConnection = new Map<string, number>();

  constructor(window: number = HUB_HISTORY_SIZE) {
    this.window = Math.max(window, HUB_HISTORY_SIZE);
  }

  /** Llamar al abrir cada conexión (antes del primer mensaje). */
  beginConnection(): void {
    this.seenThisConnection = new Map();
  }

  /** true = evento nuevo; false = repetido del historial. */
  accept(e: HubEvent): boolean {
    const key = eventKey(e);
    const n = (this.seenThisConnection.get(key) ?? 0) + 1;
    this.seenThisConnection.set(key, n);
    const have = this.accepted.get(key) ?? 0;
    if (n <= have) return false;
    this.accepted.set(key, have + 1);
    this.order.push(key);
    if (this.order.length - this.head > this.window) this.evictOldest();
    return true;
  }

  private evictOldest(): void {
    const old = this.order[this.head++];
    const c = (this.accepted.get(old) ?? 1) - 1;
    if (c <= 0) this.accepted.delete(old);
    else this.accepted.set(old, c);
    if (this.head > 4096) {
      this.order.splice(0, this.head);
      this.head = 0;
    }
  }

  reset(): void {
    this.order.length = 0;
    this.head = 0;
    this.accepted.clear();
    this.seenThisConnection = new Map();
  }
}

// ---------------------------------------------------------------- parseo

const KINDS = new Set<string>(HUB_EVENT_KINDS);
const strOrNull = (v: unknown) => v === null || typeof v === "string";

/** Valida la forma mínima de un HubEvent que llega como texto. null = no es un evento válido. */
export function parseHubEvent(data: string): HubEvent | null {
  let v: unknown;
  try {
    v = JSON.parse(data);
  } catch {
    return null;
  }
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  if (typeof o.ts !== "number" || typeof o.node !== "string" || typeof o.kind !== "string" || !KINDS.has(o.kind)) return null;
  if (!Array.isArray(o.iso) || !o.iso.every((x) => typeof x === "string")) return null;
  if (![o.peer, o.purpose_code, o.reason, o.tx_id].every(strOrNull)) return null;
  if (!(o.decision === null || o.decision === "allow" || o.decision === "deny" || o.decision === undefined)) return null;
  return {
    ts: o.ts,
    node: o.node,
    kind: o.kind as HubEvent["kind"],
    peer: (o.peer as string | null | undefined) ?? null,
    purpose_code: (o.purpose_code as string | null | undefined) ?? null,
    decision: (o.decision as HubEvent["decision"] | undefined) ?? null,
    reason: (o.reason as string | null | undefined) ?? null,
    tx_id: (o.tx_id as string | null | undefined) ?? null,
    iso: o.iso as string[],
  };
}

// ---------------------------------------------------------------- base común (SSE y mock)

export interface EventBufferOptions {
  /** tope de eventos en memoria; se tiran los más viejos (default 1000) */
  maxEvents?: number;
  /** agrupa notificaciones: un render por cuadro aunque lleguen 500 eventos del historial */
  flushMs?: number;
}

/**
 * Lista acotada + notificación agrupada. La usan el almacén SSE y el de mock para tener la
 * misma semántica de instantáneas.
 */
export function createEventBuffer(opts: EventBufferOptions = {}) {
  const maxEvents = Math.max(1, opts.maxEvents ?? 1000);
  const flushMs = opts.flushMs ?? 16;
  const listeners = new Set<() => void>();
  let events: readonly HubEvent[] = EMPTY_EVENTS;
  let status: HubStatus = INITIAL_STATUS;
  let pending: HubEvent[] = [];
  let pendingPatch: Partial<HubStatus> | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const notify = () => listeners.forEach((l) => l());

  function applyPatch(patch: Partial<HubStatus>): boolean {
    const next = { ...status, ...patch };
    if ((Object.keys(next) as (keyof HubStatus)[]).every((k) => next[k] === status[k])) return false;
    status = Object.freeze(next);
    return true;
  }

  function schedule() {
    if (flushMs <= 0) flush();
    else if (timer === null) timer = setTimeout(flush, flushMs);
  }

  function flush() {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    let changed = false;
    if (pending.length > 0) {
      const merged = events.concat(pending);
      pending = [];
      events = Object.freeze(merged.length > maxEvents ? merged.slice(merged.length - maxEvents) : merged);
      changed = true;
    }
    if (pendingPatch) {
      changed = applyPatch(pendingPatch) || changed;
      pendingPatch = null;
    }
    if (changed) notify();
  }

  return {
    maxEvents,
    listeners,
    /** evento nuevo; se publica en el siguiente flush */
    push(e: HubEvent) {
      pending.push(e);
      schedule();
    },
    /** cambio de estado de alta frecuencia (contadores): se publica junto con los eventos */
    patchLater(patch: Partial<HubStatus>) {
      pendingPatch = { ...pendingPatch, ...patch };
      schedule();
    },
    flush,
    /** cambio de estado de conexión: se publica ya (lleva consigo lo pendiente) */
    setStatus(patch: Partial<HubStatus>) {
      pendingPatch = { ...pendingPatch, ...patch };
      flush();
    },
    clear() {
      pending = [];
      if (events.length) {
        events = EMPTY_EVENTS;
        notify();
      }
    },
    getEvents: () => events,
    getStatus: () => status,
  };
}

/** Arranque perezoso: conecta con el primer suscriptor y desconecta poco después del último. */
export function lazyLifecycle(start: () => void, stop: () => void, graceMs: number) {
  let subs = 0;
  let stopTimer: ReturnType<typeof setTimeout> | null = null;
  return {
    acquire() {
      subs++;
      if (stopTimer !== null) {
        clearTimeout(stopTimer);
        stopTimer = null;
      }
      start();
    },
    release() {
      subs = Math.max(0, subs - 1);
      if (subs === 0 && stopTimer === null) {
        stopTimer = setTimeout(() => {
          stopTimer = null;
          if (subs === 0) stop();
        }, graceMs);
      }
    },
  };
}

// ---------------------------------------------------------------- almacén SSE

/** Lo mínimo de EventSource que usamos (para inyectar uno falso en tests o en Node). */
export interface EventSourceLike {
  onopen: ((ev: Event) => void) | null;
  onmessage: ((ev: MessageEvent) => void) | null;
  /** con `fetchEventSource` el evento es un `HubStreamError` (trae el status HTTP) */
  onerror: ((ev: Event) => void) | null;
  close(): void;
}
export interface EventSourceInit {
  /** bearer de la sesión; null = se pide sin sesión y el hub contesta 401 */
  token: string | null;
}
export type EventSourceFactory = (url: string, init: EventSourceInit) => EventSourceLike;

/** Error del stream con el status HTTP (401 sin sesión o vencida, 403 rol sin red en vivo). */
export class HubStreamError extends Event {
  constructor(
    readonly status: number | null,
    readonly reason: string,
  ) {
    super("error");
  }
}

/** `event: session_end` del hub → status equivalente. */
const SESSION_END_STATUS: Record<string, number> = { AUTH_REQUIRED: 401, ROLE_NOT_ALLOWED: 403 };

function reasonFor(status: number | null): string {
  if (status === 401) return "sin sesión válida para /events";
  if (status === 403) return "tu rol no ve la red en vivo";
  if (status === null) return "se perdió la conexión con /events";
  return `/events respondió HTTP ${status}`;
}

/**
 * Parser de text/event-stream (WHATWG, lo que usamos): `data:` (varias líneas se juntan con \n),
 * `event:`, comentarios `:` ignorados, despacho en línea vacía. Acepta trozos cortados en
 * cualquier punto, incluso entre \r y \n.
 */
export function createSseParser(onEvent: (type: string, data: string) => void) {
  let buffer = "";
  let data: string[] = [];
  let type = "";
  let skipLf = false;

  function line(l: string) {
    if (l === "") {
      if (data.length > 0) onEvent(type || "message", data.join("\n"));
      data = [];
      type = "";
      return;
    }
    if (l.startsWith(":")) return;
    const i = l.indexOf(":");
    const field = i < 0 ? l : l.slice(0, i);
    let value = i < 0 ? "" : l.slice(i + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") data.push(value);
    else if (field === "event") type = value;
  }

  return {
    push(chunk: string) {
      if (skipLf && chunk.startsWith("\n")) chunk = chunk.slice(1);
      skipLf = false;
      buffer += chunk;
      for (;;) {
        const m = /\r\n|\r|\n/.exec(buffer);
        if (!m) break;
        if (m[0] === "\r" && m.index === buffer.length - 1) {
          skipLf = true; // puede venir \n en el siguiente trozo
        }
        line(buffer.slice(0, m.index));
        buffer = buffer.slice(m.index + m[0].length);
      }
    },
  };
}

/**
 * Lee `/events` con fetch + ReadableStream para poder mandar `Authorization: Bearer` (EventSource
 * no puede). Misma forma que EventSource: onopen al recibir 200, onmessage por evento, onerror
 * (un `HubStreamError`) una sola vez al fallar o terminar. No reintenta: eso lo hace el almacén.
 */
export function fetchEventSource(
  url: string,
  init: EventSourceInit,
  doFetch: typeof fetch = (...args) => globalThis.fetch(...args),
): EventSourceLike {
  const ctrl = new AbortController();
  let closed = false;
  const es: EventSourceLike = {
    onopen: null,
    onmessage: null,
    onerror: null,
    close() {
      closed = true;
      ctrl.abort();
    },
  };
  const fail = (status: number | null, reason = reasonFor(status)) => {
    if (closed) return;
    closed = true;
    ctrl.abort();
    es.onerror?.(new HubStreamError(status, reason));
  };

  void (async () => {
    let res: Response;
    try {
      const headers: Record<string, string> = { accept: "text/event-stream" };
      if (init.token) headers.authorization = `Bearer ${init.token}`;
      res = await doFetch(url, { headers, signal: ctrl.signal, cache: "no-store", credentials: "same-origin" });
    } catch {
      return fail(null, "no se pudo conectar con /events");
    }
    if (closed) return;
    if (!res.ok || !res.body) return fail(res.status);
    es.onopen?.(new Event("open"));
    const parser = createSseParser((type, data) => {
      if (closed) return;
      if (type === "message") es.onmessage?.(new MessageEvent("message", { data }));
      else if (type === "session_end") fail(SESSION_END_STATUS[data] ?? null, `el hub cerró el stream: ${data}`);
    });
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done || closed) break;
        parser.push(decoder.decode(value, { stream: true }));
      }
    } catch {
      /* abortado o red caída: abajo */
    }
    fail(null);
  })();
  return es;
}

export interface HubStoreOptions extends EventBufferOptions {
  url?: string;
  /** espera inicial antes de reintentar (default 500 ms) */
  initialDelayMs?: number;
  /** espera máxima entre intentos (default 15 s) */
  maxDelayMs?: number;
  /** multiplicador de la espera (default 2) */
  factor?: number;
  /** ± fracción aleatoria de la espera para no reconectar todos a la vez (default 0.2) */
  jitter?: number;
  /** fallos seguidos a partir de los cuales el estado es `sin_conexion` (sigue reintentando) */
  offlineAfter?: number;
  /** cuánto esperar sin suscriptores antes de cerrar (React StrictMode monta dos veces) */
  stopGraceMs?: number;
  /** si false, no conecta solo al suscribirse; hay que llamar a start() */
  autoStart?: boolean;
  /** default `fetchEventSource` (manda el bearer) */
  createEventSource?: EventSourceFactory;
  /** de dónde sale el bearer y a quién avisar de un 401 (default: lo que registró lib/sesion) */
  auth?: () => AuthHooks | null;
  random?: () => number;
  now?: () => number;
}

export function backoffDelay(failures: number, o: Required<Pick<HubStoreOptions, "initialDelayMs" | "maxDelayMs" | "factor" | "jitter">>, random: () => number = Math.random): number {
  const base = Math.min(o.maxDelayMs, o.initialDelayMs * o.factor ** Math.max(0, failures - 1));
  const spread = base * o.jitter * (random() * 2 - 1);
  return Math.max(0, Math.round(base + spread));
}

export function createHubStore(opts: HubStoreOptions = {}): HubStore {
  const url = opts.url ?? EVENTS_URL;
  const backoff = {
    initialDelayMs: opts.initialDelayMs ?? 500,
    maxDelayMs: opts.maxDelayMs ?? 15_000,
    factor: opts.factor ?? 2,
    jitter: opts.jitter ?? 0.2,
  };
  const offlineAfter = opts.offlineAfter ?? 4;
  const random = opts.random ?? Math.random;
  const now = opts.now ?? Date.now;
  const makeSource: EventSourceFactory = opts.createEventSource ?? ((u, init) => fetchEventSource(u, init));
  const auth = opts.auth ?? currentAuth;

  const buf = createEventBuffer(opts);
  const dedup = new ReplayDeduper(buf.maxEvents);
  let source: EventSourceLike | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let running = false;
  let everOpened = false;
  let failures = 0;
  let duplicates = 0;

  const onOnline = () => {
    if (running && source === null) {
      if (retryTimer !== null) clearTimeout(retryTimer);
      retryTimer = null;
      connect();
    }
  };

  function connect() {
    retryTimer = null;
    if (!running) return;
    buf.setStatus({
      state: !everOpened && failures === 0 ? "conectando" : failures >= offlineAfter ? "sin_conexion" : "reconectando",
      nextRetryAt: null,
    });
    dedup.beginConnection();
    const token = auth()?.token() ?? null;
    let es: EventSourceLike;
    try {
      es = makeSource(url, { token });
    } catch (err) {
      fail(String(err));
      return;
    }
    source = es;
    es.onopen = () => {
      if (source !== es) return;
      everOpened = true;
      failures = 0;
      buf.setStatus({ state: "abierto", failures: 0, openedAt: now(), lastError: null, nextRetryAt: null });
    };
    es.onmessage = (ev) => {
      if (source !== es) return;
      const e = parseHubEvent(typeof ev.data === "string" ? ev.data : "");
      if (!e) {
        buf.patchLater({ lastError: `mensaje no válido: ${String(ev.data).slice(0, 80)}` });
        return;
      }
      if (dedup.accept(e)) {
        buf.push(e);
        buf.patchLater({ lastEventAt: now() });
      } else {
        duplicates++;
        buf.patchLater({ duplicates });
      }
    };
    es.onerror = (ev) => {
      if (source !== es) return;
      const err = ev instanceof HubStreamError ? ev : null;
      // igual que client.ts: un 401 con token quiere decir que la sesión ya no vale
      if (err?.status === 401 && token) auth()?.onAuthRequired();
      fail(err?.reason ?? "se perdió la conexión con /events");
    };
  }

  function fail(reason: string) {
    source?.close();
    source = null;
    if (!running) return;
    failures++;
    const delay = backoffDelay(failures, backoff, random);
    buf.setStatus({
      state: failures >= offlineAfter ? "sin_conexion" : "reconectando",
      failures,
      lastError: reason,
      nextRetryAt: now() + delay,
    });
    retryTimer = setTimeout(connect, delay);
  }

  function start() {
    if (running) return;
    running = true;
    failures = 0;
    if (typeof window !== "undefined") window.addEventListener("online", onOnline);
    connect();
  }

  function stop() {
    running = false;
    if (retryTimer !== null) clearTimeout(retryTimer);
    retryTimer = null;
    source?.close();
    source = null;
    if (typeof window !== "undefined") window.removeEventListener("online", onOnline);
    buf.setStatus({ state: "sin_conexion", failures: 0, nextRetryAt: null });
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
    clear() {
      buf.clear();
    },
  };
}
