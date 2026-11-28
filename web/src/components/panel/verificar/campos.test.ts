import { describe, expect, it } from "vitest";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { validar } from "./campos";
import { MemoriaCurp } from "./memoria-curp";

const FOLIO = "SEJ-2026-3f9a1c7e5b2d";
const CURP = MOCK_APPLICANTS.elegible.curp;

describe("validación de Verificar", () => {
  it("una CURP vacía pide escribirla; una mal escrita es error de formato", () => {
    expect(validar({ folio: FOLIO, curp: "", cuenta: "" }).curp).toBe("Escribe la CURP.");
    expect(validar({ folio: FOLIO, curp: "XXAA0503", cuenta: "" }).curp).toMatch(/formato válido/);
  });

  it("una CURP de más de 18 se rechaza con su largo, no se recorta", () => {
    expect(validar({ folio: FOLIO, curp: `${CURP}9`, cuenta: "" }).curp).toBe("La CURP lleva 18 caracteres y esta tiene 19. Revisa que no sobre ninguno.");
  });

  it("folio y cuenta mal escritos se señalan; los datos completos pasan", () => {
    const e = validar({ folio: "SEJ-26-123", curp: CURP, cuenta: "12" });
    expect(Object.keys(e)).toEqual(["folio", "cuenta"]);
    expect(validar({ folio: FOLIO, curp: CURP, cuenta: "" })).toEqual({});
  });
});

describe("CURP del trámite en curso (memoria)", () => {
  it("con el campo vacío, Reintentar y «Agrégala y verifica» usan la del trámite", () => {
    const m = new MemoriaCurp();
    m.guardar(CURP, FOLIO);
    expect(m.retenida).toBe(true);
    expect(m.paraEnviar("")).toBe(CURP);
    expect(validar({ folio: FOLIO, curp: m.paraEnviar(""), cuenta: "100200300" })).toEqual({});
  });

  it("la CURP escrita gana a la guardada", () => {
    const m = new MemoriaCurp();
    m.guardar(CURP, FOLIO);
    expect(m.paraEnviar(MOCK_APPLICANTS.fueraDeRango.curp)).toBe(MOCK_APPLICANTS.fueraDeRango.curp);
  });

  it("se olvida al cambiar de folio y con Nuevo trámite; el mismo folio la conserva", () => {
    const m = new MemoriaCurp();
    m.guardar(CURP, FOLIO);
    m.folioCambio(FOLIO);
    expect(m.retenida).toBe(true);
    m.folioCambio("SEJ-2026-aaaaaaaaaaaa");
    expect(m.retenida).toBe(false);
    expect(m.paraEnviar("")).toBe("");
    m.guardar(CURP, FOLIO);
    m.borrar();
    expect(m.paraEnviar("")).toBe("");
  });

  it("no se filtra al serializar (no hay nada que guardar en sessionStorage)", () => {
    const m = new MemoriaCurp();
    m.guardar(CURP, FOLIO);
    expect(JSON.stringify(m)).not.toContain(CURP);
  });
});
