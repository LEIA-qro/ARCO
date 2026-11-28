import { type Area } from "../../camara";
import { clamp01 } from "../../escena";
import { choca, type Caja } from "../../rotulos";
import { ids, SEDES_VUELO, type SedeVuelo } from "./sedes-vuelo";
import { pintarCanto, pintarCiudad2D, prepararTerreno } from "./maqueta";
import { prepararCiudad, type Ciudad } from "./urbanismo";
import { prepararVolumenes } from "./volumenes";
import { prepararCamara, mezclar as mezcla, type Lente } from "./camara";
import { escribir, fondoRotulo } from "./halo";
import { rotularLegacy, rotulosLegacy, type PinRotulado } from "./rotulos-legacy";
import { crearRecorrido, elevacion, iluminacion, progreso, relieve, suave, VUELO, type EstadoLuz, type Vuelo } from "./partitura";

/**
 * Tinta opcional de un arco (el guion de Acceso la usa para el "no" firmado y los tokens --ok/--blocked).
 * Sin ella el arco se pinta como siempre: verde si es firma, cian si es pulso, rojo al final si se bloquea.
 */
export interface TintaArco {
  /** color #rrggbb de la curva, la cola y la cabeza */
  color?: string;
  /** color #rrggbb del tramo final y la cabeza cuando la consulta se bloquea */
  bloqueo?: string;
  /** trazo punteado (px) de la curva y del núcleo de la cola */
  guiones?: readonly number[];
}

