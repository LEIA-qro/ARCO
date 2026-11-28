import { describe, expect, it } from "vitest";
import { FOLIO_RE } from "@/lib/arco/types";
import { normalizarFolio } from "./folio";

describe("normalizarFolio", () => {
  it("acepta el folio en minúsculas o mayúsculas y lo deja en la forma del contrato", () => {
    for (const v of ["sej-2026-3f9a1c7e5b2d", "SEJ-2026-3F9A1C7E5B2D", " Sej-2026-3f9A1c7e5b2d "]) {
      expect(normalizarFolio(v)).toBe("SEJ-2026-3f9a1c7e5b2d");
      expect(FOLIO_RE.test(normalizarFolio(v))).toBe(true);
    }
  });
  it("a medio escribir no estorba", () => {
    expect(normalizarFolio("se")).toBe("SE");
    expect(normalizarFolio("sej-20")).toBe("SEJ-20");
    expect(normalizarFolio("sej-2026-3F")).toBe("SEJ-2026-3f");
  });
  it("no vuelve válido lo que no lo es", () => {
    expect(FOLIO_RE.test(normalizarFolio("sej-2026-zzzzzzzzzzzz"))).toBe(false);
    expect(normalizarFolio("SEJ-2026-3f9a1c7e5b2d-de-mas")).toHaveLength(21);
  });
});
