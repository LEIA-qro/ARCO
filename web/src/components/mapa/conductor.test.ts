import { describe, expect, it } from "vitest";
import { SUELTO_ATRAS_MS, SUELTO_MS, crearConductor, instanteDe } from "./conductor";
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

  it("al soltar hacia atrás del sentido del scroll espera más que entre dos muescas", () => {
    const c = crearConductor(ANCLAS);
    // bajó hasta 1.3: el ancla más cercana (la pregunta) queda ATRÁS del sentido del scroll
    c.progreso(1.3, 0);
    let reloj = instanteDe(ANCLAS, 1.3);
    let ahora = 0;
    while (ahora < SUELTO_ATRAS_MS - 20) {
      ahora += 16;
      const r = c.paso(reloj, 0.016, ahora);
      expect(r).toBeGreaterThanOrEqual(reloj - 1e-9);
      reloj = r;
    }
    // pasado ese tiempo sí regresa al ancla
    for (let i = 0; i < 400; i++) reloj = c.paso(reloj, 0.016, (ahora += 16));
    expect(reloj).toBe(MOMENTOS.pregunta);
  });

  /** rueda de mouse: escalones de progreso cada `cada` ms; devuelve el reloj y su velocidad por cuadro */
  function muescas(n: number, cada: number, paso: number, cuadros = 300) {
    const c = crearConductor(ANCLAS);
    let reloj = c.inicio();
    let ahora = 0;
    let p = 0;
    const relojes: number[] = [];
    c.progreso(p, 0);
    for (let i = 0; i < cuadros; i++) {
      ahora += 1000 / 60;
      if (Math.floor(ahora / cada) > Math.floor((ahora - 1000 / 60) / cada) && p < n * paso - 1e-9) c.progreso((p += paso), ahora);
      reloj = c.paso(reloj, 1 / 60, ahora);
      relojes.push(reloj);
    }
    const vel = relojes.slice(1).map((r, i) => (r - relojes[i]) * 60);
    return { relojes, vel, c };
  }

  it("rueda lenta (una muesca cada 350 ms): el reloj nunca regresa entre muescas", () => {
    // 8 muescas de 100 px en una sección de ~1300 px: de la pregunta hacia el sí firmado
    const { relojes } = muescas(8, 350, 0.077, 8 * 21 + 20);
    for (let i = 1; i < relojes.length; i++) expect(relojes[i]).toBeGreaterThanOrEqual(relojes[i - 1] - 1e-9);
  });

  it("rueda: la velocidad del reloj nunca salta de un cuadro al siguiente (ni al soltar ni al volver)", () => {
    for (const cada of [60, 250, 350, 800]) {
      const { vel } = muescas(6, cada, 0.08, 500);
      expect(Math.abs(vel[0])).toBeLessThan(1);
      let max = 0;
      for (let i = 1; i < vel.length; i++) max = Math.max(max, Math.abs(vel[i] - vel[i - 1]));
      // el conductor anterior cambiaba de 3 a 13 s/s en un solo cuadro al volver a desplazar tras soltar
      expect(max, `muescas cada ${cada} ms`).toBeLessThan(1);
    }
  });

  it("retomar el scroll después de que el reloj regresó al ancla no da tirón", () => {
    const c = crearConductor(ANCLAS);
    c.progreso(2.4, 0);
    let reloj = instanteDe(ANCLAS, 2.4);
    let ahora = 0;
    // quieto: regresa hacia el sí firmado (a media caminata)
    while (ahora < SUELTO_ATRAS_MS + 600) reloj = c.paso(reloj, 1 / 60, (ahora += 1000 / 60));
    expect(c.velocidad).toBeLessThan(-0.5);
    // una muesca hacia abajo: el instante del scroll queda ~4 s adelante
    c.progreso(2.48, ahora);
    let v = c.velocidad;
    for (let i = 0; i < 60; i++) {
      reloj = c.paso(reloj, 1 / 60, (ahora += 1000 / 60));
      expect(Math.abs(c.velocidad - v)).toBeLessThan(1);
      v = c.velocidad;
    }
  });

  it("Fin (salto de todo el recorrido): llega sin pasarse ni regresar", () => {
    for (const eventos of [1, 30]) {
      // 1 evento: salto instantáneo; 30: el navegador anima el salto medio segundo
      const c = crearConductor(ANCLAS);
      let reloj = c.inicio();
      let ahora = 0;
      const rs: number[] = [];
      for (let i = 0; i < 600; i++) {
        ahora += 1000 / 60;
        if (i < eventos) c.progreso(4 * Math.min(1, (i + 1) / eventos), ahora);
        rs.push((reloj = c.paso(reloj, 1 / 60, ahora)));
      }
      for (let i = 1; i < rs.length; i++) expect(rs[i]).toBeGreaterThanOrEqual(rs[i - 1] - 1e-9);
      expect(Math.max(...rs)).toBeLessThanOrEqual(MOMENTOS.resumen + 1e-6);
      expect(rs.at(-1)).toBe(MOMENTOS.resumen);
    }
  });

  it("rueda: el reloj termina en el ancla de la sección donde quedó el scroll", () => {
    const { relojes, c } = muescas(6, 250, 0.08, 600);
    expect(c.seccion).toBe(0);
    expect(relojes.at(-1)).toBe(MOMENTOS.estado);
    const { relojes: r2, c: c2 } = muescas(8, 250, 0.08, 600);
    expect(c2.seccion).toBe(1);
    expect(r2.at(-1)).toBe(MOMENTOS.pregunta);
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
