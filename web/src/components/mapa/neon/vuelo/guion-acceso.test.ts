import { describe, expect, it } from "vitest";
import {
  arcosAcceso, faseAcceso, FA, instanteAcceso, LEYENDA_ACCESO, LEYENDA_SEJUVE_RECHAZO, lucesAcceso, MOMENTOS_ACCESO,
  PERIODO, prepararCamaraAcceso, pulsosAcceso, T_INTRO, T_QUIETO_ACCESO, tomaAcceso, tomasAcceso, VUELTA, VUELTAS,
} from "./guion-acceso";
import { colorDe, TINTAS_NEON } from "./escena-acceso";
import { PROTAGONISTAS } from "./guion-neon";
import { cima, VUELO } from "./partitura";
import { ids, type SedeVuelo } from "./sedes-vuelo";
import { MUESTRA_CONTORNO } from "../../camara";

const luz = (t: number, id: SedeVuelo) => lucesAcceso(t)[ids.indexOf(id)];
const area = { w: 1440 - 480, h: 900, seguro: { x0: 35, y0: 200, x1: 925, y1: 840 } };
const angosta = { w: 372, h: 1180, seguro: { x0: 24, y0: 170, x1: 348, y1: 1120 } };
const paso = 0.05;
const hasta = T_INTRO + PERIODO * 2;
const tiempos = Array.from({ length: Math.ceil(hasta / paso) }, (_, i) => i * paso);
const otras = ids.filter((id) => !PROTAGONISTAS.includes(id));

