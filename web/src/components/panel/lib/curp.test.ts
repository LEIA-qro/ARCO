import { describe, expect, it } from "vitest";
import { maskCurp } from "./curp";

describe("maskCurp", () => {
  it("deja solo el prefijo XX y los dos últimos", () => {
    expect(maskCurp("XXAA050312HQTRRS01")).toBe("XX····01");
  });
  it("no deja ver iniciales ni año de nacimiento", () => {
    const m = maskCurp("XXAA050312HQTRRS01");
    expect(m).not.toMatch(/AA|05|0503/);
  });
  it("sin prefijo sintético no muestra el inicio", () => {
    expect(maskCurp("PEGJ990101HQTRRN09")).toBe("····09");
  });
  it("con algo muy corto no muestra nada", () => {
    expect(maskCurp("XX")).toBe("····");
  });
});
