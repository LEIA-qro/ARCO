import { describe, expect, it } from "vitest";
import { CICLO, DUR, F, MOMENTOS, RETIRO, SOLICITUDES, T_QUIETO } from "../../guion";
import { alturasGuion, arcosGuion, CONSULTAS, cercania, faseGuion, lucesGuion, marcasGuion, PROTAGONISTAS } from "./guion-neon";
import { ACERCAR_MAX, prepararCamaraGuion, tomaEn, tomasGuion } from "./camara-guion";
import { cima, VUELO } from "./partitura";
import { ids, type SedeVuelo } from "./sedes-vuelo";
import { MUESTRA_CONTORNO } from "../../camara";

const luz = (tc: number, id: SedeVuelo) => lucesGuion(tc)[ids.indexOf(id)];
const area = { w: 1366, h: 768, seguro: { x0: 60, y0: 110, x1: 1306, y1: 700 } };
const vertical = { w: 420, h: 860, seguro: { x0: 24, y0: 120, x1: 396, y1: 820 } };

describe("guion de consultas con la maqueta neon", () => {
  it("las mismas tres consultas: Registro Civil y CEA responden firmado, Finanzas rechaza sin responder", () => {
    expect(CONSULTAS.map((c) => [c.pregunta.desde, c.pregunta.hasta, c.pregunta.signo, c.respuesta?.signo ?? null])).toEqual([
      ["sejuve", "registro_civil", "", "firma"],
      ["sejuve", "cea", "", "firma"],
      ["sejuve", "finanzas", "bloqueo", null],
    ]);
    for (const c of CONSULTAS) {
      expect(c.pregunta.firma).toBe(false);
      expect(c.pregunta.inicio).toBe(c.s.inicio);
      if (c.respuesta) {
        expect(c.respuesta.firma).toBe(true);
        expect([c.respuesta.desde, c.respuesta.hasta]).toEqual([c.s.destino, "sejuve"]);
        expect(c.respuesta.inicio + c.respuesta.duracion).toBeCloseTo(c.s.inicio + F.fin);
      }
    }
  });

  it("MOMENTOS se leen igual que antes", () => {
    const enCurso = (tc: number) => arcosGuion(tc).map((a) => [a.vuelo.desde, a.vuelo.hasta, a.edad >= a.vuelo.duracion]);
    expect(enCurso(MOMENTOS.estado)).toEqual([]);
    // la pregunta ya llegó a Registro Civil y se está verificando
    expect(enCurso(MOMENTOS.pregunta)).toEqual([["sejuve", "registro_civil", true]]);
    expect(faseGuion(MOMENTOS.pregunta)).toBe("decision");
    // el sí firmado acaba de volver a SEJUVE y su traza verde se ve
    const firmado = arcosGuion(MOMENTOS.firmado).find((a) => a.vuelo.firma)!;
    expect([firmado.vuelo.desde, firmado.vuelo.hasta]).toEqual(["registro_civil", "sejuve"]);
    expect(firmado.edad).toBeGreaterThanOrEqual(firmado.vuelo.duracion);
    expect(firmado.edad).toBeLessThan(firmado.vuelo.duracion + firmado.sostener);
    expect(luz(MOMENTOS.firmado, "sejuve").signo).toBe("firma");
    // la consulta a Finanzas llegó y Finanzas la rechazó: el arco sigue entero, en rojo al final
    const bloqueo = arcosGuion(MOMENTOS.bloqueo);
    expect(bloqueo).toHaveLength(1);
    expect(bloqueo[0].vuelo.hasta).toBe("finanzas");
    expect(bloqueo[0].vuelo.signo).toBe("bloqueo");
    expect(bloqueo[0].edad).toBeGreaterThan(bloqueo[0].vuelo.duracion);
    expect(bloqueo[0].edad).toBeLessThan(bloqueo[0].vuelo.duracion + bloqueo[0].sostener);
    expect(luz(MOMENTOS.bloqueo, "finanzas").signo).toBe("bloqueo");
    expect(faseGuion(MOMENTOS.bloqueo)).toBe("bloqueo");
    // resumen: sin rutas, el resultado en cada pin
    expect(arcosGuion(MOMENTOS.resumen)).toEqual([]);
    expect(faseGuion(T_QUIETO)).toBe("resumen");
    expect(PROTAGONISTAS.map((id) => luz(T_QUIETO, id).signo)).toEqual(["", "firma", "firma", "bloqueo"]);
  });

  it("rojo solo en Finanzas y solo después de que la consulta llegó", () => {
    const fin = SOLICITUDES[2];
    for (let t = 0; t < CICLO; t += 0.05) {
      for (const id of ids) if (luz(t, id).signo === "bloqueo") expect(id).toBe("finanzas");
      if (luz(t, "finanzas").signo === "bloqueo") expect(t - fin.inicio).toBeGreaterThanOrEqual(F.bajada);
      for (const a of arcosGuion(t)) if (a.vuelo.signo === "bloqueo") expect(a.vuelo.hasta).toBe("finanzas");
    }
  });

  it("una sola consulta a la vez: la anterior ya se apagó cuando sale la siguiente", () => {
    for (let i = 1; i < SOLICITUDES.length; i++) {
      const t = SOLICITUDES[i].inicio + 1e-3;
      expect(arcosGuion(t).every((a) => a.vuelo.hasta === SOLICITUDES[i].destino)).toBe(true);
    }
    // y cada curva se apaga antes de que la consulta se retire
    for (const c of CONSULTAS) for (const a of arcosGuion(c.s.inicio + DUR + RETIRO - 1e-3)) {
      expect(a.edad).toBeLessThanOrEqual(a.vuelo.duracion + a.sostener + VUELO.estela);
    }
  });

  it("la ciudad está plana en el estado y levantada de cerca", () => {
    expect(cercania(MOMENTOS.estado)).toBe(0);
    expect([...alturasGuion(MOMENTOS.estado)].every((h) => h === 0)).toBe(true);
    for (const m of [MOMENTOS.pregunta, MOMENTOS.firmado, MOMENTOS.bloqueo, MOMENTOS.resumen]) {
      expect(cercania(m)).toBe(1);
      expect([...alturasGuion(m)].every((h) => h === 1)).toBe(true);
    }
  });

  it("determinista y cíclico: mismo instante, mismo estado", () => {
    for (const t of [0.3, MOMENTOS.pregunta, 12.2, MOMENTOS.bloqueo, 23.1]) {
      expect(lucesGuion(t)).toEqual(lucesGuion(t));
      expect(lucesGuion(t + CICLO)).toEqual(lucesGuion(t));
      expect(arcosGuion(t + CICLO).map((a) => a.edad)).toEqual(arcosGuion(t).map((a) => a.edad));
    }
  });

  it("las 13 sedes que no participan quedan presentes pero discretas", () => {
    for (const id of ids.filter((s) => !PROTAGONISTAS.includes(s))) {
      const l = luz(MOMENTOS.resumen, id);
      expect(l.tenue).toBeGreaterThan(0.2);
      expect(l.tenue).toBeLessThan(0.6);
      expect(l.fuerza).toBe(0);
    }
    for (const id of PROTAGONISTAS) expect(luz(MOMENTOS.resumen, id).tenue).toBe(1);
  });
});

