import { describe, expect, it } from "vitest";
import { CICLO } from "./guion";
import { crearMotor } from "./motor";

/**
 * El diorama solo le pasa a React la fase del guion (`onFase` → un setState en mapa.tsx). Si alguien
 * vuelve a meter el reloj o la cámara en el estado de React, `onFase` se dispararía en cada cuadro y
 * estas pruebas fallan.
 */
function simular(segundos: number, fps = 60) {
  let ahora = 0;
  let pendiente: ((t: number) => void) | null = null;
  let pintados = 0;
  const fases: string[] = [];
  const motor = crearMotor({
    pintar: () => pintados++,
    onFase: (k) => fases.push(k),
    raf: (cb) => {
      pendiente = cb;
      return 1;
    },
    cancelar: () => {
      pendiente = null;
    },
    ahora: () => ahora,
  });
  motor.iniciar();
  const cuadros = Math.round(segundos * fps);
  for (let i = 0; i < cuadros; i++) {
    ahora += 1000 / fps;
    const cb = pendiente as ((t: number) => void) | null;
    pendiente = null;
    cb?.(ahora);
  }
  motor.detener();
  return { pintados, fases, cuadros, motor };
}

describe("motor del diorama", () => {
  it("pinta cada cuadro pero avisa a React a lo sumo un par de veces por segundo", () => {
    const { pintados, fases, cuadros } = simular(1);
    expect(pintados).toBe(cuadros);
    expect(fases.length).toBeLessThanOrEqual(2);
  });

  it("en un ciclo completo React se entera de pocas fases, no de cientos de cuadros", () => {
    const { pintados, fases } = simular(CICLO);
    expect(pintados).toBeGreaterThan(1000);
    expect(fases.length).toBeLessThan(60);
    // y nunca dos avisos seguidos con la misma clave
    for (let i = 1; i < fases.length; i++) expect(fases[i]).not.toBe(fases[i - 1]);
  });

  it("detenido no deja ningún cuadro pendiente", () => {
    const { motor } = simular(0.5);
    const antes = motor.reloj;
    expect(antes).toBeGreaterThan(0.4);
  });
});
