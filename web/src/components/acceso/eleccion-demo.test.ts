import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { accionSelector, eleccionDemo, elegirDemo } from "./eleccion-demo";
import { ROLE_IDS } from "./roles";
import { SERVIDORES } from "./selector-rol";

describe("selector del Modo demo (#75)", () => {
  it("seleccionar no entra: clic, toque, flechas y 1–7 solo seleccionan", () => {
    for (const e of ["clic", "toque", "flecha", "numero"] as const) expect(accionSelector(e)).toBe("seleccionar");
  });

  it("entrar es explícito: botón, Enter o doble clic", () => {
    for (const e of ["boton", "enter", "dobleclic"] as const) expect(accionSelector(e)).toBe("entrar");
  });

  it("la fila no entra con un clic para ningún rol (no hay un onClick que llame a onEntrar)", () => {
    const src = readFileSync(join(__dirname, "selector-rol.tsx"), "utf8");
    expect(src).not.toMatch(/onClick=\{[^}]*onEntrar/);
    expect(src).not.toMatch(/e\.detail/);
  });

  it("el selector es de servidores públicos: los 7 roles de la matriz que no son el ciudadano, en su orden", () => {
    expect(SERVIDORES).toEqual(ROLE_IDS.filter((r) => r !== "ciudadano"));
    expect(SERVIDORES).toHaveLength(7);
  });

  it("los roles con elección adicional entran con la elección vigente", () => {
    expect(eleccionDemo("dpo").dependencia).not.toBeNull();
    elegirDemo("dpo", { dependencia: "cea" });
    expect(eleccionDemo("dpo").dependencia).toBe("cea");
    expect(eleccionDemo("firmante").firmante).toBe("sti");
    elegirDemo("firmante", { firmante: "dpo_cea" });
    expect(eleccionDemo("firmante").firmante).toBe("dpo_cea");
  });
});
