/**
 * Capa opcional de nombres de municipios (bandera `nombres` del diorama; el acceso la tiene apagada).
 *
 * Lejos (estado completo) van los 18, en su centroide o en un corrimiento corto si choca. De cerca el
 * centroide suele quedar fuera de cuadro: se muestrea una malla sobre la zona segura, se ve qué
 * municipio cubre cada punto (punto en polígono) y el nombre va en lo que se ve de ese municipio. Así,
 * con la cámara en la capital, se lee QUERÉTARO de un lado del límite y CORREGIDORA del otro.
 *
 * La colocación es cara (punto en polígono): se hace una vez por tramo de cámara, como los rótulos. El
 * resultado son puntos del plano (más un desplazamiento en px), que en cada cuadro solo se proyectan.
 */
import type { Caja2 } from "./camara";
import type { Proyeccion, Vec } from "./escena";
import { MUNICIPIOS } from "./municipios";
import { choca, type Caja } from "./rotulos";

interface Poligono {
  nombre: string;
  c: Vec;
  area: number;
  pts: Vec[];
  caja: Caja;
}

const TOKEN = /[MmLlZzHhVv]|-?\d+(?:\.\d+)?/g;

function puntos(d: string): Vec[] {
  const t = d.match(TOKEN) ?? [];
  const out: Vec[] = [];
  let x = 0;
  let y = 0;
  let cmd = "M";
  for (let i = 0; i < t.length; ) {
    if (/[A-Za-z]/.test(t[i])) {
      cmd = t[i++];
      continue;
    }
    if (cmd === "H" || cmd === "h") {
      x = cmd === "H" ? Number(t[i]) : x + Number(t[i]);
      i += 1;
    } else if (cmd === "V" || cmd === "v") {
      y = cmd === "V" ? Number(t[i]) : y + Number(t[i]);
      i += 1;
    } else {
      const a = Number(t[i]);
      const b = Number(t[i + 1]);
      i += 2;
      if (cmd === "M" || cmd === "L") [x, y] = [a, b];
      else [x, y] = [x + a, y + b];
      // tras un "m" los pares siguientes son "l"
      if (cmd === "m") cmd = "l";
      if (cmd === "M") cmd = "L";
    }
    out.push({ x, y });
  }
  return out;
}

let poligonos: Poligono[] | null = null;
function POLIGONOS() {
  if (!poligonos) {
    poligonos = MUNICIPIOS.map((m) => {
      const pts = puntos(m.d);
      let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
      for (const q of pts) {
        x0 = Math.min(x0, q.x);
        y0 = Math.min(y0, q.y);
        x1 = Math.max(x1, q.x);
        y1 = Math.max(y1, q.y);
      }
      return { nombre: m.nombre, c: m.c, area: m.area, pts, caja: { x0, y0, x1, y1 } };
    });
  }
  return poligonos;
}

function dentro(q: Vec, p: Poligono) {
  if (q.x < p.caja.x0 || q.x > p.caja.x1 || q.y < p.caja.y0 || q.y > p.caja.y1) return false;
  let c = false;
  const v = p.pts;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    if (v[i].y > q.y !== v[j].y > q.y && q.x < ((v[j].x - v[i].x) * (q.y - v[i].y)) / (v[j].y - v[i].y) + v[i].x) c = !c;
  }
  return c;
}

/** municipio que contiene un punto del plano (o null fuera del estado) */
export function municipioEn(q: Vec): string | null {
  return POLIGONOS().find((p) => dentro(q, p))?.nombre ?? null;
}

export interface NombrePuesto {
  nombre: string;
  /** punto del plano (a la altura de la cara) */
  plano: Vec;
  /** desplazamiento en px de pantalla desde la proyección del punto */
  dx: number;
  dy: number;
  /** tamaño de letra en px */
  f: number;
}

/** ancho aproximado de un nombre en mayúsculas con el espaciado de la capa */
const ancho = (s: string, f: number) => s.length * f * 0.78 + 4;

/**
 * Coloca los nombres para una cámara. `modo` decide la técnica; `S` es la zona segura (px); `evitar`
 * son cajas de pantalla ocupadas (sedes y sus rótulos). El que no cabe sin chocar no se nombra.
 */
export function colocarNombres(P: Proyeccion, modo: "lejos" | "cerca", S: Caja2, evitar: Caja[]): NombrePuesto[] {
  const sw = S.x1 - S.x0;
  const f = modo === "lejos" ? Math.round(Math.max(10, Math.min(13, sw / 70))) : Math.round(Math.max(12, Math.min(16, sw / 60)));
  const candidatos: { nombre: string; plano: Vec; q: Vec; peso: number; otros: Vec[] }[] = [];
  if (modo === "lejos") {
    const corr = [[0, f * 1.8], [0, -f * 1.8], [f * 3, f * 0.8], [-f * 3, f * 0.8], [0, f * 3.2], [-f * 2, f * 3.2], [f * 2, f * 3.2], [0, -f * 3.2]];
    for (const p of POLIGONOS()) {
      const q = P.p(p.c.x, p.c.y, P.grosor);
      // la capital va primero: es donde ocurre todo
      candidatos.push({ nombre: p.nombre, plano: p.c, q, peso: p.nombre === "Querétaro" ? 1e6 : p.area, otros: corr.map(([dx, dy]) => ({ x: q.x + dx, y: q.y + dy })) });
    }
  } else {
    const N = 18;
    const M = 12;
    const acum = new Map<string, Vec[]>();
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        const s = { x: S.x0 + (sw * (i + 0.5)) / N, y: S.y0 + ((S.y1 - S.y0) * (j + 0.5)) / M };
        const nombre = municipioEn(P.inversa(s));
        if (!nombre) continue;
        const a = acum.get(nombre) ?? [];
        a.push(s);
        acum.set(nombre, a);
      }
    }
    for (const [nombre, a] of acum) {
      // un municipio que apenas asoma no se nombra
      if (a.length < 6) continue;
      // primero lo más bajo de lo visible de ese municipio (los arcos de las consultas suben: abajo hay aire)
      const mx = a.reduce((s, q) => s + q.x, 0) / a.length;
      const meta = { x: mx, y: S.y0 + (S.y1 - S.y0) * 0.86 };
      const orden = [...a].sort((p, q) => Math.hypot(p.x - meta.x, p.y - meta.y) - Math.hypot(q.x - meta.x, q.y - meta.y));
      const [q, ...otros] = orden;
      candidatos.push({ nombre, plano: P.inversa(q), q, peso: a.length, otros: otros.slice(0, 40) });
    }
  }
  candidatos.sort((a, b) => b.peso - a.peso);
  const puestos: Caja[] = [...evitar];
  const out: NombrePuesto[] = [];
  for (const c of candidatos) {
    const texto = c.nombre.toUpperCase();
    const w = ancho(texto, f);
    for (const q of [c.q, ...c.otros]) {
      const caja = { x0: q.x - w / 2, x1: q.x + w / 2, y0: q.y - f * 0.8, y1: q.y + f * 0.4 };
      if (caja.x0 < S.x0 || caja.x1 > S.x1 || caja.y0 < S.y0 || caja.y1 > S.y1) continue;
      if (puestos.some((b) => choca(b, caja))) continue;
      puestos.push({ x0: caja.x0 - 8, x1: caja.x1 + 8, y0: caja.y0 - 5, y1: caja.y1 + 5 });
      out.push({ nombre: texto, plano: c.plano, dx: q.x - c.q.x, dy: q.y - c.q.y, f });
      break;
    }
  }
  return out;
}