describe("guion de Acceso: el flujo real en bucle", () => {
  it("vuelta A: sí, sí, rechazo; vuelta B: Registro Civil firma un no", () => {
    expect(VUELTAS.map((v) => v.map((c) => [c.destino, c.respuesta]))).toEqual([
      [["registro_civil", "si"], ["cea", "si"], ["finanzas", "rechazo"]],
      [["registro_civil", "no"], ["cea", "si"], ["finanzas", "rechazo"]],
    ]);
    // las dos vueltas duran lo mismo y sus consultas salen en los mismos segundos
    expect(VUELTAS[1].map((c) => c.inicio)).toEqual(VUELTAS[0].map((c) => c.inicio));
    expect(instanteAcceso(T_INTRO + 0.1)).toMatchObject({ entrada: false, k: 0 });
    expect(instanteAcceso(T_INTRO + VUELTA + 0.1)).toMatchObject({ entrada: false, k: 1 });
    expect(instanteAcceso(T_INTRO + 2 * VUELTA + 0.1)).toMatchObject({ entrada: false, k: 2 });
  });

  it("las preguntas salen de SEJUVE y solo vuelve una respuesta firmada al preguntón", () => {
    for (const t of tiempos) {
      for (const a of arcosAcceso(t)) {
        if (a.tono === "pulso") expect(a.vuelo.desde).toBe("sejuve");
        else {
          expect(a.vuelo.hasta).toBe("sejuve");
          expect(a.vuelo.firma).toBe(true);
        }
      }
    }
  });

  it("el rechazo de Finanzas no tiene vuelta", () => {
    for (const v of VUELTAS) expect(v.find((c) => c.destino === "finanzas")!.vuelta).toBeNull();
    for (const t of tiempos) for (const a of arcosAcceso(t)) expect(a.vuelo.desde).not.toBe("finanzas");
  });

  it("ninguna de las otras 13 sedes manda ni recibe consultas", () => {
    expect(otras).toHaveLength(13);
    for (const t of tiempos) {
      for (const a of arcosAcceso(t)) {
        expect(PROTAGONISTAS).toContain(a.vuelo.desde);
        expect(PROTAGONISTAS).toContain(a.vuelo.hasta);
      }
      for (const id of otras) {
        const l = luz(t, id);
        expect(l.fuerza).toBe(0);
        expect(l.marca).toBeNull();
        expect(l.sub).toBeNull();
        expect(l.tenue).toBeGreaterThan(0.2);
        expect(l.tenue).toBeLessThan(0.6);
      }
      for (const p of pulsosAcceso(t)) expect(["sejuve", "finanzas"]).toContain(p.id);
    }
  });

  it("el no firmado se distingue del sí por palabra y forma, y no usa rojo", () => {
    const { si, no } = LEYENDA_ACCESO;
    expect(no.texto).not.toBe(si.texto);
    expect(no.marca.forma).not.toBe(si.marca.forma);
    expect(no.marca.tono).toBe("no");
    expect(colorDe("no", TINTAS_NEON)).not.toBe(colorDe("blocked", TINTAS_NEON));
    let vistoNo = false;
    for (const t of tiempos) {
      const m = instanteAcceso(t);
      if (m.entrada || m.k % 2 === 0) continue;
      for (const a of arcosAcceso(t)) {
        if (a.destino !== "registro_civil" || a.tono === "pulso") continue;
        vistoNo = true;
        expect(a.tono).toBe("no");
        expect(a.punteado).toBe(true);
        expect(a.vuelo.signo).not.toBe("bloqueo");
      }
      const rc = luz(t, "registro_civil");
      if (rc.marca) {
        expect(rc.marca.tono).not.toBe("blocked");
        expect(rc.sub?.tono).not.toBe("blocked");
      }
    }
    expect(vistoNo).toBe(true);
  });

  it("rojo solo por el rechazo de Finanzas, después de que la consulta llegó", () => {
    for (const t of tiempos) {
      const m = instanteAcceso(t);
      for (const l of lucesAcceso(t)) {
        const rojo = l.marca?.tono === "blocked" || l.sub?.tono === "blocked";
        if (!rojo) continue;
        expect(["finanzas", "sejuve"]).toContain(l.id);
        const fin = (m as { consultas: typeof VUELTAS[0]; u: number }).consultas.find((c) => c.destino === "finanzas")!;
        expect((m as { u: number }).u - fin.inicio).toBeGreaterThanOrEqual(FA.bajada);
      }
      for (const a of arcosAcceso(t)) if (a.vuelo.signo === "bloqueo") expect(a.vuelo.hasta).toBe("finanzas");
    }
  });

  it("el rechazo queda marcado en las dos bitácoras: SEJUVE y Finanzas", () => {
    const t = MOMENTOS_ACCESO.rechazo;
    expect(faseAcceso(t)).toBe("rechazo");
    expect(luz(t, "finanzas").sub?.texto).toBe(LEYENDA_ACCESO.rechazo.texto);
    expect(luz(t, "sejuve").sub?.texto).toBe(LEYENDA_SEJUVE_RECHAZO);
    expect(luz(t, "sejuve").marca?.tono).toBe("blocked");
    expect(new Set(pulsosAcceso(t).map((p) => p.id))).toEqual(new Set(["sejuve", "finanzas"]));
    // la de SEJUVE es breve: en el resumen ya no está; la de Finanzas sí
    expect(luz(MOMENTOS_ACCESO.resumen, "sejuve").marca).toBeNull();
    expect(luz(MOMENTOS_ACCESO.resumen, "finanzas").marca?.forma).toBe("raya");
  });

  it("cada momento se lee como debe", () => {
    expect(faseAcceso(MOMENTOS_ACCESO.estado)).toBe("estado");
    expect(faseAcceso(MOMENTOS_ACCESO.descenso)).toBe("descenso");
    expect(faseAcceso(MOMENTOS_ACCESO.pregunta)).toBe("pregunta");
    expect(faseAcceso(MOMENTOS_ACCESO.decision)).toBe("decision");
    expect(faseAcceso(MOMENTOS_ACCESO.si)).toBe("firmado-si");
    expect(faseAcceso(MOMENTOS_ACCESO.no)).toBe("firmado-no");
    expect(faseAcceso(MOMENTOS_ACCESO.llegadaFinanzas)).toBe("pregunta");
    expect(faseAcceso(MOMENTOS_ACCESO.resumen)).toBe("resumen");
    expect(luz(MOMENTOS_ACCESO.si, "sejuve").marca?.forma).toBe("visto");
    expect(luz(MOMENTOS_ACCESO.no, "sejuve").marca?.forma).toBe("anillo");
    expect(luz(MOMENTOS_ACCESO.no, "registro_civil").sub?.texto).toBe("NO · FIRMADO");
    expect(PROTAGONISTAS.map((id) => luz(T_QUIETO_ACCESO, id).marca?.forma ?? null)).toEqual([null, "visto", "visto", "raya"]);
  });

  it("bucle: a partir de la entrada, t y t + PERIODO dan el mismo estado", () => {
    for (let t = T_INTRO; t < T_INTRO + PERIODO; t += 0.37) {
      const redondear = (ls: ReturnType<typeof lucesAcceso>) => ls.map((l) => ({ ...l, fuerza: l.fuerza.toFixed(6), tenue: l.tenue.toFixed(6), realce: l.realce.toFixed(6) }));
      expect(redondear(lucesAcceso(t + PERIODO))).toEqual(redondear(lucesAcceso(t)));
      expect(arcosAcceso(t + PERIODO).map((a) => [a.vuelo.hasta, a.edad.toFixed(6)])).toEqual(arcosAcceso(t).map((a) => [a.vuelo.hasta, a.edad.toFixed(6)]));
      expect(faseAcceso(t + PERIODO)).toBe(faseAcceso(t));
    }
  });

  it("el empalme de una vuelta con la siguiente empieza limpio y sin saltos de luz", () => {
    for (const k of [1, 2, 3]) {
      const t = T_INTRO + k * VUELTA;
      const antes = lucesAcceso(t - 1e-3), despues = lucesAcceso(t + 1e-3);
      expect(arcosAcceso(t - 1e-3)).toEqual([]);
      for (let i = 0; i < ids.length; i++) {
        expect(Math.abs(antes[i].fuerza - despues[i].fuerza)).toBeLessThan(0.01);
        expect(antes[i].realce).toBeLessThan(0.01);
        expect(Math.abs(antes[i].tenue - despues[i].tenue)).toBeLessThan(0.01);
      }
    }
    // entrada → primera vuelta
    const a = lucesAcceso(T_INTRO - 1e-3), b = lucesAcceso(T_INTRO + 1e-3);
    for (let i = 0; i < ids.length; i++) expect(Math.abs(a[i].fuerza - b[i].fuerza)).toBeLessThan(0.01);
  });

  it("marcas y luces cambian de a poco (sin parpadeos)", () => {
    let prev = lucesAcceso(0);
    for (let t = 0.02; t < T_INTRO + PERIODO + 2; t += 0.02) {
      const l = lucesAcceso(t);
      for (let i = 0; i < ids.length; i++) {
        expect(Math.abs(l[i].fuerza - prev[i].fuerza)).toBeLessThan(0.15);
        // la marca que se ve (realce) no salta, salvo cuando cambia por otra en el mismo pin
        if (l[i].marca?.forma === prev[i].marca?.forma) expect(Math.abs(l[i].realce - prev[i].realce)).toBeLessThan(0.15);
      }
      prev = l;
    }
  });
});

