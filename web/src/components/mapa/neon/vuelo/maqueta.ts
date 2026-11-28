import { CONTORNO, LIMITES } from "../../queretaro";
import { MUESTRA_CONTORNO } from "../../camara";
import { MUNICIPIOS } from "../../municipios";
import type { Vec } from "../../escena";
import type { Bloque, Ciudad } from "./urbanismo";
import { type EstadoLuz, VUELO } from "./partitura";
import type { Lente } from "./camara";

function poligono(c: CanvasRenderingContext2D, pts: Vec[], color: string | CanvasGradient) {
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
  c.closePath(); c.fillStyle = color; c.fill();
}

// El atlas se pinta una vez por página y cada instancia lo copia (varios mapas a la vez en el pitch).
let atlas: { ciudad: Ciudad; lienzo: HTMLCanvasElement } | null = null;

export function prepararTerreno(canvas: HTMLCanvasElement, ciudad: Ciudad) {
  const res = 2;
  canvas.width = 1000 * res; canvas.height = 1100 * res;
  if (atlas?.ciudad !== ciudad) {
    const lienzo = document.createElement("canvas");
    lienzo.width = canvas.width; lienzo.height = canvas.height;
    pintarAtlas(lienzo, ciudad, res);
    atlas = { ciudad, lienzo };
  }
  canvas.getContext("2d")!.drawImage(atlas.lienzo, 0, 0);
}

function pintarAtlas(canvas: HTMLCanvasElement, ciudad: Ciudad, res: number) {
  const c = canvas.getContext("2d")!;
  c.scale(res, res);
  const borde = new Path2D(CONTORNO);
  c.save(); c.clip(borde);
  const piedra = c.createLinearGradient(160, 980, 780, 100);
  piedra.addColorStop(0, "#27323c"); piedra.addColorStop(1, "#46505a");
  c.fillStyle = piedra; c.fillRect(0, 0, 1000, 1100);
  MUNICIPIOS.forEach((m, i) => {
    c.fillStyle = ["#b4c3d00a", "#0b111c21", "#7e93a40b"][i % 3];
    c.fill(new Path2D(m.d));
  });
  c.strokeStyle = "#a2aeb845"; c.lineWidth = 0.65; c.stroke(new Path2D(LIMITES));
  c.fillStyle = "#414a53"; c.fill(ciudad.solares);
  c.strokeStyle = "#818b943f"; c.lineWidth = 0.32; c.stroke(ciudad.solares);
  for (const b of ciudad.bloques) poligono(c, b.planta, b.id ? "#242c36" : "#303944");
  c.restore();
  c.strokeStyle = "#a6b2ba65"; c.lineWidth = 0.8; c.stroke(borde);
}

// La capa bajo el atlas permite que su propia superficie oculte las paredes del fondo.
export function pintarCanto(c: CanvasRenderingContext2D, p: Lente, altura: number, w: number, h: number) {
  c.clearRect(0, 0, w, h);
  if (altura < 0.001) return;
  const z = -VUELO.urbanismo.espesor * altura;
  let a = MUESTRA_CONTORNO.at(-1)!;
  let arriba = p.p(a.x, a.y, 0), abajo = p.p(a.x, a.y, z);
  for (const b of MUESTRA_CONTORNO) {
    const q = p.p(b.x, b.y, 0), r = p.p(b.x, b.y, z);
    if (q.d > 8 && arriba.d > 8 && Math.max(q.x, arriba.x) >= -20 && Math.min(q.x, arriba.x) <= w + 20 &&
      Math.max(r.y, abajo.y) >= 0 && Math.min(q.y, arriba.y) <= h) {
      poligono(c, [arriba, q, r, abajo], b.x > a.x ? "#18202a" : "#26303b");
    }
    a = b; arriba = q; abajo = r;
  }
}

export function pintarCiudad2D(c: CanvasRenderingContext2D, p: Lente, ciudad: Ciudad, alturas: Float32Array,
  relieve: number, estados: Map<string, EstadoLuz>, w: number, h: number) {
  if (alturas[0] === 0) return;
  c.globalAlpha = 0.3 * relieve;
  for (const l of ciudad.lomas) {
    const pts = l.p.map((q) => p.p(q.x, q.y, q.z * relieve));
    if (pts.every((q) => q.d > 6)) poligono(c, pts, l.color);
  }
  c.globalAlpha = 1;
  const visibles = ciudad.bloques.map((b) => ({ b, q: p.p(b.x, b.y, 0) })).filter(({ b, q }) => {
    const margen = Math.max(b.ancho, b.fondo, b.alto) * q.escala * 1.7;
    return q.d > 9 && q.x > -margen && q.x < w + margen && q.y > -margen && q.y < h + margen;
  }).sort((a, b) => b.q.d - a.q.d);
  for (const { b } of visibles) pintarBloque(c, p, b, alturas[b.grupo], b.id ? estados.get(b.id) : undefined);
}

function pintarBloque(c: CanvasRenderingContext2D, p: Lente, b: Bloque, altura: number, luz?: EstadoLuz) {
  const z = b.alto * altura;
  const pie = b.planta.map((q) => p.p(q.x, q.y, 0));
  const techo = b.planta.map((q) => p.p(q.x, q.y, z));
  if (techo.some((q) => q.d < 8) || pie.some((q) => q.d < 8)) return;
  const sombra = b.planta.map((q) => p.p(q.x + z * 0.52, q.y + z * 0.28, 0));
  poligono(c, [pie[0], pie[1], sombra[1], sombra[2], sombra[3], pie[3]], "#0b101947");
  const tonos = ["#27313a", "#3f4750", "#333d47", "#232c36"];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, a = pie[i], b1 = pie[j], b2 = techo[j];
    if ((b1.x - a.x) * (b2.y - a.y) - (b1.y - a.y) * (b2.x - a.x) <= 0) continue;
    poligono(c, [a, b1, b2, techo[i]], tonos[i]);
    if (!luz || luz.fuerza <= 0) continue;
    const u = luz.fuerza;
    const frenteA = p.p(b.planta[i].x, b.planta[i].y, z * u);
    const frenteB = p.p(b.planta[j].x, b.planta[j].y, z * u);
    const vidrio = c.createLinearGradient(a.x, a.y, frenteA.x, frenteA.y);
    vidrio.addColorStop(0, luz.color + "75");
    vidrio.addColorStop(1, luz.color + "16");
    c.globalAlpha = u;
    poligono(c, [a, b1, frenteB, frenteA], vidrio);
    c.globalAlpha = 1;
    const niveles = Math.round(b.alto / 3.4);
    for (let k = 1; k <= niveles; k++) {
      const u = k / niveles, intensidad = Math.min(1, Math.max(0,(luz.fuerza * 1.16 - u) * 7));
      if (!intensidad) continue;
      const q = p.p(b.planta[i].x, b.planta[i].y, u * z), r = p.p(b.planta[j].x, b.planta[j].y, u * z);
      c.beginPath(); c.moveTo(q.x,q.y); c.lineTo(r.x,r.y);
      c.strokeStyle = luz.color; c.globalAlpha = intensidad * luz.fuerza * 0.76;
      c.lineWidth = 1.3; c.stroke();
    }
    c.globalAlpha = 1;
  }
  poligono(c, techo, ["#46515d", "#525961", "#444e59", "#5a6168", "#4a545e"][b.tono]);
  if (luz && luz.fuerza > 0.9) {
    c.globalAlpha = (luz.fuerza - 0.9) * 7; c.strokeStyle = luz.color; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1;
  }
}
