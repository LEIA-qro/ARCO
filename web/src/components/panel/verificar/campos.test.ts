import { describe, expect, it } from "vitest";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { validar } from "./campos";

const FOLIO = "SEJ-2026-3f9a1c7e5b2d";
const CURP = MOCK_APPLICANTS.elegible.curp;

describe("validación de Verificar", () => {
  it("tras un resultado la CURP vacía pide escribirla otra vez, no habla de formato", () => {
    // "Agrégala y verifica de nuevo" y "Reintentar" llegan aquí: la CURP ya se borró del estado
    expect(validar({ folio: FOLIO, curp: "", cuenta: "100200300" }, true)).toEqual({ curp: "Escribe la CURP otra vez: se borra al mostrar el resultado." });
  });

  it("sin resultado previo, una CURP vacía o mal escrita es error de formato", () => {
    expect(validar({ folio: FOLIO, curp: "", cuenta: "" }).curp).toMatch(/formato válido/);
    expect(validar({ folio: FOLIO, curp: "XXAA0503", cuenta: "" }, true).curp).toMatch(/formato válido/);
  });

  it("folio y cuenta mal escritos se señalan; los datos completos pasan", () => {
    const e = validar({ folio: "SEJ-26-123", curp: CURP, cuenta: "12" });
    expect(Object.keys(e)).toEqual(["folio", "cuenta"]);
    expect(validar({ folio: FOLIO, curp: CURP, cuenta: "" })).toEqual({});
  });
});
