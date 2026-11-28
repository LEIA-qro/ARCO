/**
 * Issue #97 (ARCO-LIVE-01): `/events` pide bearer. El lector con fetch manda el header, nunca pone
 * el token en la URL, y el almacén avisa a la sesión cuando el hub contesta 401 o corta el stream.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { HubStreamError, createHubStore, createSseParser, fetchEventSource, type EventSourceLike } from "./events";
import { REAL_STREAM } from "./fixtures.test-data";

const enc = new TextEncoder();

/** Respuesta SSE cuyo cuerpo se escribe a mano desde el test. */
function streamResponse(status = 200) {
  let ctrl!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (ctrl = c) });
  return {
    res: new Response(status === 200 ? body : JSON.stringify({ detail: "AUTH_REQUIRED" }), { status }),
    write: (s: string) => ctrl.enqueue(enc.encode(s)),
    end: () => ctrl.close(),
  };
}

function capture(es: EventSourceLike) {
  const got = { open: 0, data: [] as string[], errors: [] as HubStreamError[] };
  es.onopen = () => void got.open++;
  es.onmessage = (ev) => void got.data.push(ev.data as string);
  es.onerror = (ev) => void got.errors.push(ev as HubStreamError);
  return got;
}

const tick = () => new Promise((r) => setTimeout(r, 0));
async function until(cond: () => boolean) {
  for (let i = 0; i < 100 && !cond(); i++) await tick();
  expect(cond()).toBe(true);
}

describe("createSseParser", () => {
  it("junta data multilínea, ignora pings y respeta event:", () => {
    const out: [string, string][] = [];
    const p = createSseParser((t, d) => out.push([t, d]));
    p.push(": ping\n\ndata: {\"a\":1}\n\ndata: x\ndata:y\n\nevent: session_end\ndata: AUTH_REQUIRED\n\n");
    expect(out).toEqual([["message", '{"a":1}'], ["message", "x\ny"], ["session_end", "AUTH_REQUIRED"]]);
  });

  it("acepta trozos cortados en cualquier punto, también CRLF partido", () => {
    const out: string[] = [];
    const p = createSseParser((_t, d) => out.push(d));
    const text = "data: uno\r\n\r\ndata: dos\r\n\r\n";
    for (const ch of text) p.push(ch);
    expect(out).toEqual(["uno", "dos"]);
  });
});

describe("fetchEventSource", () => {
  it("manda el bearer en el header, no en la URL, y entrega los eventos", async () => {
    const s = streamResponse();
    const doFetch = vi.fn(async (_u: RequestInfo | URL, _i?: RequestInit) => s.res);
    const got = capture(fetchEventSource("/events", { token: "tok-sintetico" }, doFetch as typeof fetch));
    await until(() => got.open === 1);
    const [url, init] = doFetch.mock.calls[0];
    expect(url).toBe("/events");
    expect(String(url)).not.toContain("tok-sintetico");
    expect((init?.headers as Record<string, string>).authorization).toBe("Bearer tok-sintetico");
    s.write(`data: ${JSON.stringify(REAL_STREAM[0])}\n\n: ping\n\n`);
    await until(() => got.data.length === 1);
    expect(JSON.parse(got.data[0])).toEqual(REAL_STREAM[0]);
    s.end();
    await until(() => got.errors.length === 1);
    expect(got.errors[0].status).toBeNull(); // fin del stream: reconectar
  });

  it("sin token no manda Authorization; un 401 llega como HubStreamError(401) sin abrir", async () => {
    const s = streamResponse(401);
    const doFetch = vi.fn(async (_u: RequestInfo | URL, _i?: RequestInit) => s.res);
    const got = capture(fetchEventSource("/events", { token: null }, doFetch as typeof fetch));
    await until(() => got.errors.length === 1);
    expect((doFetch.mock.calls[0][1]?.headers as Record<string, string>).authorization).toBeUndefined();
    expect(got.open).toBe(0);
    expect(got.errors[0]).toBeInstanceOf(HubStreamError);
    expect(got.errors[0].status).toBe(401);
  });

  it("session_end del hub cierra con el status de la causa", async () => {
    const s = streamResponse();
    const got = capture(fetchEventSource("/events", { token: "t" }, (async () => s.res) as typeof fetch));
    await until(() => got.open === 1);
    s.write("event: session_end\ndata: AUTH_REQUIRED\n\n");
    await until(() => got.errors.length === 1);
    expect(got.errors[0].status).toBe(401);
    s.write(`data: ${JSON.stringify(REAL_STREAM[0])}\n\n`); // ya cerrado: no se entrega
    await tick();
    expect(got.data).toHaveLength(0);
  });

  it("close() aborta el fetch y no dispara onerror", async () => {
    const s = streamResponse();
    let signal: AbortSignal | undefined;
    const es = fetchEventSource("/events", { token: "t" }, (async (_u: RequestInfo | URL, i?: RequestInit) => {
      signal = i?.signal ?? undefined;
      return s.res;
    }) as typeof fetch);
    const got = capture(es);
    await until(() => got.open === 1);
    es.close();
    await tick();
    expect(signal?.aborted).toBe(true);
    expect(got.errors).toHaveLength(0);
  });
});

describe("createHubStore con sesión", () => {
  afterEach(() => vi.useRealTimers());

  it("pasa el token de la sesión a la fábrica y avisa a la sesión con un 401", () => {
    vi.useFakeTimers();
    const sources: { init: { token: string | null }; es: EventSourceLike }[] = [];
    const onAuthRequired = vi.fn();
    const store = createHubStore({
      flushMs: 0,
      random: () => 0.5,
      auth: () => ({ token: () => "tok-sintetico", onAuthRequired }),
      createEventSource: (_u, init) => {
        const es: EventSourceLike = { onopen: null, onmessage: null, onerror: null, close() {} };
        sources.push({ init, es });
        return es;
      },
    });
    store.subscribe(() => {});
    expect(sources[0].init.token).toBe("tok-sintetico");
    sources[0].es.onerror?.(new HubStreamError(401, "sin sesión válida para /events"));
    expect(onAuthRequired).toHaveBeenCalledTimes(1);
    expect(store.getStatus()).toMatchObject({ state: "reconectando", lastError: "sin sesión válida para /events" });
    sources[0].es.onerror?.(new HubStreamError(403, "x")); // fuente vieja: se ignora
    vi.advanceTimersByTime(600);
    sources[1].es.onerror?.(new HubStreamError(403, "tu rol no ve la red en vivo"));
    expect(onAuthRequired).toHaveBeenCalledTimes(1); // 403 no es sesión vencida
    expect(store.getStatus().lastError).toBe("tu rol no ve la red en vivo");
    store.stop();
  });

  it("sin sesión pide sin token y un 401 no manda al acceso", () => {
    const onAuthRequired = vi.fn();
    let init: { token: string | null } | null = null;
    let es: EventSourceLike | null = null;
    const store = createHubStore({
      flushMs: 0,
      auth: () => ({ token: () => null, onAuthRequired }),
      createEventSource: (_u, i) => {
        init = i;
        es = { onopen: null, onmessage: null, onerror: null, close() {} };
        return es;
      },
    });
    store.start();
    expect(init).toEqual({ token: null });
    es!.onerror?.(new HubStreamError(401, "sin sesión válida para /events"));
    expect(onAuthRequired).not.toHaveBeenCalled();
    store.stop();
  });
});
