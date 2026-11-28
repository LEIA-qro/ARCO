import { type Area } from "../../camara";
import { clamp01 } from "../../escena";
import { choca, type Caja } from "../../rotulos";
import { ids, SEDES_VUELO, type SedeVuelo } from "./sedes-vuelo";
import { pintarCanto, pintarCiudad2D, prepararTerreno } from "./maqueta";
import { prepararCiudad } from "./urbanismo";
import { prepararVolumenes } from "./volumenes";
import { prepararCamara, mezclar as mezcla, type Lente } from "./camara";
import { crearRecorrido, elevacion, iluminacion, progreso, relieve, suave, VUELO, type EstadoLuz, type Vuelo } from "./partitura";

function arco(c: CanvasRenderingContext2D, p: Lente, v: Vuelo, edad: number, reducido: boolean) {
  if (edad < 0 || edad > v.duracion + VUELO.estela) return;
  const fin = progreso(v, edad),
    llegada = edad - v.duracion,
    alpha = 1 - suave(llegada / VUELO.estela);
  const n = v.muestras.length - 1;
  const punto = (u: number) => {
    const f = clamp01(u) * n,
      k = Math.min(n - 1, Math.floor(f)),
      a = v.muestras[k],
      b = v.muestras[k + 1],
      s = f - k;
    return p.p(mezcla(a.x, b.x, s), mezcla(a.y, b.y, s), mezcla(a.z, b.z, s));
  };
  function segmento(inicio: number, fin: number) {
    const path = new Path2D(),
      q = punto(inicio);
    let visible = q.d > 12;
    if (visible) path.moveTo(q.x, q.y);
    for (let i = Math.ceil(inicio * n); i < fin * n; i++) {
      const vtx = v.muestras[i],
        b = p.p(vtx.x, vtx.y, vtx.z);
      if (b.d > 12) {
        if (visible) path.lineTo(b.x, b.y);
        else path.moveTo(b.x, b.y);
      }
      visible = b.d > 12;
    }
    const b = punto(fin);
    if (visible && b.d > 12) path.lineTo(b.x, b.y);
    return path;
  }
  const trazo = segmento(0, fin),
    cola = segmento(Math.max(0, fin - VUELO.cola), fin);
  const col = VUELO.color;
  const color = v.firma ? col.firma : col.pulso;
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  c.globalAlpha = alpha;
  function trazar(path: Path2D, color: string | CanvasGradient, ancho: number) {
    c.strokeStyle = color;
    c.lineWidth = ancho;
    c.stroke(path);
  }
  const origenCola = punto(Math.max(0, fin - VUELO.cola)),
    cabeza = punto(fin);
  const energia = (rgb: string, intensidad: string) => {
    if (fin < 0.001) return rgb + intensidad;
    const grad = c.createLinearGradient(origenCola.x, origenCola.y, cabeza.x, cabeza.y);
    grad.addColorStop(0, rgb + "00");
    grad.addColorStop(0.38, rgb + intensidad);
    grad.addColorStop(1, rgb + intensidad);
    return grad;
  };
  trazar(trazo, color + "ab", 1.3);
  trazar(cola, energia(color, "14"), VUELO.halo * 1.7);
  trazar(cola, energia(color, "44"), VUELO.halo);
  trazar(cola, energia(color, "dc"), 3.2);
  trazar(cola, energia(col.luz, "ff"), VUELO.nucleo);
  if (v.signo === "bloqueo" && llegada >= 0) trazar(segmento(0.84, 1), col.bloqueo, 1.8);
  const q = punto(fin),
    r = reducido ? 8 : 17;
  const tinta = v.signo === "bloqueo" && llegada >= 0 ? col.bloqueo : color;
  const luz = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
  luz.addColorStop(0, tinta);
  luz.addColorStop(0.23, tinta + "88");
  luz.addColorStop(1, tinta + "00");
  c.fillStyle = luz;
  c.fillRect(q.x - r, q.y - r, r * 2, r * 2);
  c.fillStyle = "#f7ffff";
  c.beginPath();
  c.arc(q.x, q.y, 2.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

type Punto = ReturnType<Lente["p"]>;
interface Marca extends EstadoLuz {
  prioridad: number;
  id: SedeVuelo;
  pin: Punto;
  techo: Punto;
}
// Si varios pines comparten una manzana en pantalla, busca un hueco por filas.
const sitiosRotulo = [
  [0, -13], [1, -6], [-1, -6], [0, 13], [1, 13], [-1, 13],
  ...[33, 53, 73, 93, 113].flatMap((fila) =>
    [-fila, fila].flatMap((dy) => [0, -1, 1].map((lado) => [lado, dy])),
  ),
];
function rotular(c: CanvasRenderingContext2D, marcas: Marca[], area: Area, font: string) {
  const cajas: Caja[] = [];
  for (const n of marcas.sort((a, b) => b.prioridad - a.prioridad)) {
    const { pin: q, techo } = n;
    if (q.d < 14 || q.x < 3 || q.x > area.w - 3 || q.y < area.seguro.y0 - 15 || q.y > area.seguro.y1) continue;
    const intensidadPin = mezcla(VUELO.pin.normal, VUELO.pin.activo, n.fuerza);
    const radio = Math.min(6.6, Math.max(3.8, 3.8 + q.escala * 0.4));
    c.save();
    c.globalAlpha = 1;
    c.strokeStyle = n.color;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(techo.x, techo.y);
    c.lineTo(q.x, q.y);
    c.stroke();
    c.beginPath();
    c.arc(q.x, q.y, radio, 0, Math.PI * 2);
    c.fillStyle = "#0a1c25";
    c.fill();
    c.globalAlpha = intensidadPin * 0.12;
    c.lineWidth = 7;
    c.stroke();
    c.globalAlpha = intensidadPin * 0.27;
    c.lineWidth = 3.8;
    c.stroke();
    c.globalAlpha = 1;
    c.lineWidth = 1.5;
    c.stroke();
    c.beginPath();
    if (n.signo) c.strokeStyle = VUELO.color[n.signo];
    if (n.signo === "firma") {
      c.moveTo(q.x - 3, q.y);
      c.lineTo(q.x - 1, q.y + 2);
      c.lineTo(q.x + 3, q.y - 2);
      c.stroke();
    } else if (n.signo === "bloqueo") {
      c.moveTo(q.x - 3, q.y);
      c.lineTo(q.x + 3, q.y);
      c.stroke();
    } else {
      c.fillStyle = n.color;
      c.arc(q.x, q.y, 1.6, 0, Math.PI * 2);
      c.fill();
    }
    const f = Math.min(20, Math.max(12, 12 + 2 * Math.log2(Math.max(1, q.escala))));
    c.font = "600 " + f + "px " + font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const w = c.measureText(SEDES_VUELO[n.id].rotulo).width;
    for (const [lado, fila] of sitiosRotulo) {
      const dx = lado * (w / 2 + 12), dy = fila + Math.sign(fila) * radio;
      const x = Math.max(w / 2 + 6, Math.min(area.w - w / 2 - 6, q.x + dx)),
        y = q.y + dy;
      const caja = { x0: x - w / 2 - 4, x1: x + w / 2 + 4, y0: y - f / 2 - 2, y1: y + f / 2 + 2 };
      if (caja.y0 < area.seguro.y0 - 8 || caja.y1 > area.seguro.y1 || cajas.some((b) => choca(b, caja))) continue;
      cajas.push(caja);
      if (Math.abs(dy) > 30) {
        c.strokeStyle = "#96a5af99";
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(q.x, q.y + Math.sign(dy) * radio);
        c.lineTo(x, y - Math.sign(dy) * (f / 2 + 2));
        c.stroke();
      }
      c.lineWidth = 3;
      c.lineJoin = "round";
      c.strokeStyle = "#0b151de0";
      c.strokeText(SEDES_VUELO[n.id].rotulo, x, y);
      c.fillStyle = "#e0e7ed";
      c.fillText(SEDES_VUELO[n.id].rotulo, x, y);
      break;
    }
    c.restore();
  }
}

export function crearVuelo(canvas: HTMLCanvasElement, suelo: HTMLCanvasElement, canto: HTMLCanvasElement,
  volumenes: HTMLCanvasElement, font: string, semilla?: number) {
  const c = canvas.getContext("2d"), lateral = canto.getContext("2d");
  if (!c || !lateral) return null;
  const instante = crearRecorrido(semilla);
  const ciudad = prepararCiudad();
  const sedes = ciudad.bloques.filter((b) => b.id);
  prepararTerreno(suelo, ciudad);
  let gpu = prepararVolumenes(volumenes, ciudad);
  const perder = (event: Event) => event.preventDefault();
  const restaurar = () => { gpu = prepararVolumenes(volumenes, ciudad); };
  volumenes.addEventListener("webglcontextlost", perder);
  volumenes.addEventListener("webglcontextrestored", restaurar);
  const alturas = new Float32Array(7);
  let area: Area, camara: ReturnType<typeof prepararCamara>, dpr = 1;
  return {
    liberar() {
      volumenes.removeEventListener("webglcontextlost", perder);
      volumenes.removeEventListener("webglcontextrestored", restaurar);
      gpu?.liberar();
    },
    medir(a: Area) {
      area = a;
      camara = prepararCamara(area);
      dpr = Math.min(devicePixelRatio || 1, a.w < 530 ? 1.25 : VUELO.dpr);
      for (const capa of [canvas, canto, volumenes]) {
        const ancho = Math.round(a.w * dpr), alto = Math.round(a.h * dpr);
        if (capa.width !== ancho) capa.width = ancho;
        if (capa.height !== alto) capa.height = alto;
      }
    },
    pintar(t: number, reducido: boolean) {
      const m = instante(t), v = m.actual, p = camara(t, reducido, m);
      const espesor = relieve(t);
      suelo.style.transform = "matrix3d(" + p.matriz.join(",") + ")";
      lateral.setTransform(dpr, 0, 0, dpr, 0, 0);
      pintarCanto(lateral, p, espesor, area.w, area.h);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, area.w, area.h);
      for (let i = 0; i < alturas.length; i++) alturas[i] = elevacion(t, i);
      const estados = ids.map((id) => iluminacion(id, m, t));
      if (!gpu?.pintar(p, alturas, espesor, estados)) {
        pintarCiudad2D(c, p, ciudad, alturas, espesor, new Map(ids.map((id, i) => [id, estados[i]])), area.w, area.h);
      }
      const marcas: Marca[] = [];
      for (const b of sedes) {
        const id = b.id!;
        const i = ids.findIndex((s) => s === id);
        const fuerza = estados[i];
        const z = b.alto * alturas[b.grupo];
        const techo = p.p(b.x, b.y, z), pin = p.p(b.x, b.y, z + 6);
        marcas.push({
          ...fuerza, id, pin, techo,
          prioridad: (id === v.hasta || id === v.desde ? 4 : 0) + fuerza.fuerza,
        });
      }
      if (m.anterior) arco(c, p, m.anterior, m.edadAnterior, reducido);
      arco(c, p, v, m.edad, reducido);
      rotular(c, marcas, area, font);
      if (t < VUELO.general) return "estado";
      if (t < VUELO.general + VUELO.transformar) return "descenso";
      if (m.edad < 0) return "activacion";
      if (m.edad < v.duracion) return v.firma ? "respuesta" : "vuelo";
      return v.signo || "llegada";
    },
  };
}
