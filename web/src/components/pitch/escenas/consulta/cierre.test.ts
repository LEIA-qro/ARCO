import { describe, expect, it } from "vitest";
import { CIERRE, estadoCierre, tiempoCierre } from "./cierre";

describe("línea de tiempo del cierre de consulta-g", () => {
  it("el beat 7 no cuenta hasta que el 6 terminó", () => {
    expect(tiempoCierre(1.0, 0.9)).toBe(1.0);
    expect(tiempoCierre(2.59, 1.2)).toBeCloseTo(2.59);
    expect(tiempoCierre(CIERRE.dur6, 0)).toBe(CIERRE.dur6);
    expect(tiempoCierre(CIERRE.dur6, 0.7)).toBeCloseTo(CIERRE.dur6 + 0.7);
  });

  it("es monótona en los dos tiempos", () => {
    let previo = -1;
    for (let en6 = 0; en6 <= CIERRE.dur6 + 1e-9; en6 += 0.05) {
      const t = tiempoCierre(en6, 0);
      expect(t).toBeGreaterThanOrEqual(previo);
      previo = t;
    }
    for (let en7 = 0; en7 <= 1.2; en7 += 0.05) {
      const t = tiempoCierre(CIERRE.dur6, en7);
      expect(t).toBeGreaterThanOrEqual(previo);
      previo = t;
    }
  });

  it("el orden visible es siempre cerrada → desplegada → clic en el botón → formulario", () => {
    // todas las combinaciones que el motor puede dar, incluidas las de un clic adelantado (en7 > 0 con el 6 a medias)
    for (let en6 = 0; en6 <= CIERRE.dur6 + 1e-9; en6 += 0.1) {
      for (let en7 = 0; en7 <= 1.2 + 1e-9; en7 += 0.1) {
        const e = estadoCierre(tiempoCierre(Math.min(en6, CIERRE.dur6), en7));
        if (e.abre > 0) expect(e.clicTarjeta).toBe(true);
        if (e.clicDenunciar) expect(e.abre).toBe(1);
        if (e.formulario > 0 || e.lista < 1) {
          expect(e.abre).toBe(1);
          expect(e.clicDenunciar).toBe(true);
        }
      }
    }
  });

  it("empieza cerrada y termina en el formulario", () => {
    expect(estadoCierre(0)).toEqual({ abre: 0, clicTarjeta: false, clicDenunciar: false, lista: 1, formulario: 0 });
    const fin = estadoCierre(tiempoCierre(CIERRE.dur6, 1.2));
    expect(fin.formulario).toBe(1);
    expect(fin.lista).toBe(0);
  });

  it("la tarjeta abierta se ve antes del clic en el botón", () => {
    expect(CIERRE.dur6 - CIERRE.abierta).toBeGreaterThanOrEqual(0.4);
    expect(CIERRE.seVa[0]).toBeGreaterThan(CIERRE.denunciar);
  });
});
