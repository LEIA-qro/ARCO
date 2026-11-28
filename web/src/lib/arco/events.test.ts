import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HUB_HISTORY_SIZE, ReplayDeduper, backoffDelay, createHubStore, parseHubEvent, type EventSourceLike } from "./events";
import { REAL_STREAM } from "./fixtures.test-data";
import { createMockHubStore, generateMockEvents } from "./mock";
import type { HubEvent } from "./types";

const at = (ts: number, kind: HubEvent["kind"] = "verify"): HubEvent => ({ ...REAL_STREAM[0], ts, kind });

describe("ReplayDeduper", () => {
  it("descarta el historial reenviado al reconectar", () => {
    const d = new ReplayDeduper();
    d.beginConnection();
    expect(REAL_STREAM.map((e) => d.accept(e)).every(Boolean)).toBe(true);
    d.beginConnection(); // el hub reenvía todo
    expect(REAL_STREAM.some((e) => d.accept(e))).toBe(false);
  });

  it("conserva eventos idénticos legítimos (dos verify en el mismo segundo)", () => {
    // REAL_STREAM[0] y [5] son idénticos: dos verificaciones en el mismo segundo
    expect(REAL_STREAM[0]).toEqual(REAL_STREAM[5]);
    const d = new ReplayDeduper();
    d.beginConnection();
    expect(d.accept(REAL_STREAM[0])).toBe(true);
    expect(d.accept(REAL_STREAM[5])).toBe(true);
    d.beginConnection();
    expect(d.accept(REAL_STREAM[0])).toBe(false);
    expect(d.accept(REAL_STREAM[5])).toBe(false);
    expect(d.accept(REAL_STREAM[5])).toBe(true); // una tercera idéntica, ya en vivo, sí es nueva
  });

  it("acepta lo nuevo que llega después del historial", () => {
    const d = new ReplayDeduper();
    d.beginConnection();
    [at(1), at(2)].forEach((e) => d.accept(e));
    d.beginConnection();
    expect([at(1), at(2), at(3)].map((e) => d.accept(e))).toEqual([false, false, true]);
  });

  it("recupera lo que se perdió durante la desconexión", () => {
    const d = new ReplayDeduper();
    d.beginConnection();
    d.accept(at(1));
    d.beginConnection();
    expect([at(1), at(2), at(3)].map((e) => d.accept(e))).toEqual([false, true, true]);
  });

  it("tolera que el hub ya haya tirado lo viejo de su historial", () => {
    const d = new ReplayDeduper();
    d.beginConnection();
    for (let i = 0; i < 10; i++) d.accept(at(i));
    d.beginConnection(); // el hub solo conserva 5..9
    expect([5, 6, 7, 8, 9].map((i) => d.accept(at(i)))).toEqual([false, false, false, false, false]);
    expect(d.accept(at(10))).toBe(true);
  });

  it("la memoria es acotada y nunca menor al historial del hub", () => {
    const d = new ReplayDeduper(10);
    d.beginConnection();
    for (let i = 0; i < HUB_HISTORY_SIZE + 50; i++) d.accept(at(i));
    d.beginConnection();
    expect(d.accept(at(HUB_HISTORY_SIZE + 49))).toBe(false); // dentro de la ventana de 500
    expect(d.accept(at(0))).toBe(true); // salió de la ventana (y del historial del hub)
  });
});

describe("parseHubEvent", () => {
  it("lee un evento real del stream", () => {
    const line = '{"ts": 1795820715, "node": "sejuve", "kind": "attack", "peer": "finanzas", "purpose_code": null, "decision": null, "reason": "unauthorized_purpose", "tx_id": null, "iso": ["A.5.15"]}';
    expect(parseHubEvent(line)).toEqual(REAL_STREAM[11]);
  });

  it("rechaza lo que no es un HubEvent", () => {
    expect(parseHubEvent("no json")).toBeNull();
    expect(parseHubEvent('{"ts":1,"node":"x","kind":"otro","iso":[]}')).toBeNull();
    expect(parseHubEvent('{"ts":"1","node":"x","kind":"verify","iso":[]}')).toBeNull();
  });
});

// ---------------------------------------------------------------- almacén con EventSource falso

