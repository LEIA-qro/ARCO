import { describe, expect, it } from "vitest";
import { addAlert, addTramite, attendAlerts, getPanelState, markReview, resetDemoSession, setPanelState, type Tramite } from "./panel-state";

describe("Mis trámites: una fila por folio (#93)", () => {
  const tramite = (id: string, folio: string, extra: Partial<Tramite> = {}): Tramite =>
    ({ id, at: 0, folio, curpMasked: "XX····A1", summary: "revision", text: "", review: false, txIds: [], ...extra });

  it("verificar el mismo folio otra vez reemplaza su fila, conserva la revisión y junta las transacciones", () => {
    setPanelState({ tramites: [] });
    addTramite(tramite("f1:1", "SEJ-2026-aaaaaaaaaaaa", { txIds: ["t1"] }));
    markReview("f1:1");
    addTramite(tramite("otro:1", "SEJ-2026-bbbbbbbbbbbb"));
    addTramite(tramite("f1:2", "SEJ-2026-aaaaaaaaaaaa", { summary: "confirmado", txIds: ["t2"] }));
    const filas = getPanelState().tramites;
    expect(filas.map((t) => t.folio)).toEqual(["SEJ-2026-aaaaaaaaaaaa", "SEJ-2026-bbbbbbbbbbbb"]);
    expect(filas[0]).toMatchObject({ id: "f1:2", summary: "confirmado", review: true });
    expect([...filas[0].txIds].sort()).toEqual(["t1", "t2"]);
    setPanelState({ tramites: [] });
  });
});

describe("cuota de la sesión", () => {
  it("arranca en 0", () => {
    expect(getPanelState().quotaUsed).toBe(0);
  });
  it("correr el escenario no toca la cuota ni el límite de la operadora", () => {
    const until = Date.now() + 60_000;
    setPanelState({ quotaUsed: 7, limitUntil: until });
    resetDemoSession();
    expect(getPanelState().quotaUsed).toBe(7);
    expect(getPanelState().limitUntil).toBe(until);
    setPanelState({ quotaUsed: 0, limitUntil: null });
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
