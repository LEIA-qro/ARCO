import { describe, expect, it } from "vitest";
import { CAMINAR, DISPARO, checkpointDe, crearConductor, instanteDe } from "./conductor";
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

describe("conductor por scroll (checkpoints)", () => {
  /** corre `cuadros` a 60 fps; `mover(i, c)` puede cambiar el progreso en cada cuadro */
  function correr(c: ReturnType<typeof crearConductor>, reloj: number, cuadros: number, mover?: (i: number) => number | undefined) {
    const relojes: number[] = [];
    let ahora = 0;
    for (let i = 0; i < cuadros; i++) {
      ahora += 1000 / 60;
      const p = mover?.(i);
      if (p !== undefined) c.progreso(p, ahora);
      relojes.push((reloj = c.paso(reloj, 1 / 60, ahora)));
    }
    return relojes;
  }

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

  it("el checkpoint se dispara al cruzar el umbral, en los dos sentidos, y un salto largo va directo", () => {
    expect(checkpointDe(0, 0, DISPARO - 0.01, 5)).toBe(0);
    expect(checkpointDe(0, 0.3, DISPARO, 5)).toBe(1);
    // de regreso: hasta que la sección anterior vuelve a mandar
    expect(checkpointDe(1, 0.9, 1 - DISPARO + 0.01, 5)).toBe(1);
    expect(checkpointDe(1, 0.7, 1 - DISPARO, 5)).toBe(0);
    // sin moverse no cambia; fuera de rango se queda en los extremos
    expect(checkpointDe(2, 1.5, 1.5, 5)).toBe(2);
    expect(checkpointDe(0, 0, 9, 5)).toBe(4);
    expect(checkpointDe(4, 4, -3, 5)).toBe(0);
    // Fin: de 0 a 4 de un salto
    expect(checkpointDe(0, 0, 4, 5)).toBe(4);
  });

  it("el scroll no mueve el reloj: antes del disparo, por más que se desplace, el reloj no avanza", () => {
    const c = crearConductor(ANCLAS);
    const rs = correr(c, c.inicio(), 240, (i) => (DISPARO - 0.02) * Math.min(1, i / 60));
    expect(c.seccion).toBe(0);
    for (const r of rs) expect(r).toBe(MOMENTOS.estado);
  });

  it("al dispararse, la animación corre entera hasta el ancla aunque el scroll ya no se mueva", () => {
    const c = crearConductor(ANCLAS);
    // un solo evento de scroll que cruza el disparo, y nada más
    const rs = correr(c, c.inicio(), 600, (i) => (i === 0 ? DISPARO + 0.01 : undefined));
    expect(c.seccion).toBe(1);
    for (let i = 1; i < rs.length; i++) expect(rs[i]).toBeGreaterThanOrEqual(rs[i - 1] - 1e-9);
    expect(rs.at(-1)).toBe(MOMENTOS.pregunta);
  });

  it("la misma animación con rueda (muescas), trackpad (continuo) o un salto: no depende de cómo se desplace", () => {
    const llegar = (mover: (i: number) => number | undefined) => {
      const c = crearConductor(ANCLAS);
      const rs = correr(c, c.inicio(), 900, mover);
      const disparo = rs.findIndex((r) => r > MOMENTOS.estado);
      return { rs: rs.slice(disparo, disparo + 400), fin: rs.at(-1) };
    };
    // de la sección 0 a la 1: 13 muescas cada 150 ms, continuo en 1.5 s, o de un salto
    const rueda = llegar((i) => (i % 9 === 0 && i < 9 * 13 ? Math.min(1, ((i / 9 + 1) * 1) / 13) : undefined));
    const continuo = llegar((i) => (i < 90 ? (i + 1) / 90 : undefined));
    const salto = llegar((i) => (i === 0 ? 1 : undefined));
    for (const r of [rueda, continuo, salto]) expect(r.fin).toBe(MOMENTOS.pregunta);
    // desde el disparo, el reloj recorre exactamente lo mismo cuadro a cuadro
    for (let i = 0; i < 400; i++) {
      expect(rueda.rs[i]).toBeCloseTo(salto.rs[i], 9);
      expect(continuo.rs[i]).toBeCloseTo(salto.rs[i], 9);
    }
  });

  it("la velocidad del reloj nunca salta de un cuadro al siguiente, ni al cambiar de destino a media caminata", () => {
    const c = crearConductor(ANCLAS);
    // dispara la 1, a medio camino la 3 y luego de regreso la 0
    const rs = correr(c, c.inicio(), 1500, (i) => (i === 0 ? 1 : i === 60 ? 3 : i === 200 ? 0 : undefined));
    const vel = rs.slice(1).map((r, i) => (r - rs[i]) * 60);
    let max = 0;
    for (let i = 1; i < vel.length; i++) max = Math.max(max, Math.abs(vel[i] - vel[i - 1]));
    expect(max).toBeLessThan(1);
    expect(rs.at(-1)).toBe(MOMENTOS.estado);
  });

  it("cualquier tramo dura unos segundos: ni se arrastra ni pasa como relámpago", () => {
    const dura = (desde: number, hasta: number) => {
      const c = crearConductor(ANCLAS);
      c.progreso(desde, 0);
      const rs = correr(c, ANCLAS[desde], 3000, (i) => (i === 0 ? hasta : undefined));
      expect(rs.at(-1)).toBe(ANCLAS[hasta]);
      return rs.findIndex((r) => r === ANCLAS[hasta]) / 60;
    };
    for (const [a, b] of [[0, 1], [1, 2], [2, 3], [3, 4], [0, 4]] as const) {
      const s = dura(a, b);
      expect(s, `de ${a} a ${b}`).toBeGreaterThan(1);
      expect(s, `de ${a} a ${b}`).toBeLessThan(6);
    }
    // de regreso va más rápido que de ida
    expect(dura(4, 0)).toBeLessThan(dura(0, 4));
    expect(CAMINAR.atras).toBeGreaterThan(1);
  });

  it("Fin (salto de todo el recorrido): llega sin pasarse ni regresar", () => {
    for (const eventos of [1, 30]) {
      const c = crearConductor(ANCLAS);
      const rs = correr(c, c.inicio(), 900, (i) => (i < eventos ? 4 * Math.min(1, (i + 1) / eventos) : undefined));
      for (let i = 1; i < rs.length; i++) expect(rs[i]).toBeGreaterThanOrEqual(rs[i - 1] - 1e-9);
      expect(Math.max(...rs)).toBeLessThanOrEqual(MOMENTOS.resumen + 1e-6);
      expect(rs.at(-1)).toBe(MOMENTOS.resumen);
    }
  });

  it("avisa el cambio de checkpoint una vez por sección (movimiento reducido)", () => {
    const c = crearConductor(ANCLAS);
    const vistas: number[] = [];
    c.alCambiarSeccion((i) => vistas.push(i));
    for (let p = 0; p <= 4; p += 0.05) c.progreso(p, p * 1000);
    expect(vistas).toEqual([1, 2, 3, 4]);
    for (let p = 4; p >= 0; p -= 0.05) c.progreso(p, 0);
    expect(vistas).toEqual([1, 2, 3, 4, 3, 2, 1, 0]);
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
    // 6 s de scroll de arriba abajo y 9 s quieto, a 60 fps
    for (let i = 0; i < 900; i++) {
      ahora += 1000 / 60;
      if (i < 360) c.progreso((4 * i) / 359, ahora);
      const cb = pendiente as ((t: number) => void) | null;
      pendiente = null;
      cb?.(ahora);
    }
    motor.detener();
    expect(pintados).toBe(900);
    expect(fases.length).toBeLessThan(60);
    expect(motor.reloj).toBeCloseTo(MOMENTOS.resumen, 1);
  });
});
