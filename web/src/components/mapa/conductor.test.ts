import { describe, expect, it } from "vitest";
import { SUELTO_MS, crearConductor, instanteDe } from "./conductor";
import { CICLO, MOMENTOS, SOLICITUDES, opacidad, tramo } from "./guion";
import { crearMotor } from "./motor";
import { progresoDe } from "./scroll";

const ANCLAS = [MOMENTOS.estado, MOMENTOS.pregunta, MOMENTOS.firmado, MOMENTOS.bloqueo, MOMENTOS.resumen];

describe("momentos del guion", () => {
  it("van en orden dentro de un ciclo y cada uno muestra lo que dice", () => {
    for (let i = 1; i < ANCLAS.length; i++) expect(ANCLAS[i]).toBeGreaterThan(ANCLAS[i - 1]);
    expect(ANCLAS[ANCLAS.length - 1]).toBeLessThan(CICLO);
    expect(tramo(MOMENTOS.estado).a.tipo).toBe("estado");
    const [rc, , fin] = SOLICITUDES;
    // pregunta y firmado: la consulta a Registro Civil está en pantalla
    expect(opacidad(MOMENTOS.pregunta, rc)).toBe(1);
    expect(opacidad(MOMENTOS.firmado, rc)).toBe(1);
    // bloqueo: la de Finanzas
    expect(opacidad(MOMENTOS.bloqueo, fin)).toBe(1);
    expect(tramo(MOMENTOS.resumen).a.tipo).toBe("zona");
  });
});

describe("conductor por scroll", () => {
  it("interpola entre anclas y se queda en los extremos", () => {
    expect(instanteDe(ANCLAS, 0)).toBe(ANCLAS[0]);
    expect(instanteDe(ANCLAS, 1.5)).toBeCloseTo((ANCLAS[1] + ANCLAS[2]) / 2);
    expect(instanteDe(ANCLAS, 9)).toBe(ANCLAS[4]);
    expect(instanteDe(ANCLAS, -1)).toBe(ANCLAS[0]);
  });

  it("del scroll al progreso: lineal entre los centros de las secciones", () => {
    const centros = [0, 1000, 2000, 3000, 4000];
    expect(progresoDe(centros, 0)).toBe(0);
    expect(progresoDe(centros, 1500)).toBeCloseTo(1.5);
    expect(progresoDe(centros, 9999)).toBe(4);
  });

  it("mientras se desplaza sigue al scroll; al soltar resuelve el momento de la sección más cercana", () => {
    const c = crearConductor(ANCLAS);
    let reloj = c.inicio();
    let ahora = 0;
    // desplaza hasta 1.4 (entre la pregunta y el sí firmado, más cerca de la pregunta)
    for (let i = 0; i < 60; i++) {
      ahora += 16;
      c.progreso((1.4 * i) / 59, ahora);
      reloj = c.paso(reloj, 0.016, ahora);
    }
    expect(Math.abs(reloj - instanteDe(ANCLAS, 1.4))).toBeLessThan(1.2);
    // suelta: en unos segundos llega al ancla de la pregunta y ahí se queda
    for (let i = 0; i < 400; i++) {
      ahora += 16;
      reloj = c.paso(reloj, 0.016, ahora);
    }
    expect(ahora - 0).toBeGreaterThan(SUELTO_MS);
    expect(c.seccion).toBe(1);
    expect(reloj).toBe(MOMENTOS.pregunta);
  });

  it("al soltar no salta: avanza a velocidad acotada", () => {
    const c = crearConductor(ANCLAS);
    c.progreso(3, 0);
    const r = c.paso(MOMENTOS.estado, 0.016, 1000);
    expect(r - MOMENTOS.estado).toBeLessThanOrEqual(5 * 0.016 + 1e-9);
  });

  it("avisa el cambio de sección una vez (movimiento reducido)", () => {
    const c = crearConductor(ANCLAS);
    const vistas: number[] = [];
    c.alCambiarSeccion((i) => vistas.push(i));
    for (let p = 0; p <= 4; p += 0.05) c.progreso(p, p * 1000);
    expect(vistas).toEqual([1, 2, 3, 4]);
  });

  it("con el motor: un recorrido de scroll completo avisa a React pocas fases, nunca por cuadro", () => {
    const c = crearConductor(ANCLAS);
    let ahora = 0;
    let pendiente: ((t: number) => void) | null = null;
    let pintados = 0;
    const fases: string[] = [];
    const motor = crearMotor({
      pintar: () => pintados++,
      onFase: (k) => fases.push(k),
      raf: (cb) => ((pendiente = cb), 1),
      cancelar: () => (pendiente = null),
      ahora: () => ahora,
      conductor: c,
    });
    motor.iniciar();
    // 6 s de scroll de arriba abajo y 4 s quieto, a 60 fps
    for (let i = 0; i < 600; i++) {
      ahora += 1000 / 60;
      if (i < 360) c.progreso((4 * i) / 359, ahora);
      const cb = pendiente as ((t: number) => void) | null;
      pendiente = null;
      cb?.(ahora);
    }
    motor.detener();
    expect(pintados).toBe(600);
    expect(fases.length).toBeLessThan(60);
    expect(motor.reloj).toBeCloseTo(MOMENTOS.resumen, 1);
  });
});
