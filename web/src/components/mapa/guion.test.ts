import { describe, expect, it } from "vitest";
import { CICLO, CLAVES, DUR, SOLICITUDES, T_QUIETO, foco, opacidad, tramo } from "./guion";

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

  it("el instante quieto es el resumen: las tres consultas ya ocurrieron y no queda ninguna ruta", () => {
    for (const s of SOLICITUDES) {
      expect(T_QUIETO).toBeGreaterThan(s.inicio + DUR);
      expect(opacidad(T_QUIETO, s)).toBe(0);
    }
    expect(tramo(T_QUIETO).a.tipo).toBe("zona");
    expect(foco(T_QUIETO).k).toBe(0);
  });

  it("una sola cosa a la vez: la ruta anterior ya se retiró cuando sale la siguiente", () => {
    for (let i = 1; i < SOLICITUDES.length; i++) expect(opacidad(SOLICITUDES[i].inicio, SOLICITUDES[i - 1])).toBe(0);
  });

  it("nunca más de 2.5 s con la cámara quieta", () => {
    for (let i = 0; i < CLAVES.length - 1; i++) {
      const [a, b] = [CLAVES[i], CLAVES[i + 1]];
      if (JSON.stringify(a.e) === JSON.stringify(b.e)) expect(b.t - a.t).toBeLessThanOrEqual(2.5);
    }
  });

  it("el tramo es continuo y se repite cada ciclo", () => {
    expect(tramo(0.5)).toEqual(tramo(0.5 + CICLO));
    expect(tramo(CICLO - 0.01).b.tipo).toBe("estado");
  });
});
