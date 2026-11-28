/**
 * Curvas de los tokens de `lib/motion.ts` como funciones puras 0..1 → 0..1 (sin motion ni DOM), para
 * que el reloj del pitch sea determinista y se pueda probar.
 */
import { ease } from "@/lib/motion";
import type { Curva } from "../tipos";

/** cubic-bezier(x1, y1, x2, y2) resuelto por Newton + bisección */
export function bezier(x1: number, y1: number, x2: number, y2: number): (x: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const X = (s: number) => ((ax * s + bx) * s + cx) * s;
  const Y = (s: number) => ((ay * s + by) * s + cy) * s;
  const dX = (s: number) => (3 * ax * s + 2 * bx) * s + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let s = x;
    for (let i = 0; i < 8; i++) {
      const e = X(s) - x;
      if (Math.abs(e) < 1e-6) return Y(s);
      const d = dX(s);
      if (Math.abs(d) < 1e-6) break;
      s -= e / d;
    }
    let lo = 0;
    let hi = 1;
    s = x;
    for (let i = 0; i < 30; i++) {
      const v = X(s);
      if (Math.abs(v - x) < 1e-6) break;
      if (v < x) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
    return Y(s);
  };
}

const b = (c: readonly number[]) => bezier(c[0], c[1], c[2], c[3]);

export const CURVAS: Record<Curva, (x: number) => number> = {
  out: b(ease.out),
  inOut: b(ease.inOut),
  in: b(ease.in),
  lineal: (x) => Math.min(1, Math.max(0, x)),
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** interpola entre a y b */
export const mezcla = (a: number, b: number, s: number) => a + (b - a) * s;
