/**
 * Lo que distingue a cada dependencia dentro de su recinto en `piloto-h`: un glifo de lucide-react (ni
 * logos ni escudos) y, detrás, un fondo de renglones propio que sugiere «su sistema con sus
 * expedientes» sin ser texto legible.
 *
 * El fondo es determinista: sale de una semilla calculada con el id (sin `Math.random`), así que el
 * mismo edificio dibuja siempre lo mismo. Hay tres formas (ficha, tabla, escrito) y dentro de cada una
 * cambian el número de renglones, los largos, las columnas y las sangrías.
 */
import { BookOpen, BusFront, Droplet, GraduationCap, HeartHandshake, Landmark, ScrollText, type LucideIcon } from "lucide-react";

export type Forma = "ficha" | "tabla" | "escrito";

/** glifo y forma del fondo de las dependencias con nombre */
export const DEPENDENCIA: Record<string, { Glifo: LucideIcon; forma: Forma }> = {
  "Registro Civil": { Glifo: ScrollText, forma: "ficha" }, //          el acta
  SEJUVE: { Glifo: GraduationCap, forma: "escrito" }, //               jóvenes
  CEA: { Glifo: Droplet, forma: "tabla" }, //                          agua
  "Secretaría de Finanzas": { Glifo: Landmark, forma: "tabla" }, //    hacienda
  DIF: { Glifo: HeartHandshake, forma: "ficha" }, //                   asistencia
  AMEQ: { Glifo: BusFront, forma: "escrito" }, //                      movilidad
  USEBEQ: { Glifo: BookOpen, forma: "tabla" }, //                      educación básica
};

export interface Renglon {
  x: number;
  y: number;
  w: number;
  h: number;
}

function semilla(id: string): number {
  let h = 2166136261;
  for (let k = 0; k < id.length; k++) {
    h ^= id.charCodeAt(k);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: 0..1, la misma serie para la misma semilla */
function azar(s: number): () => number {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FORMAS: Forma[] = ["ficha", "tabla", "escrito"];

/**
 * Renglones de fondo dentro de la caja `{x, y, w, h}` (unidades del plano). `forma` fija el tipo; sin
 * ella lo decide la semilla.
 */
export function fondoDe(id: string, caja: { x: number; y: number; w: number; h: number }, forma?: Forma): Renglon[] {
  const r = azar(semilla(id));
  const f = forma ?? FORMAS[Math.floor(r() * 3)];
  const paso = 36 + Math.floor(r() * 4) * 4; // 36–48
  const alto = 11;
  const filas = Math.floor(caja.h / paso);
  const out: Renglon[] = [];
  const pon = (x: number, fila: number, w: number, h = alto) => out.push({ x: caja.x + x, y: caja.y + fila * paso, w, h });
  if (f === "tabla") {
    const cols = 3 + Math.floor(r() * 2); // 3 o 4
    const pesos = Array.from({ length: cols }, () => 0.6 + r());
    const total = pesos.reduce((a, b) => a + b, 0);
    const anchos = pesos.map((p) => (p / total) * caja.w);
    for (let k = 0; k < filas; k++) {
      let x = 0;
      for (let c = 0; c < cols; c++) {
        // el encabezado va lleno y más grueso; las celdas, de largo desigual; alguna queda vacía
        const lleno = k === 0 ? 0.86 : 0.35 + r() * 0.5;
        if (k === 0 || r() > 0.12) pon(x, k, (anchos[c] - 22) * lleno, k === 0 ? alto + 5 : alto);
        x += anchos[c];
      }
    }
  } else if (f === "ficha") {
    const etiqueta = 0.2 + r() * 0.1;
    for (let k = 0; k < filas; k++) {
      if (r() < 0.14) continue; // un hueco entre secciones
      if (r() < 0.2) {
        pon(0, k, caja.w * (0.3 + r() * 0.25), alto + 4); // título de sección
        continue;
      }
      pon(0, k, caja.w * etiqueta * (0.7 + r() * 0.3));
      pon(caja.w * (etiqueta + 0.06), k, caja.w * (0.25 + r() * 0.42));
    }
  } else {
    let sangria = 0;
    for (let k = 0; k < filas; k++) {
      const v = r();
      if (v < 0.12) {
        sangria = sangria ? 0 : caja.w * 0.1; // cambia de párrafo: entra o sale una sangría
        continue;
      }
      const fin = v > 0.82; // último renglón de un párrafo: corto
      pon(sangria, k, (caja.w - sangria) * (fin ? 0.3 + r() * 0.25 : 0.72 + r() * 0.28));
    }
  }
  return out;
}