describe("cámara del guion con la lente neon", () => {
  const dentro = (a: typeof area, tc: number, puntos: { x: number; y: number; z: number }[]) => {
    const p = prepararCamaraGuion(a)(tc);
    return puntos.every((q) => {
      const b = p.p(q.x, q.y, q.z);
      return b.d > 0 && b.x >= a.seguro.x0 && b.x <= a.seguro.x1 && b.y >= a.seguro.y0 && b.y <= a.seguro.y1;
    });
  };
  for (const [nombre, a] of [["horizontal", area], ["vertical", vertical]] as const) {
    it(`encuadra lo que cuenta cada momento (${nombre})`, () => {
      expect(dentro(a, MOMENTOS.estado, MUESTRA_CONTORNO.map((q) => ({ ...q, z: 0 })))).toBe(true);
      expect(dentro(a, MOMENTOS.pregunta, [cima("sejuve"), cima("registro_civil")])).toBe(true);
      expect(dentro(a, MOMENTOS.firmado, [cima("sejuve"), cima("registro_civil")])).toBe(true);
      expect(dentro(a, MOMENTOS.bloqueo, [cima("sejuve"), cima("finanzas")])).toBe(true);
      expect(dentro(a, MOMENTOS.resumen, PROTAGONISTAS.map(cima))).toBe(true);
    });
  }

  it("se mueve sin saltos a lo largo del ciclo", () => {
    const tomas = tomasGuion(area);
    let prev = tomaEn(tomas, 0);
    for (let t = 0.02; t < CICLO; t += 0.02) {
      const k = tomaEn(tomas, t);
      expect(Math.abs(Math.log(k.distancia / prev.distancia))).toBeLessThan(0.08);
      expect(Math.hypot(k.foco.x - prev.foco.x, k.foco.y - prev.foco.y)).toBeLessThan(12);
      expect(Math.abs(k.inclinacion - prev.inclinacion)).toBeLessThan(2);
      prev = k;
    }
  });

  it("plano general limpio: en el estado no hay pines ni rótulos y ya están completos en cada consulta", () => {
    expect(marcasGuion(MOMENTOS.estado, true)).toBe(0);
    for (const t of [MOMENTOS.pregunta, MOMENTOS.firmado, MOMENTOS.bloqueo, MOMENTOS.resumen]) expect(marcasGuion(t, true)).toBe(1);
    // aparecen sin saltos mientras la cámara baja
    let antes = 0;
    for (let t = MOMENTOS.estado; t <= MOMENTOS.pregunta; t += 0.05) {
      const v = marcasGuion(t, true);
      expect(v).toBeGreaterThanOrEqual(antes);
      expect(v - antes).toBeLessThan(0.2);
      antes = v;
    }
    // sin la opción (pitch), todo igual que siempre
    for (const t of [MOMENTOS.estado, MOMENTOS.firmado]) expect(marcasGuion(t, false)).toBe(1);
  });

  it("plano general más cerca: el estado crece, sigue dentro de la zona segura y las tomas de cerca no cambian", () => {
    for (const a of [area, { w: 1920, h: 1080, seguro: { x0: 902, y0: 88, x1: 1851, y1: 1052 } }]) {
      const base = tomasGuion(a), cerca = tomasGuion(a, ACERCAR_MAX);
      expect(cerca.estado.distancia).toBeCloseTo(base.estado.distancia / ACERCAR_MAX, 6);
      expect(cerca.zona).toEqual(base.zona);
      const l = prepararCamaraGuion(a, ACERCAR_MAX)(MOMENTOS.estado);
      for (const q of MUESTRA_CONTORNO) {
        const b = l.p(q.x, q.y, 0);
        expect(b.x).toBeGreaterThan(a.seguro.x0);
        expect(b.x).toBeLessThan(a.seguro.x1);
        expect(b.y).toBeGreaterThan(a.seguro.y0);
        expect(b.y).toBeLessThan(a.seguro.y1);
      }
      // pedir más que el tope no lo saca de la zona
      expect(tomasGuion(a, 3).estado.distancia).toBeCloseTo(cerca.estado.distancia, 6);
    }
  });
});
