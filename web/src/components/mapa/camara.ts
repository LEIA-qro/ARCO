/**
 * Encuadres de la cámara. El área del display es todo el panel izquierdo (el mapa va a sangre); los
 * encuadres se calculan dentro de su zona segura, que deja libres el logo arriba y el crédito abajo.
 */
import { GIRO, REPOSO, elevacion, filas, type Camara, type V3, type Vec } from "./escena";
import type { Encuadre } from "./guion";
import { CONTORNO } from "./queretaro";
import { ANCLA, DEMO } from "./sedes";

export interface Caja2 {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** el panel y su zona segura (en px del panel) */
export interface Area {
  w: number;
  h: number;
  seguro: Caja2;
}

export const centroSeguro = (a: Area): Vec => ({ x: (a.seguro.x0 + a.seguro.x1) / 2, y: (a.seguro.y0 + a.seguro.y1) / 2 });

/** puntos del contorno (uno de cada 6) para encuadrar el estado con su forma real */
export const MUESTRA_CONTORNO: Vec[] = (() => {
  const t = CONTORNO.match(/[MmLlZz]|-?\d+(?:\.\d+)?/g) ?? [];
  const out: Vec[] = [];
  let x = 0;
  let y = 0;
  let cmd = "M";
  for (let i = 0; i < t.length; ) {
    if (/[MmLlZz]/.test(t[i])) {
      cmd = t[i++];
      continue;
    }
    const a = Number(t[i]);
    const b = Number(t[i + 1]);
    i += 2;
    if (cmd === "M" || cmd === "L") [x, y] = [a, b];
    else [x, y] = [x + a, y + b];
    out.push({ x, y });
  }
  return out.filter((_, i) => i % 6 === 0);
})();

/**
 * Cámara que encuadra unos puntos del plano (con su altura) en una fracción de la zona segura, en la
 * pose de reposo. `sesgo` corre el centro en pantalla a lo largo del vector `dir`.
 */
function encuadrar(puntos: V3[], rz: number, fw: number, fh: number, a: Area, sesgo = 0, dir?: [Vec, Vec]): Camara {
  const { a1, a2, a3, b1, b2, b3 } = filas(REPOSO.rx, REPOSO.ry, rz);
  let u0 = Infinity;
  let u1 = -Infinity;
  let v0 = Infinity;
  let v1 = -Infinity;
  for (const q of puntos) {
    const u = a1 * q.x + a2 * q.y + a3 * q.z;
    const v = b1 * q.x + b2 * q.y + b3 * q.z;
    u0 = Math.min(u0, u);
    u1 = Math.max(u1, u);
    v0 = Math.min(v0, v);
    v1 = Math.max(v1, v);
  }
  const sw = a.seguro.x1 - a.seguro.x0;
  const sh = a.seguro.y1 - a.seguro.y0;
  const zoom = Math.min((sw * fw) / Math.max(1e-6, u1 - u0), (sh * fh) / Math.max(1e-6, v1 - v0));
  let uc = (u0 + u1) / 2;
  let vc = (v0 + v1) / 2;
  if (dir && sesgo) {
    const [o, d] = dir;
    uc += sesgo * (a1 * (d.x - o.x) + a2 * (d.y - o.y));
    vc += sesgo * (b1 * (d.x - o.x) + b2 * (d.y - o.y));
  }
  // punto del plano z 0 que se proyecta en (uc, vc)
  const det = a1 * b2 - a2 * b1;
  return { zoom, rz, c: { x: (uc * b2 - vc * a2) / det, y: (a1 * vc - b1 * uc) / det } };
}

export function camaraDe(e: Encuadre, a: Area, zZona: number): Camara {
  if (e.tipo === "estado") return encuadrar(MUESTRA_CONTORNO.map((q) => ({ ...q, z: 0 })), GIRO.estado, 0.92, 0.92, a);
  if (e.tipo === "zona") {
    // las sedes y la cima de cada ruta
    const o = ANCLA.sejuve;
    const cimas = DEMO.filter((id) => id !== "sejuve").map((id) => {
      const d = ANCLA[id];
      return { x: (o.x + d.x) / 2, y: (o.y + d.y) / 2, z: elevacion(Math.hypot(d.x - o.x, d.y - o.y)) };
    });
    return encuadrar([...DEMO.map((id) => ({ ...ANCLA[id], z: 0 })), ...cimas], GIRO.cerca, 0.74, 0.5, a);
  }
  const o = ANCLA.sejuve;
  const d = ANCLA[e.destino];
  const dist = Math.hypot(d.x - o.x, d.y - o.y);
  const medio = { x: (o.x + d.x) / 2, y: (o.y + d.y) / 2, z: elevacion(dist) };
  const cam = encuadrar([{ ...o, z: 0 }, { ...d, z: 0 }, medio], GIRO.cerca, 0.46, 0.38, a, e.sesgo, [o, d]);
  // tope: que el par no se acerque tanto que se pierda el contexto
  return { ...cam, zoom: Math.min(cam.zoom, zZona * 2.4) };
}

/** interpolación de cámara: zoom geométrico y centro que se mueve al ritmo del zoom (zoom "hacia" el punto) */
export function mezclar(A: Camara, B: Camara, s: number): Camara {
  const zoom = A.zoom * Math.pow(B.zoom / A.zoom, s);
  const r = Math.log(B.zoom / A.zoom);
  const w = Math.abs(r) > 0.05 ? (1 / A.zoom - 1 / zoom) / (1 / A.zoom - 1 / B.zoom) : s;
  return { zoom, rz: A.rz + (B.rz - A.rz) * s, c: { x: A.c.x + (B.c.x - A.c.x) * w, y: A.c.y + (B.c.y - A.c.y) * w } };
}

/** cámaras de cada encuadre para un área (se calculan una vez por tamaño) */
export function camaras(a: Area) {
  const zZona = camaraDe({ tipo: "zona" }, a, 1).zoom;
  const cache = new Map<string, Camara>();
  const de = (e: Encuadre) => {
    const k = e.tipo === "par" ? `${e.destino}:${e.sesgo}` : e.tipo;
    let c = cache.get(k);
    if (!c) {
      c = camaraDe(e, a, zZona);
      cache.set(k, c);
    }
    return c;
  };
  return { de, zEstado: de({ tipo: "estado" }).zoom, zZona };
}