describe("cámara de Acceso", () => {
  it("se mueve sin saltos en todo el bucle, también en la entrada y en los empalmes", () => {
    for (const a of [area, angosta]) {
      const tomas = tomasAcceso(a);
      let prev = tomaAcceso(tomas, 0);
      for (let t = 0.02; t < T_INTRO + PERIODO * 1.5; t += 0.02) {
        const k = tomaAcceso(tomas, t);
        expect(Math.abs(Math.log(k.distancia / prev.distancia))).toBeLessThan(0.04);
        expect(Math.hypot(k.foco.x - prev.foco.x, k.foco.y - prev.foco.y)).toBeLessThan(6);
        expect(Math.abs(k.inclinacion - prev.inclinacion)).toBeLessThan(1.2);
        expect(Math.abs(k.giro - prev.giro)).toBeLessThan(0.6);
        prev = k;
      }
    }
  });

  it("nunca se queda quieta más de un instante después de la entrada", () => {
    const tomas = tomasAcceso(area);
    let quietos = 0;
    for (let t = T_INTRO; t < T_INTRO + PERIODO; t += 0.1) {
      const a = tomaAcceso(tomas, t), b = tomaAcceso(tomas, t + 0.1);
      const mov = Math.abs(a.giro - b.giro) + Math.abs(a.inclinacion - b.inclinacion) + Math.hypot(a.foco.x - b.foco.x, a.foco.y - b.foco.y);
      quietos = mov < 1e-4 ? quietos + 1 : 0;
      expect(quietos).toBeLessThan(5);
    }
  });

  it("la toma se repite exacta con el bucle", () => {
    const tomas = tomasAcceso(area);
    for (let t = T_INTRO; t < T_INTRO + PERIODO; t += 1.3) {
      const a = tomaAcceso(tomas, t), b = tomaAcceso(tomas, t + PERIODO);
      expect(b.distancia).toBeCloseTo(a.distancia, 6);
      expect(b.giro).toBeCloseTo(a.giro, 6);
      expect(b.foco.x).toBeCloseTo(a.foco.x, 6);
    }
  });

  for (const [nombre, a] of [["ancha", area], ["angosta", angosta]] as const) {
    it(`encuadra lo que cuenta cada momento (${nombre})`, () => {
      const dentro = (t: number, puntos: { x: number; y: number; z: number }[]) => {
        const p = prepararCamaraAcceso(a)(t);
        return puntos.every((q) => {
          const b = p.p(q.x, q.y, q.z);
          return b.d > 0 && b.x >= a.seguro.x0 && b.x <= a.seguro.x1 && b.y >= a.seguro.y0 && b.y <= a.seguro.y1;
        });
      };
      expect(dentro(MOMENTOS_ACCESO.estado, MUESTRA_CONTORNO.map((q) => ({ ...q, z: 0 })))).toBe(true);
      expect(dentro(MOMENTOS_ACCESO.si, [cima("sejuve"), cima("registro_civil")])).toBe(true);
      expect(dentro(MOMENTOS_ACCESO.no, [cima("sejuve"), cima("registro_civil")])).toBe(true);
      expect(dentro(MOMENTOS_ACCESO.cea, [cima("sejuve"), cima("cea")])).toBe(true);
      expect(dentro(MOMENTOS_ACCESO.rechazo, [cima("sejuve"), cima("finanzas")])).toBe(true);
      expect(dentro(MOMENTOS_ACCESO.resumen, PROTAGONISTAS.map(cima))).toBe(true);
    });
  }

  it("el arco sigue el ritmo calmado: ninguna curva se dibuja en menos de un segundo", () => {
    for (const v of VUELTAS) for (const c of v) {
      expect(c.pregunta.duracion).toBeGreaterThanOrEqual(1);
      if (c.vuelta) expect(c.vuelta.duracion).toBeGreaterThan(0.6);
    }
    expect(VUELO.estela).toBeLessThan(1);
  });
});
