import { describe, expect, it } from "vitest";
import { ordenarEquipo } from "./equipo-view";

describe("orden de Equipo", () => {
  it("bloqueadas primero, luego consultas de hoy, y el ref desempata", () => {
    const orden = ordenarEquipo([
      ["sejuve:op:b", { hoy: 9, denied: 0 }],
      ["sejuve:op:a", { hoy: 2, denied: 1 }],
      ["sejuve:op:d", { hoy: 5, denied: 0 }],
      ["sejuve:op:c", { hoy: 5, denied: 0 }],
    ]);
    expect(orden).toEqual(["sejuve:op:a", "sejuve:op:b", "sejuve:op:c", "sejuve:op:d"]);
  });
});
