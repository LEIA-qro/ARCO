import { describe, expect, it } from "vitest";
import { sesionDemo } from "@/lib/sesion/sesion";
import { propositoDe } from "./proposito";

describe("propósito de la sesión", () => {
  it("sin purpose_codes el formulario se deshabilita", () => {
    for (const codes of [[], null, undefined, [""]]) {
      const p = propositoDe(codes);
      expect(p.deshabilitado).toBe(true);
      expect(p.inicial).toBeNull();
      expect(p.elegible).toBe(false);
    }
  });

  it("con uno lo usa sin selector", () => {
    const p = propositoDe(["SEJUVE-JUVENTUDES-2026"]);
    expect(p).toEqual({ codigos: ["SEJUVE-JUVENTUDES-2026"], inicial: "SEJUVE-JUVENTUDES-2026", deshabilitado: false, elegible: false });
  });

  it("con varios ofrece elegir y empieza por el primero", () => {
    const p = propositoDe(["A-1", "B-2", "A-1"]);
    expect(p.codigos).toEqual(["A-1", "B-2"]);
    expect(p.inicial).toBe("A-1");
    expect(p.elegible).toBe(true);
  });

  it("el operador demo de SEJUVE trae el programa de la config firmada", () => {
    expect(propositoDe(sesionDemo("operador", "sejuve").purpose_codes).inicial).toBe("SEJUVE-JUVENTUDES-2026");
  });
});
