/**
 * Límite de consultas por hora en la simulación: mientras corre la espera se niega; al terminar,
 * la cuota vuelve a 0 y se puede consultar (antes quedaba en "0:00" y bloqueado para siempre).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/source", () => ({ getPanelStore: () => ({ source: "mock", inject: async () => {} }) }));

const { verifyApplicant, VerifyFailed, liberarLimiteVencido } = await import("../lib/api");
const { getPanelState, setPanelState } = await import("../lib/panel-state");
const { duracion } = await import("./duracion");

const REQ = { folio: "SEJ-2026-3f9a1c7e5b2d", purpose_code: "SEJUVE-JUVENTUDES-2026", curp: "XXAA050312HQTXXXA1", cuenta_cea: "100200300" };
const run = () => verifyApplicant(REQ, () => {});

describe("límite por hora (simulación)", () => {
  beforeEach(() => setPanelState({ quotaUsed: 0, limitUntil: null }));

  it("al llegar al tope niega y fija la espera", async () => {
    setPanelState({ quotaUsed: 30 });
    const e = await run().catch((x) => x);
    expect(e).toBeInstanceOf(VerifyFailed);
    expect(e.failure.kind).toBe("limite");
    expect(getPanelState().limitUntil).toBeGreaterThan(Date.now());
  });

  it("con la espera corriendo sigue negando", async () => {
    setPanelState({ quotaUsed: 30, limitUntil: Date.now() + 60_000 });
    liberarLimiteVencido();
    expect(getPanelState().quotaUsed).toBe(30);
    expect((await run().catch((x) => x)).failure?.kind).toBe("limite");
  });

  it("vencida la espera, la cuota vuelve a 0 y la consulta pasa", async () => {
    setPanelState({ quotaUsed: 30, limitUntil: Date.now() - 1 });
    await run();
    expect(getPanelState().limitUntil).toBeNull();
    expect(getPanelState().quotaUsed).toBe(1);
  });
});

describe("la espera se dice como duración", () => {
  it("minutos y segundos, o solo segundos", () => {
    expect(duracion((11 * 60 + 56) * 1000 + 400)).toBe("11 min 56 s");
    expect(duracion(56_000)).toBe("56 s");
    expect(duracion(0)).toBe("0 s");
  });
});

describe("el Escenario no gasta la cuota", () => {
  beforeEach(() => setPanelState({ quotaUsed: 0, limitUntil: null }));

  it("con cuota: false no cuenta ni lo frena el tope", async () => {
    setPanelState({ quotaUsed: 30 });
    await verifyApplicant(REQ, () => {}, { cuota: false });
    expect(getPanelState().quotaUsed).toBe(30);
    expect(getPanelState().limitUntil).toBeNull();
  });
});
