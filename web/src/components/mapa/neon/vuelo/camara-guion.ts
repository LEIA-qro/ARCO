/**
 * Cámara del guion de consultas con la lente de Acceso. Los encuadres del guion viejo (guion.ts:
 * estado → zona → par SEJUVE–custodio con su sesgo → zona → estado) se vuelven tomas de la lente neon y
 * se mezclan con `fundir` (la misma interpolación del descenso de Acceso): distancia geométrica,
 * inclinación y giro lineales. Todo sale de `tc` y del área: mismo instante, mismo cuadro.
 *
 * - estado: el plano general cenital de Acceso (`tomaGeneral`).
 * - zona: las 4 sedes del guion y la cima de sus arcos, inclinada, dentro de la zona segura.
 * - par: SEJUVE, el custodio y la cima del arco; `sesgo` corre el foco hacia el origen (−) o el destino (+).
 * La inclinación del puntero (motor.ts) suma unos grados de giro e inclinación; quieta es exactamente 0.
 */
import type { Area } from "../../camara";
import { centroSeguro } from "../../camara";
import { REPOSO } from "../../escena";
import { tramo, type Encuadre } from "../../guion";
import { fundir, lente, tomaGeneral, type Toma } from "./camara";
import { cima } from "./partitura";
import { CONSULTAS, enCiclo, PROTAGONISTAS } from "./guion-neon";
import { SEDES_VUELO } from "./sedes-vuelo";
import type { V3 } from "../../escena";

export interface TomaGuion extends Toma {
  giro: number;
}

/** inclinación de las tomas de cerca (Acceso usa 59 siguiendo el pulso; aquí se ve la red entera) */
export const INCLINA = { zona: 50, par: 54 } as const;

const cimaArco = (destino: string) => {
  const c = CONSULTAS.find((k) => k.s.destino === destino)!;
  return c.pregunta.muestras[c.pregunta.muestras.length >> 1];
};

/**
 * Toma que deja `puntos` dentro de la fracción (fw, fh) de la zona segura, centrados en ella, con la
 * inclinación y el giro dados. Distancia por bisección y foco corregido en pantalla (perspectiva).
 */
export function encuadrar(area: Area, puntos: V3[], inclinacion: number, giro: number, fw: number, fh: number): TomaGuion {
  const s = area.seguro;
  const c = centroSeguro(area);
  const n = puntos.length;
  const toma: TomaGuion = {
    foco: { x: puntos.reduce((a, q) => a + q.x, 0) / n, y: puntos.reduce((a, q) => a + q.y, 0) / n, z: 0 },
    distancia: 1000,
    inclinacion,
    giro,
  };
  const rad = Math.PI / 180;
  const cs = Math.cos(giro * rad), sn = Math.sin(giro * rad), cv = Math.cos(inclinacion * rad);
  for (let vuelta = 0; vuelta < 4; vuelta++) {
    let lo = 60, hi = 12000;
    for (let i = 0; i < 18; i++) {
      toma.distancia = (lo + hi) / 2;
      const l = lente(area, giro, toma);
      const cabe = puntos.every((q) => {
        const b = l.p(q.x, q.y, q.z);
        return b.d > 20 && Math.abs(b.x - c.x) < (s.x1 - s.x0) * fw * 0.5 && Math.abs(b.y - c.y) < (s.y1 - s.y0) * fh * 0.5;
      });
      if (cabe) hi = toma.distancia;
      else lo = toma.distancia;
    }
    toma.distancia = hi;
    // centra la caja proyectada: de px de pantalla a unidades del plano alrededor del foco
    const l = lente(area, giro, toma);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of puntos) {
      const b = l.p(q.x, q.y, q.z);
      x0 = Math.min(x0, b.x); x1 = Math.max(x1, b.x); y0 = Math.min(y0, b.y); y1 = Math.max(y1, b.y);
    }
    const escala = l.p(toma.foco.x, toma.foco.y, toma.foco.z).escala;
    const u = ((x0 + x1) / 2 - c.x) / escala, v = ((y0 + y1) / 2 - c.y) / (escala * Math.max(0.2, cv));
    toma.foco.x += cs * u + sn * v;
    toma.foco.y += -sn * u + cs * v;
  }
  return toma;
}

/** tope del acercamiento del plano general: más cerca, el contorno se sale de la zona segura */
export const ACERCAR_MAX = 1.22;

/**
 * Las tomas del guion para un área (se calculan una vez por tamaño). `acercar` agranda el estado en el
 * plano general (1 = el de siempre, que deja aire alrededor; hasta `ACERCAR_MAX` sigue dentro de la zona).
 */
export function tomasGuion(area: Area, acercar = 1) {
  const g = tomaGeneral(area);
  const k = Math.min(ACERCAR_MAX, Math.max(1, acercar));
  const estado: TomaGuion = { ...g, foco: { ...g.foco }, distancia: g.distancia / k, giro: 0 };
  const protagonistas = PROTAGONISTAS.map(cima);
  const zona = encuadrar(area, [...protagonistas, ...CONSULTAS.map((c) => cimaArco(c.s.destino))], INCLINA.zona, -6, 0.8, 0.62);
  const cache = new Map<string, TomaGuion>();
  const de = (e: Encuadre): TomaGuion => {
    if (e.tipo === "estado") return estado;
    if (e.tipo === "zona") return zona;
    const k = `${e.destino}:${e.sesgo}`;
    let t = cache.get(k);
    if (!t) {
      const o = cima("sejuve"), d = cima(e.destino);
      // giro suave hacia el rumbo de las dos sedes, sin marear
      const giro = ((SEDES_VUELO.sejuve.rumbo + SEDES_VUELO[e.destino].rumbo) / 2) * 0.5;
      t = encuadrar(area, [o, d, cimaArco(e.destino)], INCLINA.par, giro, 0.62, 0.5);
      t.foco.x += e.sesgo * (d.x - o.x);
      t.foco.y += e.sesgo * (d.y - o.y);
      // tope: que el par no se acerque tanto que se pierda el contexto (como el tope del guion viejo)
      t.distancia = Math.max(t.distancia, zona.distancia / 2.4);
      cache.set(k, t);
    }
    return t;
  };
  return { de, estado, zona };
}

/** toma en `tc` (sin inclinación del puntero) */
export function tomaEn(tomas: ReturnType<typeof tomasGuion>, tc: number): TomaGuion {
  const { a, b, s } = tramo(enCiclo(tc));
  const A = tomas.de(a), B = tomas.de(b);
  return { ...fundir(A, B, s), giro: A.giro + (B.giro - A.giro) * s };
}

/** la lente del guion en `tc`; (rx, ry) es la inclinación del motor (REPOSO = sin desvío) */
export function prepararCamaraGuion(area: Area, acercar = 1) {
  const tomas = tomasGuion(area, acercar);
  return (tc: number, rx = REPOSO.rx, ry = REPOSO.ry) => {
    const t = tomaEn(tomas, tc);
    const inclinacion = Math.max(0, t.inclinacion + (rx - REPOSO.rx) * 0.6);
    return lente(area, t.giro + (ry - REPOSO.ry) * 0.5, { ...t, inclinacion });
  };
}

