import { describe, expect, it } from "vitest";
import { CICLO, CLAVES, DUR, SOLICITUDES, T_QUIETO, opacidad, tramo } from "./guion";

describe("guion de la cámara", () => {
  it("las claves avanzan en el tiempo y cierran el ciclo en el estado", () => {
    for (let i = 1; i < CLAVES.length; i++) expect(CLAVES[i].t).toBeGreaterThan(CLAVES[i - 1].t);
    expect(CLAVES[0].e.tipo).toBe("estado");
    expect(CLAVES[CLAVES.length - 1]).toEqual({ t: CICLO, e: { tipo: "estado" } });
  });

  it("mismo guion: Registro Civil, CEA y luego Finanzas bloqueada, sin encimarse", () => {
    expect(SOLICITUDES.map((s) => [s.destino, s.bloqueada])).toEqual([
      ["registro_civil", false],
      ["cea", false],
      ["finanzas", true],
    ]);
    for (let i = 1; i < SOLICITUDES.length; i++) expect(SOLICITUDES[i].inicio).toBeGreaterThanOrEqual(SOLICITUDES[i - 1].inicio + DUR);
  });

  it("el instante quieto muestra las tres consultas completas", () => {
    for (const s of SOLICITUDES) expect(opacidad(T_QUIETO, s)).toBe(1);
    expect(tramo(T_QUIETO).a.tipo).toBe("zona");
  });

  it("el tramo es continuo y se repite cada ciclo", () => {
    expect(tramo(0.5)).toEqual(tramo(0.5 + CICLO));
    expect(tramo(CICLO - 0.01).b.tipo).toBe("estado");
  });
});