class FakeSource implements EventSourceLike {
  static all: FakeSource[] = [];
  onopen: ((ev: Event) => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  closed = false;
  constructor(readonly url: string) {
    FakeSource.all.push(this);
  }
  open() {
    this.onopen?.(new Event("open"));
  }
  send(e: HubEvent | string) {
    this.onmessage?.({ data: typeof e === "string" ? e : JSON.stringify(e) } as MessageEvent);
  }
  fail() {
    this.onerror?.(new Event("error"));
  }
  close() {
    this.closed = true;
  }
}
const last = () => FakeSource.all[FakeSource.all.length - 1];

describe("createHubStore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakeSource.all = [];
  });
  afterEach(() => vi.useRealTimers());

  const make = (opts = {}) =>
    createHubStore({ createEventSource: (u) => new FakeSource(u), flushMs: 0, random: () => 0.5, stopGraceMs: 50, ...opts });

  it("conecta al suscribirse y pasa por los estados", () => {
    const store = make({ offlineAfter: 2 });
    expect(store.getStatus().state).toBe("conectando");
    const unsub = store.subscribe(() => {});
    expect(last().url).toBe("/events");
    last().open();
    expect(store.getStatus().state).toBe("abierto");
    last().fail();
    expect(store.getStatus()).toMatchObject({ state: "reconectando", failures: 1 });
    vi.advanceTimersByTime(500);
    last().fail();
    expect(store.getStatus()).toMatchObject({ state: "sin_conexion", failures: 2 });
    vi.advanceTimersByTime(1000);
    last().open();
    expect(store.getStatus()).toMatchObject({ state: "abierto", failures: 0 });
    unsub();
  });

  it("espera creciente con tope", () => {
    const o = { initialDelayMs: 500, maxDelayMs: 4000, factor: 2, jitter: 0 };
    expect([1, 2, 3, 4, 5, 6].map((f) => backoffDelay(f, o))).toEqual([500, 1000, 2000, 4000, 4000, 4000]);
    const j = { ...o, jitter: 0.2 };
    expect(backoffDelay(1, j, () => 0)).toBe(400);
    expect(backoffDelay(1, j, () => 1)).toBe(600);
  });

  it("no duplica el historial al reconectar y conserva lo perdido", () => {
    const store = make();
    store.subscribe(() => {});
    last().open();
    REAL_STREAM.slice(0, 10).forEach((e) => last().send(e));
    last().fail();
    vi.advanceTimersByTime(600);
    last().open();
    REAL_STREAM.forEach((e) => last().send(e)); // historial completo del hub: 10 viejos + 9 nuevos
    expect(store.getEvents()).toEqual(REAL_STREAM);
    expect(store.getStatus().duplicates).toBe(10);
  });

  it("respeta el tope de eventos en memoria", () => {
    const store = make({ maxEvents: 3 });
    store.subscribe(() => {});
    last().open();
    for (let i = 0; i < 8; i++) last().send(at(i));
    expect(store.getEvents().map((e) => e.ts)).toEqual([5, 6, 7]);
  });

  it("instantáneas estables para useSyncExternalStore", () => {
    const store = make();
    const listener = vi.fn();
    store.subscribe(listener);
    last().open();
    const a = store.getEvents();
    expect(store.getEvents()).toBe(a);
    last().send(at(1));
    const b = store.getEvents();
    expect(b).not.toBe(a);
    last().send(at(1)); // idéntico en la misma conexión: es nuevo, no repetido
    expect(store.getEvents()).toHaveLength(2);
    expect(Object.isFrozen(b)).toBe(true);
    expect(store.getServerEvents()).toHaveLength(0);
    expect(listener).toHaveBeenCalled();
  });

  it("agrupa notificaciones del historial en un solo flush", () => {
    const store = make({ flushMs: 16 });
    const listener = vi.fn();
    store.subscribe(listener);
    last().open();
    listener.mockClear();
    REAL_STREAM.forEach((e) => last().send(e));
    expect(listener).not.toHaveBeenCalled();
    vi.advanceTimersByTime(16);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getEvents()).toHaveLength(REAL_STREAM.length);
  });

  it("ignora mensajes que no son eventos y lo reporta", () => {
    const store = make();
    store.subscribe(() => {});
    last().open();
    last().send("basura");
    expect(store.getEvents()).toHaveLength(0);
    expect(store.getStatus().lastError).toMatch(/no válido/);
  });

  it("cierra poco después del último suscriptor (StrictMode no reconecta)", () => {
    const store = make();
    const u1 = store.subscribe(() => {});
    u1();
    const u2 = store.subscribe(() => {}); // remonte inmediato
    expect(FakeSource.all).toHaveLength(1);
    u2();
    vi.advanceTimersByTime(60);
    expect(last().closed).toBe(true);
    expect(store.getStatus().state).toBe("sin_conexion");
  });
});

describe("mock", () => {
  it("es determinista con la semilla", () => {
    expect(generateMockEvents({ seed: 7 })).toEqual(generateMockEvents({ seed: 7 }));
    expect(generateMockEvents({ seed: 7 })).not.toEqual(generateMockEvents({ seed: 8 }));
  });

  it("el almacén de mock entrega historial y luego escenarios nuevos", () => {
    vi.useFakeTimers();
    const store = createMockHubStore({ initial: 3, intervalMs: 1000, stepMs: 0, flushMs: 0, now: () => 1_795_820_000_000 });
    store.subscribe(() => {});
    expect(store.getStatus().state).toBe("abierto");
    const n = store.getEvents().length;
    expect(n).toBe(7 + 4 + 6); // permitida + fuera_de_rango + ataque (con sus 2 alertas)
    vi.advanceTimersByTime(1000);
    expect(store.getEvents().length).toBe(n + 7);
    vi.useRealTimers();
  });
});
