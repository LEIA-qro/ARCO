import { describe, expect, it } from "vitest";
import { getPanelState, resetDemoSession } from "./panel-state";

describe("cuota de la sesión", () => {
  it("arranca en 0", () => {
    expect(getPanelState().quotaUsed).toBe(0);
  });
  it("reiniciar el escenario la deja en 0", () => {
    resetDemoSession();
    expect(getPanelState().quotaUsed).toBe(0);
    expect(getPanelState().limitUntil).toBeNull();
  });
});