/** `sostener`: segundos que la curva sigue entera tras llegar, antes de apagarse (0 en Acceso) */
export function arco(c: CanvasRenderingContext2D, p: Lente, v: Vuelo, edad: number, reducido: boolean, sostener = 0, tinta: TintaArco = {}) {
  if (edad < 0 || edad > v.duracion + sostener + VUELO.estela) return;
  const fin = progreso(v, edad),
    llegada = edad - v.duracion,
    alpha = 1 - suave((llegada - sostener) / VUELO.estela);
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
  const color = tinta.color ?? (v.firma ? col.firma : col.pulso);
  const rojo = tinta.bloqueo ?? col.bloqueo;
  const guiones = tinta.guiones ? [...tinta.guiones] : [];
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
  c.setLineDash(guiones);
  trazar(trazo, color + "ab", 1.3);
  c.setLineDash([]);
  trazar(cola, energia(color, "14"), VUELO.halo * 1.7);
  trazar(cola, energia(color, "44"), VUELO.halo);
  c.setLineDash(guiones);
  trazar(cola, energia(color, "dc"), 3.2);
  c.setLineDash([]);
  trazar(cola, energia(col.luz, "ff"), VUELO.nucleo);
  if (v.signo === "bloqueo" && llegada >= 0) trazar(segmento(0.84, 1), rojo, 1.8);
  const q = punto(fin),
    r = reducido ? 8 : 17;
  const cabezaColor = v.signo === "bloqueo" && llegada >= 0 ? rojo : color;
  const luz = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
  luz.addColorStop(0, cabezaColor);
  luz.addColorStop(0.23, cabezaColor + "88");
  luz.addColorStop(1, cabezaColor + "00");
  c.fillStyle = luz;
  c.fillRect(q.x - r, q.y - r, r * 2, r * 2);
  c.fillStyle = "#f7ffff";
  c.beginPath();
  c.arc(q.x, q.y, 2.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

/** puntos en pantalla de la curva de un vuelo (los rótulos legacy la esquivan) */
export const curvaDe = (p: Lente, v: Vuelo) => v.muestras.filter((_, i) => i % 2 === 0).map((m) => p.p(m.x, m.y, m.z));

type Punto = ReturnType<Lente["p"]>;
export interface Marca extends EstadoLuz {
  prioridad: number;
  id: SedeVuelo;
  pin: Punto;
  techo: Punto;
  /** opacidad del pin y su rótulo (1 en Acceso); por debajo de 1 el rótulo también es más chico */
  tenue?: number;
  /**
   * marca del pin con forma y color propios (gana sobre `signo`): `visto` ✓, `anillo` ○, `raya` −.
   * El guion de Acceso la usa para distinguir el sí, el "no" firmado y el rechazo por forma, no solo color.
   * El mapa no escribe el estado: no hay subtítulos; el resultado se lee por la marca, su color y su aro.
   */
  marca?: { forma: "visto" | "anillo" | "raya"; color: string };
  /** opacidad (0–1) de la marca, para que aparezca y se borre sin saltos (1 por omisión) */
  realce?: number;
}
// Si varios pines comparten una manzana en pantalla, busca un hueco por filas.
const sitiosRotulo = [
  [0, -13], [1, -6], [-1, -6], [0, 13], [1, 13], [-1, 13],
  ...[33, 53, 73, 93, 113].flatMap((fila) =>
    [-fila, fila].flatMap((dy) => [0, -1, 1].map((lado) => [lado, dy])),
  ),
];
/** dibuja pines y rótulos sin encimarlos; devuelve las cajas ocupadas por los rótulos */
export function rotular(c: CanvasRenderingContext2D, marcas: Marca[], area: Area, font: string, arcos?: { x: number; y: number }[]): Caja[] {
  const cajas: Caja[] = [];
  // prueba: rótulos al estilo del mapa anterior (rotulos-legacy.ts); `?rotulos=neon` deja los de abajo
  const legacy = rotulosLegacy(), pines: PinRotulado[] = [];
  for (const n of marcas.sort((a, b) => b.prioridad - a.prioridad)) {
    const { pin: q, techo } = n;
    if (q.d < 14 || q.x < 3 || q.x > area.w - 3 || q.y < area.seguro.y0 - 15 || q.y > area.seguro.y1) continue;
    const A = n.tenue ?? 1;
    if (A <= 0.01) continue;
    const intensidadPin = mezcla(VUELO.pin.normal, VUELO.pin.activo, n.fuerza);
    const radio = Math.min(6.6, Math.max(3.8, 3.8 + q.escala * 0.4));
    c.save();
    c.globalAlpha = A;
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
    c.globalAlpha = intensidadPin * 0.12 * A;
    c.lineWidth = 7;
    c.stroke();
    c.globalAlpha = intensidadPin * 0.27 * A;
    c.lineWidth = 3.8;
    c.stroke();
    c.globalAlpha = A;
    c.lineWidth = 1.5;
    c.stroke();
    c.beginPath();
    const realce = n.marca ? Math.max(0, Math.min(1, n.realce ?? 1)) : 1;
    // sin palabras, el estado se lee en el pin: un aro del color del estado alrededor y la marca más gruesa
    const tintaEstado = n.marca?.color ?? (n.signo ? VUELO.color[n.signo] : null);
    const k = Math.max(3, radio * 0.62);
    if (tintaEstado) {
      c.strokeStyle = tintaEstado;
      c.globalAlpha = A * realce * 0.9;
      c.lineWidth = 1.6;
      c.arc(q.x, q.y, radio + 2.6, 0, Math.PI * 2);
      c.stroke();
      c.globalAlpha = A * realce * 0.22;
      c.lineWidth = 5;
      c.stroke();
      c.globalAlpha = A;
      c.beginPath();
    }
    c.lineWidth = 2;
    if (n.marca && realce < 1) {
      // el punto de siempre se desvanece mientras entra la marca (y vuelve cuando se borra)
      c.globalAlpha = A * (1 - realce);
      c.fillStyle = n.color;
      c.arc(q.x, q.y, 1.6, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
    }
    if (n.marca) {
      c.globalAlpha = A * realce;
      c.strokeStyle = n.marca.color;
      if (n.marca.forma === "visto") {
        c.moveTo(q.x - k, q.y);
        c.lineTo(q.x - k / 3, q.y + (2 * k) / 3);
        c.lineTo(q.x + k, q.y - (2 * k) / 3);
      } else if (n.marca.forma === "raya") {
        c.moveTo(q.x - k, q.y);
        c.lineTo(q.x + k, q.y);
      } else {
        c.arc(q.x, q.y, k * 0.78, 0, Math.PI * 2);
      }
      c.stroke();
      c.globalAlpha = A;
    } else {
      if (n.signo) c.strokeStyle = VUELO.color[n.signo];
      if (n.signo === "firma") {
        c.moveTo(q.x - k, q.y);
        c.lineTo(q.x - k / 3, q.y + (2 * k) / 3);
        c.lineTo(q.x + k, q.y - (2 * k) / 3);
        c.stroke();
      } else if (n.signo === "bloqueo") {
        c.moveTo(q.x - k, q.y);
        c.lineTo(q.x + k, q.y);
        c.stroke();
      } else {
        c.fillStyle = n.color;
        c.arc(q.x, q.y, 1.6, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (legacy) {
      pines.push({ marca: n, radio });
      c.restore();
      continue;
    }
    const f = Math.min(20, Math.max(12, 12 + 2 * Math.log2(Math.max(1, q.escala)))) * (A < 1 ? 0.86 : 1);
    c.font = "600 " + f + "px " + font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const w = c.measureText(SEDES_VUELO[n.id].rotulo).width;
    const medio = w / 2;
    for (const [lado, fila] of sitiosRotulo) {
      const dx = lado * (w / 2 + 12), dy = fila + Math.sign(fila) * radio;
      const x = Math.max(medio + 6, Math.min(area.w - medio - 6, q.x + dx)),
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
      const trazo = { ancho: 3, color: "#0b151de0" };
      fondoRotulo(c, { x0: x - w / 2, x1: x + w / 2, y0: y - f / 2, y1: y + f / 2 });
      escribir(c, SEDES_VUELO[n.id].rotulo, x, y, f, "#e0e7ed", trazo);
      break;
    }
    c.restore();
  }
  if (legacy) return rotularLegacy(c, pines, area, font, arcos);
  return cajas;
}

export interface Capas {
  /** arcos, pines y rótulos (2D, arriba de todo); también la ciudad 2D si no hay WebGL */
  canvas: HTMLCanvasElement;
  /** el atlas del estado, movido con matrix3d */
  suelo: HTMLCanvasElement;
  /** el canto de la placa (2D, debajo del atlas) */
  canto: HTMLCanvasElement;
  /** los edificios (WebGL2) */
  volumenes: HTMLCanvasElement;
}

let ciudadCompartida: Ciudad | null = null;

/**
 * Lo común a todo escenario neon: la ciudad (se calcula una vez por página y se comparte entre
 * instancias), el atlas del estado, los volúmenes en WebGL (o null: entonces se dibuja la ciudad en 2D)
 * y el manejo de pérdida de contexto. `liberar` suelta el contexto WebGL para otras instancias.
 */
export function prepararMaqueta({ canvas, suelo, canto, volumenes }: Capas) {
  const c = canvas.getContext("2d"), lateral = canto.getContext("2d");
  if (!c || !lateral) return null;
  const ciudad = (ciudadCompartida ??= prepararCiudad());
  const sedes = ciudad.bloques.filter((b) => b.id);
  prepararTerreno(suelo, ciudad);
  let gpu = prepararVolumenes(volumenes, ciudad);
  // perdido el contexto (la GPU se reinició, otro programa la tomó), la ciudad sigue en 2D hasta que vuelva
  const perder = (event: Event) => {
    event.preventDefault();
    gpu = null;
  };
  const restaurar = () => { gpu = prepararVolumenes(volumenes, ciudad); };
  volumenes.addEventListener("webglcontextlost", perder);
  volumenes.addEventListener("webglcontextrestored", restaurar);
  return {
    c, lateral, ciudad, sedes,
    get gpu() { return gpu; },
    liberar() {
      volumenes.removeEventListener("webglcontextlost", perder);
      volumenes.removeEventListener("webglcontextrestored", restaurar);
      gpu?.liberar();
      gpu = null;
    },
  };
}
export type Maqueta = NonNullable<ReturnType<typeof prepararMaqueta>>;

/** ajusta el tamaño de las capas al área (y su densidad de píxeles); devuelve el dpr usado */
export function ajustarCapas({ canvas, canto, volumenes }: Capas, a: Area) {
  const dpr = Math.min(devicePixelRatio || 1, a.w < 530 ? 1.25 : VUELO.dpr);
  for (const capa of [canvas, canto, volumenes]) {
    const ancho = Math.round(a.w * dpr), alto = Math.round(a.h * dpr);
    if (capa.width !== ancho) capa.width = ancho;
    if (capa.height !== alto) capa.height = alto;
  }
  return dpr;
}

export function crearVuelo(canvas: HTMLCanvasElement, suelo: HTMLCanvasElement, canto: HTMLCanvasElement,
  volumenes: HTMLCanvasElement, font: string, semilla?: number) {
  const capas = { canvas, suelo, canto, volumenes };
  const maqueta = prepararMaqueta(capas);
  if (!maqueta) return null;
  const { c, lateral, ciudad, sedes } = maqueta;
  const instante = crearRecorrido(semilla);
  const alturas = new Float32Array(7);
  let area: Area, camara: ReturnType<typeof prepararCamara>, dpr = 1;
  return {
    liberar() {
      maqueta.liberar();
    },
    medir(a: Area) {
      area = a;
      camara = prepararCamara(area);
      dpr = ajustarCapas(capas, a);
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
      if (!maqueta.gpu?.pintar(p, alturas, espesor, estados)) {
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
      rotular(c, marcas, area, font, m.edad >= 0 ? curvaDe(p, v) : undefined);
      if (t < VUELO.general) return "estado";
      if (t < VUELO.general + VUELO.transformar) return "descenso";
      if (m.edad < 0) return "activacion";
      if (m.edad < v.duracion) return v.firma ? "respuesta" : "vuelo";
      return v.signo || "llegada";
    },
  };
}
