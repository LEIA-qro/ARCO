/**
 * De dónde salen los datos del panel.
 *
 * Por defecto: un almacén sintético (misma interfaz que el SSE del hub) al que además se le
 * pueden inyectar los eventos que generan las acciones del propio panel (una verificación, el
 * ataque de demo). Así la partitura reacciona a lo que hace la operadora sin backend.
 *
 * Con la bandera `?fuente=hub` (se recuerda en la pestaña) o `NEXT_PUBLIC_ARCO_HUB=1`: el SSE real
 * de `/events` y la API real de `/api/officer/*` (capa `@/lib/arco`, sin cambios).
 */
import { createEventBuffer, createHubStore, EMPTY_EVENTS, INITIAL_STATUS, lazyLifecycle, type HubStore } from "@/lib/arco/events";
import { scenarioEvents, seededRandom, type MockScenario } from "@/lib/arco/mock";
import type { HubEvent } from "@/lib/arco/types";
import { getPanelState } from "./panel-state";

export type DataSource = "mock" | "hub";

export interface PanelHubStore extends HubStore {
  source: DataSource;
  /** empuja eventos espaciados `stepMs` (solo mock; en hub no hace nada: los eventos llegan del SSE) */
  inject(events: HubEvent[], stepMs?: number): Promise<void>;
  /** tráfico de fondo sintético (otras operadoras trabajando) */
  setAmbient(on: boolean): void;
  ambient(): boolean;
}

const STORAGE_KEY = "arco.panel.fuente";

/**
 * ¿La página es la presentación (`/pitch/…`)? Ahí las pantallas del panel van incrustadas en el lienzo:
 * siempre simulación (nunca «Hub sin conexión» ni peticiones a `/events`, aunque la pestaña recuerde
 * `?fuente=hub` de un ensayo) y la hora de Querétaro. En el resto del producto no cambia nada.
 */
export function enPresentacion(): boolean {
  return typeof window !== "undefined" && window.location.pathname.startsWith("/pitch");
}

export function readSource(): DataSource {
  if (typeof window === "undefined" || enPresentacion()) return "mock";
  try {
    const q = new URLSearchParams(window.location.search).get("fuente");
    if (q === "hub" || q === "mock") {
      sessionStorage.setItem(STORAGE_KEY, q);
      return q;
    }
    const s = sessionStorage.getItem(STORAGE_KEY);
    if (s === "hub" || s === "mock") return s;
  } catch {
    /* almacenamiento bloqueado: se queda el default */
  }
  return process.env.NEXT_PUBLIC_ARCO_HUB === "1" ? "hub" : "mock";
}

/** Rotación de fondo: casi todo trámite normal, un intento de vez en cuando. */
const AMBIENT: MockScenario[] = ["permitida", "permitida", "fuera_de_rango", "permitida", "permitida", "ataque"];

/**
 * Escena "CEA no responde" (`mock.offline`) en el tráfico de fondo: SEJUVE sí pregunta, pero nada
 * vuelve. Se quitan la respuesta del custodio callado y lo que SEJUVE registra al recibirla, y queda
 * solo el `query_out`: a los 5 s la consulta sale "Sin respuesta" en Eventos y Red, igual que la
 * verificación de la operadora (`mockOne`).
 */
export function sinRespuestaDe(evs: HubEvent[], callados: readonly string[]): HubEvent[] {
  if (callados.length === 0) return evs;
  const mudo = new Set(callados);
  return evs.filter((e) => (e.node === "sejuve" ? e.kind === "query_out" || !e.peer || !mudo.has(e.peer) : !mudo.has(e.node)));
}

function createPanelMockStore(): PanelHubStore {
  const buf = createEventBuffer({ maxEvents: 1000, flushMs: 16 });
  const rng = seededRandom(2026);
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let interval: ReturnType<typeof setInterval> | null = null;
  let running = false;
  let seeded = false;
  let ambientOn = true;
  let i = 0;

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  };

  function emitAmbient() {
    if (!running || !ambientOn) return;
    const evs = sinRespuestaDe(scenarioEvents(AMBIENT[i++ % AMBIENT.length], rng, Math.floor(Date.now() / 1000)), getPanelState().mock.offline);
    evs.forEach((e, k) => later(() => running && buf.push(e), k * 200));
  }

  function startInterval() {
    if (interval === null && ambientOn && running) interval = setInterval(emitAmbient, 6500);
  }

  function start() {
    if (running) return;
    running = true;
    buf.setStatus({ state: "abierto", failures: 0, openedAt: Date.now(), lastError: null, nextRetryAt: null });
    if (!seeded) {
      seeded = true;
      // historial: lo que "ya estaba" en el hub al conectar, repartido en el último minuto y medio
      const now = Math.floor(Date.now() / 1000);
      const hist: MockScenario[] = ["permitida", "fuera_de_rango", "permitida", "permitida", "ataque", "permitida", "permitida", "fuera_de_rango", "permitida"];
      hist.forEach((s, k) => scenarioEvents(s, rng, now - 88 + k * 10).forEach((e) => buf.push(e)));
      buf.flush();
    }
    startInterval();
  }

  function stop() {
    running = false;
    if (interval !== null) clearInterval(interval);
    interval = null;
    timers.forEach(clearTimeout);
    timers.clear();
  }

  const life = lazyLifecycle(start, stop, 1500);

  return {
    source: "mock",
    subscribe(listener) {
      buf.listeners.add(listener);
      life.acquire();
      return () => {
        buf.listeners.delete(listener);
        life.release();
      };
    },
    getEvents: buf.getEvents,
    getStatus: buf.getStatus,
    getServerEvents: () => EMPTY_EVENTS,
    getServerStatus: () => INITIAL_STATUS,
    start,
    stop,
    clear: buf.clear,
    inject(events, stepMs = 220) {
      return new Promise((resolve) => {
        if (events.length === 0) return resolve();
        events.forEach((e, k) =>
          later(() => {
            ownEvents.add(e);
            buf.push(e);
            if (k === events.length - 1) resolve();
          }, k * stepMs),
        );
      });
    },
    setAmbient(on) {
      ambientOn = on;
      if (!on && interval !== null) {
        clearInterval(interval);
        interval = null;
      }
      if (on) startInterval();
    },
    ambient: () => ambientOn,
  };
}

function createPanelHubStore(): PanelHubStore {
  const real = createHubStore();
  return {
    ...real,
    source: "hub",
    inject: () => Promise.resolve(),
    setAmbient: () => {},
    ambient: () => false,
  };
}

/** Eventos que generó este panel (la operadora de la demo), para atribuirlos a `sejuve:op:demo`. */
export const ownEvents = new WeakSet<HubEvent>();

let store: PanelHubStore | null = null;

export function getPanelStore(): PanelHubStore {
  if (!store) store = readSource() === "hub" ? createPanelHubStore() : createPanelMockStore();
  return store;
}
