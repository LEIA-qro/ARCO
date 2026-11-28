/**
 * Rótulos sin choques. Cada rótulo (sigla y, si aplica, una segunda línea de estado) prueba sus lados
 * preferidos, luego diagonales, luego más separado, con desplazamientos verticales. Primero evita también
 * los arcos; si no hay puesto así, se conforma con no chocar con rótulos ni marcas. Si no cabe en
 * ninguno, no se dibuja: nunca se encima.
 */
import type { Vec } from "./escena";
import type { Lado } from "./sedes";

export interface Caja {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
export const choca = (a: Caja, b: Caja) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
export const cajaDe = (q: Vec, r: number): Caja => ({ x0: q.x - r, y0: q.y - r, x1: q.x + r, y1: q.y + r });

export interface Rotulo {
  id: string;
  texto: string;
  /** px */
  f: number;
  /** ancho por em aproximado de la fuente (conservador) */
  em: number;
  ancla: Vec;
  /** separación desde el ancla */
  r: number;
  lados: readonly Lado[];
  /** segunda línea (estado), debajo de la sigla */
  sub?: { texto: string; f: number; em: number };
}

export interface Colocado {
  id: string;
  x: number;
  y: number;
  anchor: "start" | "end" | "middle";
}

type Puesto = Lado | "arriba-der" | "arriba-izq" | "abajo-der" | "abajo-izq";
const DIAGONALES: readonly Puesto[] = ["arriba-der", "abajo-der", "arriba-izq", "abajo-izq"];

/** caja (de las dos líneas) y punto de anclaje de la primera línea */
function puesto(r: Rotulo, p: Puesto, sep: number, ancho: number, alto: number, dy: number): { caja: Caja; c: Colocado } {
  const x = r.ancla.x;
  const y = r.ancla.y + dy;
  const f = r.f;
  const d = sep * 0.72;
  const extra = alto - f;
  switch (p) {
    case "der":
      return { caja: { x0: x + sep, x1: x + sep + ancho, y0: y - f * 0.55, y1: y + f * 0.45 + extra }, c: { id: r.id, x: x + sep, y: y + f * 0.36, anchor: "start" } };
    case "izq":
      return { caja: { x0: x - sep - ancho, x1: x - sep, y0: y - f * 0.55, y1: y + f * 0.45 + extra }, c: { id: r.id, x: x - sep, y: y + f * 0.36, anchor: "end" } };
    case "arriba":
      return { caja: { x0: x - ancho / 2, x1: x + ancho / 2, y0: y - sep - alto + 2, y1: y - sep + 2 }, c: { id: r.id, x, y: y - sep - extra, anchor: "middle" } };
    case "abajo":
      return { caja: { x0: x - ancho / 2, x1: x + ancho / 2, y0: y + sep - 2, y1: y + sep - 2 + alto }, c: { id: r.id, x, y: y + sep + f * 0.74, anchor: "middle" } };
    case "arriba-der":
      return { caja: { x0: x + d, x1: x + d + ancho, y0: y - d - alto + 2, y1: y - d + 2 }, c: { id: r.id, x: x + d, y: y - d - extra, anchor: "start" } };
    case "arriba-izq":
      return { caja: { x0: x - d - ancho, x1: x - d, y0: y - d - alto + 2, y1: y - d + 2 }, c: { id: r.id, x: x - d, y: y - d - extra, anchor: "end" } };
    case "abajo-der":
      return { caja: { x0: x + d, x1: x + d + ancho, y0: y + d - 2, y1: y + d - 2 + alto }, c: { id: r.id, x: x + d, y: y + d + f * 0.74, anchor: "start" } };
    case "abajo-izq":
      return { caja: { x0: x - d - ancho, x1: x - d, y0: y + d - 2, y1: y + d - 2 + alto }, c: { id: r.id, x: x - d, y: y + d + f * 0.74, anchor: "end" } };
  }
}

export function colocar(rotulos: Rotulo[], obstaculos: Caja[], blandos: Caja[], w: number, h: number): Map<string, Colocado> {
  const ocupado = [...obstaculos];
  const out = new Map<string, Colocado>();
  const margen = 6;
  for (const r of rotulos) {
    const ancho = Math.max(r.texto.length * r.f * r.em, r.sub ? r.sub.texto.length * r.sub.f * r.sub.em : 0);
    const alto = r.f + (r.sub ? r.sub.f * 1.25 : 0);
    const puestos: Puesto[] = [...r.lados, ...DIAGONALES];
    busca: for (const conArcos of [true, false]) {
      for (const sep of [r.r + 8, r.r + 22, r.r + 40]) {
        for (const p of puestos) {
          for (const dy of p === "der" || p === "izq" ? [0, -r.f * 0.7, r.f * 0.7] : [0]) {
            const { caja, c } = puesto(r, p, sep, ancho, alto, dy);
            const dentro = caja.x0 > margen && caja.x1 < w - margen && caja.y0 > margen && caja.y1 < h - margen;
            const holgura = { x0: caja.x0 - 4, y0: caja.y0 - 3, x1: caja.x1 + 4, y1: caja.y1 + 3 };
            if (dentro && !ocupado.some((o) => choca(holgura, o)) && !(conArcos && blandos.some((o) => choca(caja, o)))) {
              ocupado.push(caja);
              out.set(r.id, c);
              break busca;
            }
          }
        }
      }
    }
  }
  return out;
}
