/**
 * UNS-02 (#113): el comprobante de "Ver comprobante" es la aserción firmada que devuelve el nodo.
 * "Firmado" = iat y "vence" = exp del custodio; el reloj del navegador no entra.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const IAT = 1_764_300_000; // segundos epoch, lejos de la hora falsa del navegador
const EXP = IAT + 600;
const JWS = "eyJhbGciOiJFZERTQSJ9.eyJpc3MiOiJyZWdpc3Ryb19jaXZpbCJ9.ZmlybWEtZGUtcHJ1ZWJh";
let source: "hub" | "mock" = "hub";

vi.mock("@/lib/arco/client", async (orig) => ({
  ...(await orig<typeof import("@/lib/arco/client")>()),
  verify: async () => ({
    folio: "SEJ-2026-3f9a1c7e5b2d",
    results: {
      registro_civil: { status: "allow", result: { edad_en_rango_18_29: true }, tx_id: "tx-rc", assertion: JWS, iss: "registro_civil", iat: IAT, exp: EXP },
      cea: { status: "skipped", reason: "missing input" },
    },
  }),
}));
vi.mock("../lib/source", () => ({ getPanelStore: () => ({ source, inject: async () => {} }) }));

const { verifyApplicant } = await import("../lib/api");
const REQ = { folio: "SEJ-2026-3f9a1c7e5b2d", purpose_code: "SEJUVE-JUVENTUDES-2026", curp: "XXAA050312HQTXXXA1" };
const BROWSER_NOW = new Date("2030-01-01T12:00:00Z").getTime();

async function run() {
  const got: Record<string, Record<string, unknown>> = {};
  await verifyApplicant(REQ, (c, o) => (got[c] = o as never), { cuota: false });
  return got;
}

describe("comprobante con hub", () => {
  beforeEach(() => {
    source = "hub";
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(BROWSER_NOW);
  });
  afterEach(() => vi.useRealTimers());

  it("usa iat/exp de la aserción firmada y la aserción completa, no Date.now()", async () => {
    const rc = (await run()).registro_civil;
    expect(rc).toMatchObject({ status: "allow", tx_id: "tx-rc", assertion: JWS, signedAt: IAT * 1000, expiresAt: EXP * 1000 });
    expect(rc.signedAt).not.toBe(BROWSER_NOW);
    expect(rc.simulated).toBeUndefined();
    expect(rc).not.toHaveProperty("subject_salt");
  });
});

describe("comprobante simulado", () => {
  afterEach(() => vi.useRealTimers());

  it("queda marcado como simulado, con exp = iat + 10 min y la aserción no vacía", async () => {
    source = "mock";
    const rc = (await run()).registro_civil;
    expect(rc).toMatchObject({ status: "allow", simulated: true });
    expect(rc.assertion).toMatch(/^eyJ/);
    expect(rc.signedAt as number % 1000).toBe(0); // segundos enteros, como un iat
    expect((rc.expiresAt as number) - (rc.signedAt as number)).toBe(600_000);
    const payload = JSON.parse(atob(String(rc.assertion).split(".")[1]));
    expect(payload.iat * 1000).toBe(rc.signedAt);
    expect(payload.exp * 1000).toBe(rc.expiresAt);
  });
});
