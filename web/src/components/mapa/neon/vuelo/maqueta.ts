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
// lienzos del canto que ya están vacíos: con el estado plano no se vuelven a limpiar en cada cuadro
// (limpiar un lienzo vacío no cambia nada, pero lo marca como cambiado y el navegador lo vuelve a componer)
const cantosVacios = new WeakSet<CanvasRenderingContext2D>();

export function pintarCanto(c: CanvasRenderingContext2D, p: Lente, altura: number, w: number, h: number) {
  if (altura < 0.001) {
    if (cantosVacios.has(c)) return;
    cantosVacios.add(c);
    c.clearRect(0, 0, w, h);
    return;
  }
  cantosVacios.delete(c);
  c.clearRect(0, 0, w, h);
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

// Proyecciones del cuadro sin crear objetos: 4 números por punto (x, y, d, escala), ver `Lente.en`.
// 0–3 el pie, 4–7 el techo, 8–11 la sombra. Lo comparten todas las instancias (el pintado es síncrono).
const P = new Float64Array(4 * 12);
const orden: number[] = [];
let fondos = new Float64Array(0);
const TONOS_MURO = ["#27313a", "#3f4750", "#333d47", "#232c36"];
const TONOS_TECHO = ["#46515d", "#525961", "#444e59", "#5a6168", "#4a545e"];

export function pintarCiudad2D(c: CanvasRenderingContext2D, p: Lente, ciudad: Ciudad, alturas: Float32Array,
  relieve: number, estados: Map<string, EstadoLuz>, w: number, h: number) {
  if (alturas[0] === 0) return;
  c.globalAlpha = 0.3 * relieve;
  for (const l of ciudad.lomas) {
    const q = l.p;
    p.en(P, 0, q[0].x, q[0].y, q[0].z * relieve);
    p.en(P, 4, q[1].x, q[1].y, q[1].z * relieve);
    p.en(P, 8, q[2].x, q[2].y, q[2].z * relieve);
    if (!(P[2] > 6 && P[6] > 6 && P[10] > 6)) continue;
    // fuera de la ventana no deja ni un píxel: no se manda al lienzo (de cerca son casi todas)
    if (Math.max(P[0], P[4], P[8]) < -2 || Math.min(P[0], P[4], P[8]) > w + 2 ||
      Math.max(P[1], P[5], P[9]) < -2 || Math.min(P[1], P[5], P[9]) > h + 2) continue;
    c.beginPath();
    c.moveTo(P[0], P[1]); c.lineTo(P[4], P[5]); c.lineTo(P[8], P[9]);
    c.closePath(); c.fillStyle = l.color; c.fill();
  }
  c.globalAlpha = 1;
  // del fondo al frente: se ordenan índices (no objetos) con la misma comparación de siempre
  const bloques = ciudad.bloques, n = bloques.length;
  if (fondos.length < n) fondos = new Float64Array(n);
  let m = 0;
  for (let i = 0; i < n; i++) {
    const b = bloques[i];
    p.en(P, 0, b.x, b.y, 0);
    const x = P[0], y = P[1], d = P[2];
    const margen = Math.max(b.ancho, b.fondo, b.alto) * P[3] * 1.7;
    if (d > 9 && x > -margen && x < w + margen && y > -margen && y < h + margen) {
      fondos[i] = d;
      orden[m++] = i;
    }
  }
  orden.length = m;
  orden.sort((a, b) => fondos[b] - fondos[a]);
  for (let k = 0; k < m; k++) {
    const b = bloques[orden[k]];
    pintarBloque(c, p, b, alturas[b.grupo], b.id ? estados.get(b.id) : undefined);
  }
}

/** rellena el cuadrilátero de los puntos i0…i3 de `P` */
function cuadro(c: CanvasRenderingContext2D, i0: number, i1: number, i2: number, i3: number, color: string | CanvasGradient) {
  c.beginPath();
  c.moveTo(P[i0], P[i0 + 1]); c.lineTo(P[i1], P[i1 + 1]); c.lineTo(P[i2], P[i2 + 1]); c.lineTo(P[i3], P[i3 + 1]);
  c.closePath(); c.fillStyle = color; c.fill();
}

function pintarBloque(c: CanvasRenderingContext2D, p: Lente, b: Bloque, altura: number, luz?: EstadoLuz) {
  const z = b.alto * altura, planta = b.planta;
  for (let i = 0; i < 4; i++) {
    const q = planta[i];
    p.en(P, 4 * i, q.x, q.y, 0);
    p.en(P, 16 + 4 * i, q.x, q.y, z);
  }
  for (let i = 2; i < 32; i += 4) if (P[i] < 8) return;
  // de la sombra solo se usan tres esquinas (la primera queda bajo el edificio)
  for (let i = 1; i < 4; i++) p.en(P, 32 + 4 * i, planta[i].x + z * 0.52, planta[i].y + z * 0.28, 0);
  c.beginPath();
  c.moveTo(P[0], P[1]); c.lineTo(P[4], P[5]); c.lineTo(P[36], P[37]); c.lineTo(P[40], P[41]); c.lineTo(P[44], P[45]); c.lineTo(P[12], P[13]);
  c.closePath(); c.fillStyle = "#0b101947"; c.fill();
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, ax = P[4 * i], ay = P[4 * i + 1], bx = P[4 * j], by = P[4 * j + 1];
    if ((bx - ax) * (P[16 + 4 * j + 1] - ay) - (by - ay) * (P[16 + 4 * j] - ax) <= 0) continue;
    cuadro(c, 4 * i, 4 * j, 16 + 4 * j, 16 + 4 * i, TONOS_MURO[i]);
    if (!luz || luz.fuerza <= 0) continue;
    // fachada encendida (solo las sedes): aquí `P` ya no se toca, los frentes se proyectan aparte
    const u = luz.fuerza;
    const frenteA = p.p(planta[i].x, planta[i].y, z * u);
    const frenteB = p.p(planta[j].x, planta[j].y, z * u);
    const vidrio = c.createLinearGradient(ax, ay, frenteA.x, frenteA.y);
    vidrio.addColorStop(0, luz.color + "75");
    vidrio.addColorStop(1, luz.color + "16");
    c.globalAlpha = u;
    c.beginPath();
    c.moveTo(ax, ay); c.lineTo(bx, by); c.lineTo(frenteB.x, frenteB.y); c.lineTo(frenteA.x, frenteA.y);
    c.closePath(); c.fillStyle = vidrio; c.fill();
    c.globalAlpha = 1;
    const niveles = Math.round(b.alto / 3.4);
    for (let k = 1; k <= niveles; k++) {
      const u = k / niveles, intensidad = Math.min(1, Math.max(0,(luz.fuerza * 1.16 - u) * 7));
      if (!intensidad) continue;
      const q = p.p(planta[i].x, planta[i].y, u * z), r = p.p(planta[j].x, planta[j].y, u * z);
      c.beginPath(); c.moveTo(q.x,q.y); c.lineTo(r.x,r.y);
      c.strokeStyle = luz.color; c.globalAlpha = intensidad * luz.fuerza * 0.76;
      c.lineWidth = 1.3; c.stroke();
    }
    c.globalAlpha = 1;
  }
  cuadro(c, 16, 20, 24, 28, TONOS_TECHO[b.tono]);
  if (luz && luz.fuerza > 0.9) {
    c.globalAlpha = (luz.fuerza - 0.9) * 7; c.strokeStyle = luz.color; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1;
  }
}
