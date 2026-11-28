import { MUNICIPIOS } from "../../municipios";
import { CONTORNO } from "../../queretaro";
import { DEMO } from "../../sedes";
import type { Vec, V3 } from "../../escena";
import { VUELO } from "./partitura";
import { ids, SEDES_VUELO, type SedeVuelo } from "./sedes-vuelo";

export interface Bloque extends Vec {
  ancho: number;
  fondo: number;
  alto: number;
  planta: Vec[];
  tono: number;
  grupo: number;
  id?: SedeVuelo;
}
function rectangulo(x: number, y: number, a: number, f: number, angulo: number) {
  const cs = Math.cos(angulo), sn = Math.sin(angulo);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({
    x: x + (i * a * cs - j * f * sn) / 2,
    y: y + (i * a * sn + j * f * cs) / 2,
  }));
}
function ruido(i: number) {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}
export function prepararCiudad() {
  // Máscara cartográfica en memoria para recortar las cuatro esquinas de cada huella.
  const mask = document.createElement("canvas");
  mask.width = 500; mask.height = 550;
  const ctx = mask.getContext("2d")!;
  ctx.scale(0.5, 0.5);
  ctx.fill(new Path2D(CONTORNO));
  const pix = ctx.getImageData(0, 0, mask.width, mask.height).data;
  const dentro = (q: Vec) => q.x >= 0 && q.x < 1000 && q.y >= 0 && q.y < 1100 &&
    pix[(Math.floor(q.y / 2) * mask.width + Math.floor(q.x / 2)) * 4 + 3] > 230;
  const cfg = VUELO.urbanismo;
  const bloques: Bloque[] = ids.map((id, i) => {
    const q = SEDES_VUELO[id];
    return { ...q, id, tono: 2, grupo: i % 5, planta: rectangulo(q.x, q.y, q.ancho, q.fondo, 0) };
  });
  const sedes = bloques.slice();
  const distritos: (Vec & { radio: number })[] = [
    ...DEMO.map((id) => ({ ...SEDES_VUELO[id], radio: cfg.radioSede })),
    ...MUNICIPIOS.map((m) => ({ ...m.c, radio: cfg.radioMunicipio })),
    ...ids.filter((id) => !DEMO.some((s) => s === id)).map((id) => ({ ...SEDES_VUELO[id], radio: cfg.radioMunicipio })),
  ];
  // Núcleos intermedios en las consultas largas. Los centros municipales conservan su lugar real.
  for (const id of DEMO.slice(1)) {
    const a = SEDES_VUELO.sejuve, b = SEDES_VUELO[id];
    for (const u of [0.29, 0.52, 0.76]) {
      const q = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, radio: 44 };
      if (dentro(q) && distritos.every((d) => Math.hypot(d.x - q.x, d.y - q.y) > 46)) distritos.push(q);
    }
  }
  const solares = new Path2D();
  distritos.forEach((centro, k) => {
    const mayor = k < DEMO.length;
    const angulo = mayor ? 0.03 + k * 0.09 : (ruido(k + 2) - 0.5) * 0.95;
    const cs = Math.cos(angulo), sn = Math.sin(angulo);
    const paso = cfg.paso * (mayor ? 1 : 1.18);
    const limite = Math.ceil(centro.radio / paso);
    for (let i = -limite; i <= limite; i++) for (let j = -limite; j <= limite; j++) {
      const seed = 7891 * k + 381 * (i + 13) + 11 * (j + 17);
      const radial = Math.hypot(i * paso * 0.94, j * paso * 1.10) / centro.radio;
      if (radial > 1 || ruido(seed) < 0.045 + radial * 0.12) continue;
      const x = centro.x + (i * cs - j * sn) * paso, y = centro.y + (i * sn + j * cs) * paso;
      if (distritos.slice(0, k).some((d) => Math.hypot(x - d.x, y - d.y) < d.radio * 1.08 + paso)) continue;
      if (sedes.some((b) => Math.abs(b.x - x) < (b.ancho + paso) / 2 + 2 && Math.abs(b.y - y) < (b.fondo + paso) / 2 + 2)) continue;
      const ancho = paso * (0.48 + ruido(seed + 2) * 0.28);
      const fondo = paso * (0.50 + ruido(seed + 3) * 0.24);
      const solar = rectangulo(x, y, paso * 0.86, paso * 0.85, angulo);
      if (!solar.every(dentro)) continue;
      solares.moveTo(solar[0].x, solar[0].y);
      for (const p of solar.slice(1)) solares.lineTo(p.x, p.y);
      solares.closePath();
      const distritoAlto = mayor ? 1 : 0.68;
      const alto = 3.4 + cfg.altura * distritoAlto * (1 - 0.46 * radial) * (0.27 + 1.15 * ruido(seed + 4) ** 1.65);
      bloques.push({ x, y, ancho, fondo, alto, planta: rectangulo(x, y, ancho, fondo, angulo), tono: Math.floor(ruido(seed + 5) * 5), grupo: Math.floor(ruido(seed + 6) * 7) });
    }
  });
  // Lomas bajas entre poblaciones; bases al nivel del atlas y laderas trianguladas.
  const lomas: { p: V3[]; color: string }[] = [];
  for (let i = 0; i < 260; i++) {
    const x = 50 + ruido(i + 1100) * 900, y = 40 + ruido(i + 1600) * 990;
    if (distritos.some((d) => Math.hypot(d.x - x, d.y - y) < d.radio * 1.12 + 25)) continue;
    const r = 14 + 17 * ruido(i + 1800);
    const pie = Array.from({ length: 6 }, (_, j) => {
      const a = j * Math.PI / 3 + 0.9 * ruido(i + 41);
      return { x: x + r * (0.9 + 0.3 * ruido(i + j)) * Math.cos(a), y: y + 0.55 * r * Math.sin(a), z: 0 };
    });
    if (!pie.every(dentro)) continue;
    const pico = { x: x - 0.23 * r, y, z: r * 0.18 };
    for (let j = 0; j < pie.length; j++) {
      lomas.push({ p: [pie[j], pie[(j + 1) % 6], pico], color: ["#68757e", "#53606a", "#3b4752", "#273440", "#303d48", "#53616e"][j] });
    }
  }
  return { bloques, solares, lomas };
}
export type Ciudad = ReturnType<typeof prepararCiudad>;
