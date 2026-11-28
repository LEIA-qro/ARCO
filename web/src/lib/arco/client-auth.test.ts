import { afterEach, describe, expect, it } from "vitest";
import { audit, isArcoApiError, session, setAuth } from "./client";

function fakeFetch(status: number, body: unknown) {
  const calls: RequestInit[] = [];
  const f = (async (_url: string, init: RequestInit) => {
    calls.push(init);
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { f, calls };
}
const header = (init: RequestInit) => (init.headers as Record<string, string>).authorization;

afterEach(() => setAuth(null));

describe("bearer de la sesión", () => {
  it("cada llamada lleva Authorization si hay token", async () => {
    setAuth({ token: () => "abc", onAuthRequired: () => {} });
    const { f, calls } = fakeFetch(200, []);
    await audit({ fetch: f });
    expect(header(calls[0])).toBe("Bearer abc");
  });

  it("sin token no hay cabecera", async () => {
    setAuth({ token: () => null, onAuthRequired: () => {} });
    const { f, calls } = fakeFetch(200, []);
    await audit({ fetch: f });
    expect(header(calls[0])).toBeUndefined();
  });

  it("un 401 AUTH_REQUIRED con token avisa; el sondeo sin token no", async () => {
    let avisos = 0;
    setAuth({ token: () => "abc", onAuthRequired: () => avisos++ });
    const { f } = fakeFetch(401, { detail: "AUTH_REQUIRED" });
    await expect(audit({ fetch: f })).rejects.toSatisfy((e) => isArcoApiError(e) && e.status === 401);
    expect(avisos).toBe(1);
    await expect(session({ fetch: f, auth: false })).rejects.toBeTruthy();
    expect(avisos).toBe(1);
  });
});
