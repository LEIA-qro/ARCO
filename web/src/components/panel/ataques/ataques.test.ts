import { afterEach, describe, expect, it } from "vitest";
import { titularRuptura } from "../integridad/integrity";
import { PURPOSE, unauthorizedPredial, VerifyFailed } from "../lib/api";
import { resetDemoSession, setMock } from "../lib/panel-state";
import { ataquesSimulados } from "../lib/scenes";
import { getResultados, getUltimoTx, setResultado, setUltimoTx } from "./resultados";

const req = { folio: "SEJ-2026-0001", purpose_code: PURPOSE, curp: "XXAA050312HQTXXXA1" };

describe("ataques con el nodo de SEJUVE sin conexión", () => {
  afterEach(() => setMock({ nodeDown: false }));

  it("el propósito no autorizado no sale del nodo", async () => {
    setMock({ nodeDown: true });
    const e = await unauthorizedPredial(req).catch((x) => x);
    expect(e).toBeInstanceOf(VerifyFailed);
    expect((e as VerifyFailed).failure.kind).toBe("sin_conexion");
  });

  it("la ráfaga tampoco", async () => {
    setMock({ nodeDown: true });
    const e = await ataquesSimulados.rafaga().catch((x) => x);
    expect(e).toBeInstanceOf(VerifyFailed);
    expect((e as VerifyFailed).failure.kind).toBe("sin_conexion");
  });
});

describe("titular de Integridad", () => {
  it("si falta una entrada dice cuál, no 'ruptura en' la siguiente", () => {
    expect(titularRuptura({ breakAt: 90, missing: [89] })).toBe("Falta la entrada 89");
    expect(titularRuptura({ breakAt: 91, missing: [89, 90] })).toBe("Faltan las entradas 89, 90");
  });
  it("sin hueco, la ruptura es la entrada alterada", () => {
    expect(titularRuptura({ breakAt: 12, missing: [] })).toBe("Ruptura en seq 12");
  });
});

describe("resultados de Ataques", () => {
  it("siguen ahí al volver a leerlos (salir y volver a la vista)", () => {
    setResultado("firma", { fase: "hecho", obs: { ok: true, texto: "Rechazada.", registros: [] } });
    setUltimoTx("abc");
    expect(getResultados().firma.fase).toBe("hecho");
    expect(getUltimoTx()).toBe("abc");
  });
  it("empezar el escenario de nuevo los borra", async () => {
    setResultado("firma", { fase: "hecho", obs: { ok: true, texto: "Rechazada.", registros: [] } });
    await new Promise((r) => setTimeout(r, 2)); // sessionStart es Date.now(): que cambie
    resetDemoSession();
    expect(getResultados().firma.fase).toBe("listo");
    expect(getUltimoTx()).toBeNull();
  });
});
