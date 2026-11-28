import { describe, expect, it } from "vitest";
import { scenarioEvents, seededRandom } from "@/lib/arco/mock";
import { sinRespuestaDe } from "./source";

const permitida = () => scenarioEvents("permitida", seededRandom(7), 1_795_820_000);

describe("tráfico de fondo con un custodio callado (escena CEA no responde)", () => {
  it("sin custodios callados no cambia nada", () => {
    const evs = permitida();
    expect(sinRespuestaDe(evs, [])).toEqual(evs);
  });

  it("SEJUVE pregunta a CEA, pero ni CEA ni la respuesta aparecen", () => {
    const out = sinRespuestaDe(permitida(), ["cea"]);
    expect(out.some((e) => e.node === "cea")).toBe(false);
    expect(out.filter((e) => e.node === "sejuve" && e.peer === "cea").map((e) => e.kind)).toEqual(["query_out"]);
  });

  it("Registro Civil sigue contestando igual", () => {
    const evs = permitida();
    const rc = (l: typeof evs) => l.filter((e) => e.node === "registro_civil" || e.peer === "registro_civil");
    expect(rc(sinRespuestaDe(evs, ["cea"]))).toEqual(rc(evs));
    expect(sinRespuestaDe(evs, ["cea"]).some((e) => e.kind === "verify")).toBe(true);
  });

  it("un ataque a Finanzas no cambia si el callado es CEA", () => {
    const evs = scenarioEvents("ataque", seededRandom(3), 1_795_820_000);
    expect(sinRespuestaDe(evs, ["cea"])).toEqual(evs);
  });
});
