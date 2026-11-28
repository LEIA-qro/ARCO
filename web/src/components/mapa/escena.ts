/**
 * Proyección del diorama: escena en coordenadas de plano (x este, y sur, z altura), proyectada con una
 * transformación afín (ortográfica de una rotación) alrededor del centro de la cámara. Sin
 * `perspective` ni `rotate3d`. Las alturas de marcadores, grosores y radios se piden en px de pantalla
 * y se convierten con el zoom, para que tengan tamaño constante a cualquier distancia.
 */

export type Vec = { x: number; y: number };
export type V3 = { x: number; y: number; z: number };

/** pose de reposo (grados) */
export const REPOSO = { rx: 46, ry: -4 };
/**
 * Giro de la cámara (grados). En el estado, norte arriba. De cerca gira para que el norte quede a la
 * izquierda: las sedes están casi en línea norte-sur y, con el plano echado, esa línea se aplasta y los
 * arcos se enciman; girada, la red se lee de izquierda (SEJUVE, al norte) a derecha (CEA, al sur).
 */
export const GIRO = { estado: -3, cerca: -82 };
export const RECORRIDO = { rx: 5, ry: 7 };
/** grosor de la placa, en px de pantalla */
export const GROSOR_PX = 11;

export interface Camara {
  /** punto del plano (z 0) que queda en el centro del área */
  c: Vec;
  /** px de pantalla por unidad de plano */
  zoom: number;
  /** giro en grados */
  rz: number;
}

export interface Proyeccion {
  p: (x: number, y: number, z: number) => Vec;
  /** matriz SVG de la capa plana a altura z */
  m: (z: number) => string;
  zoom: number;
  /** altura de la cara de la placa, en unidades de plano */
  grosor: number;
  /** px de pantalla (en vertical) → unidades de z */
  alto: (px: number) => number;
  /** px de pantalla → unidades de plano (horizontal) */
  u: (px: number) => number;
  /** de un punto de pantalla al plano a la altura de la cara */
  inversa: (q: Vec) => Vec;
  /** parte lineal (2×2) de la proyección de una capa plana: [a, b, c, d] como en matrix() de SVG/CSS */
  lineal: [number, number, number, number];
}

export function filas(rxDeg: number, ryDeg: number, rzDeg: number) {
  const rad = Math.PI / 180;
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(rxDeg * rad), Math.cos(rxDeg * rad), Math.sin(ryDeg * rad), Math.cos(ryDeg * rad), Math.sin(rzDeg * rad), Math.cos(rzDeg * rad)];
  return { a1: cz * cy + sz * sx * sy, a2: -sz * cy + cz * sx * sy, a3: cx * sy, b1: sz * cx, b2: cz * cx, b3: -sx, sx };
}

/** `centro`: punto de pantalla donde cae el centro de la cámara (por omisión, el centro del área) */
export function proyector(rx: number, ry: number, cam: Camara, w: number, h: number, centro?: Vec): Proyeccion {
  const { a1, a2, a3, b1, b2, b3, sx } = filas(rx, ry, cam.rz);
  const k = cam.zoom;
  const cx = centro?.x ?? w / 2;
  const cy = centro?.y ?? h / 2;
  const p = (x: number, y: number, z: number) => {
    const dx = x - cam.c.x;
    const dy = y - cam.c.y;
    return { x: cx + k * (a1 * dx + a2 * dy + a3 * z), y: cy + k * (b1 * dx + b2 * dy + b3 * z) };
  };
  const m = (z: number) => {
    const o = p(0, 0, z);
    return `matrix(${(k * a1).toFixed(6)} ${(k * b1).toFixed(6)} ${(k * a2).toFixed(6)} ${(k * b2).toFixed(6)} ${o.x.toFixed(2)} ${o.y.toFixed(2)})`;
  };
  const grosor = GROSOR_PX / (k * sx);
  const det = a1 * b2 - a2 * b1;
  const inversa = (q: Vec) => {
    const o = p(0, 0, grosor);
    const u = (q.x - o.x) / k;
    const v = (q.y - o.y) / k;
    return { x: (u * b2 - v * a2) / det, y: (a1 * v - b1 * u) / det };
  };
  return { p, m, zoom: k, grosor, alto: (px) => px / (k * sx), u: (px) => px / k, inversa, lineal: [k * a1, k * b1, k * a2, k * b2] };
}

export const pts = (a: Vec[]) => a.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x: number) => x * x * x;
export const pop = (x: number) => (x >= 1 ? 1 : easeOut(x) * (1 + 0.3 * Math.sin(Math.PI * x)));

/** círculo del plano (radio en px) proyectado: sale escorzado, como una huella sobre el mapa */
export function circuloPlano(P: Proyeccion, c: Vec, rpx: number, z: number, n = 28): Vec[] {
  const r = P.u(rpx);
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return P.p(c.x + r * Math.cos(a), c.y + r * Math.sin(a), z);
  });
}

/** altura del arco de un salto, en unidades de plano, según la distancia en el plano */
export const elevacion = (d: number) => 0.24 * d;

/**
 * Salto de A a B (en el aire, de cabeza a cabeza de marcador): sube en z (parábola) y se comba de
 * lado en pantalla para que la ida y la vuelta no se encimen. `lado` +1 comba hacia arriba (ida), −1
 * hacia abajo (vuelta). `suelo` da el punto bajo el salto sobre la placa (su sombra).
 */
export interface Salto {
  q: (s: number) => Vec;
  suelo: (s: number) => Vec;
  /** distancia en el plano */
  d: number;
}

export function salto(P: Proyeccion, A: V3, B: V3, lado: 1 | -1): Salto {
  const d = Math.hypot(B.x - A.x, B.y - A.y);
  const H = elevacion(d);
  const sa = P.p(A.x, A.y, A.z);
  const sb = P.p(B.x, B.y, B.z);
  const ex = sb.x - sa.x;
  const ey = sb.y - sa.y;
  const l = Math.hypot(ex, ey) || 1;
  let nx = ey / l;
  let ny = -ex / l;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const c = 0.1 * l * lado;
  const off = (s: number) => 4 * s * (1 - s) * c;
  return {
    d,
    q: (s: number) => {
      const b = 4 * s * (1 - s);
      const o = P.p(A.x + (B.x - A.x) * s, A.y + (B.y - A.y) * s, A.z + (B.z - A.z) * s + H * b);
      return { x: o.x + nx * off(s), y: o.y + ny * off(s) };
    },
    suelo: (s: number) => {
      const o = P.p(A.x + (B.x - A.x) * s, A.y + (B.y - A.y) * s, P.grosor);
      return { x: o.x + nx * off(s) * 0.5, y: o.y + ny * off(s) * 0.5 };
    },
  };
}

export function trazo(f: (s: number) => Vec, s0: number, s1: number, pasos = 32): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= pasos; i++) out.push(f(s0 + ((s1 - s0) * i) / pasos));
  return out;
}
