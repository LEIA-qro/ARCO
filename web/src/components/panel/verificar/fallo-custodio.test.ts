/**
 * Lo que ve la operadora cuando el backend falla (con hub): un 500 o un corte nunca llega crudo a
 * la pantalla; cada custodio queda "no respondió" con reintento. El 422 solo trae type, loc y msg.
 */
import { describe, expect, it, vi } from "vitest";

let respuesta: () => Promise<unknown> = () => Promise.resolve({ results: {} });
vi.mock("@/lib/arco/client", async (orig) => ({ ...(await orig<typeof import("@/lib/arco/client")>()), verify: () => respuesta() }));
vi.mock("../lib/source", () => ({ getPanelStore: () => ({ source: "hub" }) }));

const { ArcoApiError } = await import("@/lib/arco/client");
const { verifyApplicant, VerifyFailed } = await import("../lib/api");
const { enviado } = await import("./proposito");

// la promesa rechazada se crea al llamar, no antes
const falla = (e: Error) => (respuesta = () => Promise.reject(e));
const REQ = { folio: "SEJ-2026-3f9a1c7e5b2d", purpose_code: "SEJUVE-JUVENTUDES-2026", curp: "XXAA050312HQTXXXA1", cuenta_cea: "100200300" };

async function run() {
  const got: Record<string, unknown> = {};
  await verifyApplicant(REQ, (c, o) => (got[c] = o));
  return got;
}

describe("fallo del custodio con hub", () => {
  it("un 500 deja a los dos custodios como 'no respondió', sin código crudo", async () => {
    falla(new ArcoApiError("http", "HTTP 500", { status: 500, bodyText: "Internal Server Error" }));
    expect(await run()).toEqual({ registro_civil: { status: "unavailable" }, cea: { status: "unavailable" } });
  });

  it("un timeout del proxy, igual", async () => {
    falla(new ArcoApiError("timeout", "timeout"));
    expect(await run()).toEqual({ registro_civil: { status: "unavailable" }, cea: { status: "unavailable" } });
  });

  it("el 422 (type, loc, msg, sin input) marca el campo", async () => {
    falla(new ArcoApiError("http", "HTTP 422", { status: 422, rejection: { detail: [{ type: "string_pattern_mismatch", loc: ["body", "curp"], msg: "String should match pattern" }] } as never }));
    const e = await run().catch((x) => x);
    expect(e).toBeInstanceOf(VerifyFailed);
    expect(e.failure).toEqual({ kind: "forma", fields: ["curp"] });
  });
});

describe("qué se envió a cada custodio", () => {
  it("sale de la política firmada", () => {
    expect(enviado("registro_civil", "SEJUVE-JUVENTUDES-2026")).toBe("Se envió solo la CURP, cifrada.");
    expect(enviado("cea", "SEJUVE-JUVENTUDES-2026")).toBe("Se envió solo la cuenta CEA, cifrada.");
    expect(enviado("cea", "OTRO")).toBeNull();
  });
});
