import { describe, expect, it } from "vitest";
import { addAlert, attendAlerts, getPanelState, resetDemoSession } from "./panel-state";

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

describe("atender varias de una vez", () => {
  it("cierra todas las de la ráfaga con la misma nota y deja las demás", () => {
    resetDemoSession();
    for (const id of ["a", "b", "c"]) addAlert({ id, at: 0, node: "sejuve", peer: null, code: "RATE_LIMIT", tx_id: id, iso: [], type: "alerta", attended: false });
    attendAlerts(["a", "b"], "revisado");
    const by = Object.fromEntries(getPanelState().alerts.map((a) => [a.id, a]));
    expect(by.a.attended && by.b.attended).toBe(true);
    expect(by.a.note).toBe("revisado");
    expect(by.c.attended).toBe(false);
  });
});
