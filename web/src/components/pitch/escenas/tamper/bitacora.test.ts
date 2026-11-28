import { describe, expect, it } from "vitest";
import { FINANZAS, SEJUVE, SEQ, TX_ATAQUE, alterada, conciliar, salidaVerifyPy, sinEntrada, verificar } from "./bitacora";

describe("bitácoras del momento tamper", () => {
  it("la intacta verifica y concilia", () => {
    expect(SEJUVE.at(-1)?.seq).toBe(SEQ.ultima);
    expect(SEJUVE.find((e) => e.seq === SEQ.rechazo)).toMatchObject({ tx_id: TX_ATAQUE, decision: "deny", peer: "finanzas" });
    expect(verificar(SEJUVE).ok).toBe(true);
    expect(conciliar(SEJUVE)).toEqual([]);
    expect(salidaVerifyPy(SEJUVE).every((l) => l.startsWith("[OK"))).toBe(true);
  });

  it("borrar la entrada intermedia rompe la cadena en la siguiente y Finanzas la sigue teniendo", () => {
    const r = verificar(sinEntrada(SEQ.rechazo));
    expect(r).toMatchObject({ ok: false, breakAt: SEQ.despues, missing: [SEQ.rechazo], motivo: "prev" });
    expect(conciliar(sinEntrada(SEQ.rechazo))).toEqual([{ tx_id: TX_ATAQUE, has: "finanzas", decision: "deny", reason: "POLICY_NO_PURPOSE" }]);
    expect(FINANZAS.some((e) => e.tx_id === TX_ATAQUE)).toBe(true);
  });

  it("borrar la ÚLTIMA no rompe la cadena (por eso el guion la borra cuando ya es intermedia)", () => {
    expect(verificar(sinEntrada(SEQ.ultima)).ok).toBe(true);
  });

  it("alterar la decisión rompe la cadena en esa misma entrada", () => {
    expect(verificar(alterada(SEQ.rechazo))).toMatchObject({ ok: false, breakAt: SEQ.rechazo, missing: [], motivo: "hash" });
  });

  it("la salida de verify.py tras el DELETE", () => {
    expect(salidaVerifyPy(sinEntrada(SEQ.rechazo))).toEqual([
      "[BREAK] sejuve: BREAK at seq 23 (SEQ_GAP (expected 22))",
      "[OK]    registro_civil: 5 entries (head seq=5)",
      "[OK]    cea: 5 entries (head seq=5)",
      "[OK]    finanzas: 2 entries (head seq=2)",
      "[FAIL ] reconciliation: 12 tx, 1 issues",
      "[FAIL ] checkpoints: 4 witnessed, 1 issues",
    ]);
  });
});
