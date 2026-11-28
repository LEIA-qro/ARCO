import { describe, expect, it, vi } from "vitest";
import { ELEGIDAS } from "../archivo";
import { escenaPorId } from "../registro";
import { MOMENTOS_PITCH } from "../tipos";
import { hashDe, minutos, planDe, posicionDelHash, PRESUPUESTO, siguientePosicion } from "./plan";
import { ANEXO, CORTES, corteTras, enAnexo, ESCENAS_PITCH, RECORRIDO, SECUENCIA } from "./secuencia";

// el mapa empaqueta Poppins con next/font/local, que solo existe dentro de Next
vi.mock("next/font/local", () => ({ default: () => ({ className: "", style: {}, variable: "" }) }));

describe("secuencia de la presentación", () => {
  it("cada id existe en el registro", () => {
    for (const id of SECUENCIA) expect(escenaPorId(id), `${id} no está en el registro`).toBeDefined();
    expect(ESCENAS_PITCH.map((e) => e.id)).toEqual([...SECUENCIA]);
  });

  it("una escena por momento, en el orden de los momentos", () => {
    const momentos = ESCENAS_PITCH.map((e) => e.momento);
    expect(new Set(momentos).size, "dos escenas del mismo momento").toBe(momentos.length);
    const orden = momentos.map((m) => MOMENTOS_PITCH.indexOf(m));
    expect(orden).toEqual([...orden].sort((a, b) => a - b));
  });

  it("abre con el gancho, cierra con el cierre y lleva todas las elegidas", () => {
    expect(ESCENAS_PITCH[0]?.momento).toBe("gancho");
    expect(ESCENAS_PITCH.at(-1)?.momento).toBe("cierre");
    for (const id of ELEGIDAS) expect(SECUENCIA, `${id} está elegida y no sale en la presentación`).toContain(id);
  });

  it("cada escena tiene una nota por beat (la vista de presentador las lee)", () => {
    for (const e of ESCENAS_PITCH) expect(e.notas?.length, `${e.id} sin notas`).toBe(e.beats.length);
  });

  it("la última espera de cada escena existe: el paso a la siguiente lo da el presentador", () => {
    for (const e of ESCENAS_PITCH) expect(e.beats.at(-1)?.hold, `${e.id}: su último beat no espera`).toBeGreaterThan(0);
  });

  it("cada corte une dos escenas vecinas de la secuencia", () => {
    for (const c of CORTES) {
      const [de, a] = c.split(">");
      expect(SECUENCIA.indexOf(a), `${c}: no son vecinas`).toBe(SECUENCIA.indexOf(de) + 1);
      expect(corteTras(SECUENCIA.indexOf(de))).toBe(true);
    }
    expect(corteTras(SECUENCIA.length - 1)).toBe(false);
  });
});

describe("anexo (después del cierre, fuera de los 3:00)", () => {
  it("va detrás del cierre, existe y no entra en la secuencia cronometrada", () => {
    expect(ANEXO.length).toBeGreaterThan(0);
    expect(RECORRIDO.map((e) => e.id)).toEqual([...SECUENCIA, ...ANEXO]);
    for (const id of ANEXO) {
      expect(escenaPorId(id), `${id} no está en el registro`).toBeDefined();
      expect(SECUENCIA, `${id} es anexo: no cuenta en el tiempo`).not.toContain(id);
      expect(ELEGIDAS.has(id), `${id} es anexo, no una elegida`).toBe(false);
    }
    expect(enAnexo(ESCENAS_PITCH.length - 1)).toBe(false);
    expect(enAnexo(ESCENAS_PITCH.length)).toBe(true);
    expect(corteTras(ESCENAS_PITCH.length - 1), "del cierre al anexo es con fundido").toBe(false);
  });

  it("cada pantalla del anexo trae su nota y espera al presentador", () => {
    for (const e of RECORRIDO.filter((_, k) => enAnexo(k))) {
      expect(e.notas?.length, `${e.id} sin notas`).toBe(e.beats.length);
      expect(e.beats.at(-1)?.hold, `${e.id}: su último beat no espera`).toBeGreaterThan(0);
    }
  });

  it("el plan no lo cuenta", () => {
    expect(planDe(ESCENAS_PITCH).tramos.map((t) => t.id)).toEqual([...SECUENCIA]);
    expect(siguientePosicion({ i: ESCENAS_PITCH.length - 1, beat: ESCENAS_PITCH.at(-1)!.beats.length - 1 }, RECORRIDO)).toEqual({ i: ESCENAS_PITCH.length, beat: 0 });
  });
});

describe("plan de tiempos", () => {
  const plan = planDe(ESCENAS_PITCH);

  it("corrida sola, la presentación cabe en los 3:00", () => {
    expect(plan.total).toBeGreaterThan(120);
    expect(plan.total).toBeLessThanOrEqual(PRESUPUESTO);
  });

  it("el reloj arranca con el primer clic del gancho: su tramo previo no cuenta", () => {
    expect(plan.previo).toBeGreaterThan(0);
    expect(plan.tramos[0].inicio).toBeCloseTo(-plan.previo);
    expect(plan.tramos[0].beats[1]).toBeCloseTo(0);
    for (let k = 1; k < plan.tramos.length; k++) expect(plan.tramos[k].inicio).toBeCloseTo(plan.tramos[k - 1].fin);
    expect(plan.tramos.at(-1)?.fin).toBeCloseTo(plan.total);
  });

  it("posición ↔ hash", () => {
    const e = ESCENAS_PITCH;
    expect(hashDe("consulta-g", 3)).toBe("#consulta-g/3");
    expect(posicionDelHash("#consulta-g/3", e)).toEqual({ i: SECUENCIA.indexOf("consulta-g"), beat: 3 });
    expect(posicionDelHash("#consulta-g", e)).toEqual({ i: SECUENCIA.indexOf("consulta-g"), beat: 0 });
    expect(posicionDelHash("#consulta-g/99", e)?.beat).toBe(e[SECUENCIA.indexOf("consulta-g")].beats.length - 1);
    expect(posicionDelHash("#no-existe/1", e)).toBeNull();
    expect(posicionDelHash("", e)).toBeNull();
  });

  it("la posición siguiente cruza de escena y se acaba al final", () => {
    const e = ESCENAS_PITCH;
    expect(siguientePosicion({ i: 0, beat: 0 }, e)).toEqual({ i: 0, beat: 1 });
    expect(siguientePosicion({ i: 0, beat: e[0].beats.length - 1 }, e)).toEqual({ i: 1, beat: 0 });
    expect(siguientePosicion({ i: e.length - 1, beat: e[e.length - 1].beats.length - 1 }, e)).toBeNull();
  });

  it("minutos", () => {
    expect(minutos(0)).toBe("0:00");
    expect(minutos(174.9)).toBe("2:54");
    expect(minutos(-1.4)).toBe("−0:01");
    expect(minutos(-0.4)).toBe("0:00");
  });
});
