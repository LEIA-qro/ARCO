import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import type { Beat } from "../tipos";
import { crearReloj, finDeBeat, lineaDeTiempo, type OpcionesReloj } from "./reloj";

const BEATS: Beat[] = [{ dur: 1, hold: 0.5 }, { dur: 2 }, { dur: 1, delay: 0.5, hold: 1 }, { dur: 1 }];

function reloj(extra: Partial<OpcionesReloj> = {}) {
  const beats: number[] = [];
  const r = crearReloj({
    beats: BEATS,
    raf: () => 0,
    cancelar: () => {},
    ahora: () => 0,
    pared: () => 1_700_000_000_000,
    alCambiarBeat: (b) => beats.push(b),
    ...extra,
  });
  return { r, beats };
}

const correr = (r: ReturnType<typeof crearReloj>, s: number, fps = 60) => {
  for (let i = 0; i < Math.round(s * fps); i++) r.paso(1 / fps);
};

describe("reloj del pitch", () => {
  it("no importa React ni toca el DOM: el cuadro a cuadro vive fuera de React", () => {
    const src = readFileSync(join(__dirname, "reloj.ts"), "utf8");
    expect(src).not.toMatch(/from ["']react["']/);
    expect(src).not.toMatch(/\b(document|window)\.|requestAnimationFrame\(/);
  });

  it("avisa a React solo al cambiar de beat, nunca por cuadro", () => {
    const { r, beats } = reloj();
    let cuadros = 0;
    r.suscribir(() => cuadros++);
    correr(r, 10);
    // 600 cuadros, pero React solo supo de cero cambios: el beat 0 espera al presentador
    expect(cuadros).toBeGreaterThan(590);
    expect(beats).toEqual([]);
    r.avanzar(); // 0 → 1, y 1 encadena 2 al terminar (sin hold)
    correr(r, 5);
    expect(beats).toEqual([1, 2]);
    r.avanzar();
    correr(r, 5);
    expect(beats).toEqual([1, 2, 3]);
  });

  it("p sube con dur, respeta delay y encadena beats sin hold", () => {
    const { r } = reloj();
    correr(r, 0.5);
    expect(r.cuadro.p(0)).toBeCloseTo(0.5, 1);
    correr(r, 1);
    expect(r.cuadro.p(0)).toBe(1);
    expect(r.beat).toBe(0); // hold: espera al presentador
    r.avanzar();
    correr(r, 1);
    expect(r.cuadro.p(1)).toBeCloseTo(0.5, 1);
    correr(r, 1.05);
    expect(r.beat).toBe(2);
    correr(r, 0.4);
    expect(r.cuadro.p(2)).toBe(0); // delay 0.5
    correr(r, 0.6);
    expect(r.cuadro.p(2)).toBeGreaterThan(0);
  });

  it("al ir atrás se revierte solo hasta el punto de espera anterior", () => {
    const { r } = reloj();
    r.avanzar();
    correr(r, 5);
    expect(r.beat).toBe(2);
    r.retroceder(); // 1 no tiene hold → vuelve a 0
    expect(r.beat).toBe(0);
    correr(r, 3);
    expect(r.cuadro.p(1)).toBe(0);
    expect(r.cuadro.p(2)).toBe(0);
    expect(r.cuadro.p(0)).toBe(1);
  });

  it("congelado en t dibuja el mismo cuadro que corriendo en auto hasta t", () => {
    const linea = lineaDeTiempo(BEATS);
    expect(linea).toEqual([0, 1.5, 3.5, 6, 7]);
    for (const t of [0.3, 1.2, 2.5, 4.2, 5.5, 6.6]) {
      const vivo = reloj({ auto: true }).r;
      correr(vivo, t, 240);
      const fijo = reloj({ congelarEn: t }).r;
      expect(fijo.beat, `beat en ${t}`).toBe(vivo.beat);
      for (let i = 0; i < BEATS.length; i++) expect(fijo.cuadro.p(i), `p(${i}) en ${t}`).toBeCloseTo(vivo.cuadro.p(i), 1);
    }
  });

  it("congelado es determinista y no pide cuadros", () => {
    let pedidos = 0;
    const a = reloj({ congelarEn: 4.2, raf: () => ++pedidos }).r;
    const b = reloj({ congelarEn: 4.2 }).r;
    a.iniciar();
    expect(pedidos).toBe(0);
    expect(a.cuadro.rampa(2, 0, 1)).toBe(b.cuadro.rampa(2, 0, 1));
    expect(a.cuadro.ahora).toBe(b.cuadro.ahora);
    expect(a.cuadro.desde(1)).toBeCloseTo(4.2 - 1.5);
  });

  it("congelado, las flechas saltan al final de cada beat", () => {
    const { r, beats } = reloj({ congelarEn: 0 });
    r.avanzar();
    expect(r.beat).toBe(1);
    expect(r.cuadro.t).toBeCloseTo(finDeBeat(BEATS, 1));
    expect(r.cuadro.p(1)).toBe(1);
    expect(beats).toEqual([1]);
  });

  it("movimiento reducido: el beat salta a 1 en cuanto empieza", () => {
    const { r } = reloj({ reducido: true });
    r.paso(0.016);
    expect(r.cuadro.p(0)).toBe(1);
    expect(r.cuadro.p(1)).toBe(0);
  });

  it("?beat=N arranca en N con los anteriores completos y desde() coherente", () => {
    const { r } = reloj({ beat: 2 });
    expect(r.beat).toBe(2);
    expect(r.cuadro.p(1)).toBe(1);
    expect(r.cuadro.p(2)).toBe(0);
    expect(r.cuadro.desde(1)).toBeCloseTo(2);
  });

  it("un suscriptor que lanza no detiene el bucle ni tapa a los demás", () => {
    let pedido: ((ms: number) => void) | null = null;
    const { r } = reloj({ raf: (cb) => ((pedido = cb), 1) });
    const errores = vi.spyOn(console, "error").mockImplementation(() => {});
    let vistos = 0;
    r.suscribir(() => {
      throw new Error("rota");
    });
    r.suscribir(() => vistos++);
    r.iniciar();
    for (let k = 1; k <= 5; k++) (pedido as unknown as (ms: number) => void)(k * 16);
    expect(vistos).toBeGreaterThanOrEqual(6);
    expect(r.avanzar()).toBe(true);
    // se registra una sola vez, no 60 por segundo
    expect(errores).toHaveBeenCalledTimes(1);
    errores.mockRestore();
  });

  it("con la pestaña oculta (sin cuadros) se pone al día con el reloj: los beats encadenados entran", () => {
    let ms = 0;
    const { r, beats } = reloj({ raf: () => 1, ahora: () => ms });
    r.iniciar();
    r.avanzar(); // 0 → 1 (dur 2, sin hold: encadena 2)
    ms += 3000; // 3 s sin un solo cuadro
    r.alcanzar();
    expect(beats).toEqual([1, 2]);
    expect(r.cuadro.p(1)).toBe(1);
  });
});
