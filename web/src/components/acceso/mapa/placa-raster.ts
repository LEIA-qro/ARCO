/**
 * Dibujo de la placa del estado en un canvas 2D (sirve igual para un OffscreenCanvas en un worker o
 * para un canvas normal). Recibe todo ya calculado: la parte lineal de la proyección de las capas
 * planas y el origen de cada capa en px del canvas. Sin DOM ni React.
 */

export interface Encargo {
  id: number;
  buffer: number;
  /** tamaño del canvas en px CSS y escala de píxeles */
  cw: number;
  ch: number;
  dpr: number;
  /** parte lineal (2×2) de la proyección de una capa plana */
  L: [number, number, number, number];
  /** origen (px CSS del canvas) de cada capa: suelo, sombra, copias del canto, cara */
  suelo: { x: number; y: number };
  sombra: { x: number; y: number };
  copias: { x: number; y: number }[];
  cara: { x: number; y: number };
  /** opacidad de la retícula fina de 1 km (0–1) */
  fina: number;
  /** centro del estado y de la capital en el plano, para las retículas */
  centroEstado: { x: number; y: number };
  capital: { x: number; y: number };
  oscuro: boolean;
  color: { cara: string; canto: string; tinta: string; suave: string; sombra: string };
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** datos fijos del mapa (se mandan una vez al worker) */
export interface Datos {
  contorno: string;
  limites: string;
  /** 1 km en unidades del plano */
  km: number;
}

/**
 * Pinta la placa. AUTOCONTENIDA a propósito: no usa nada de fuera de su cuerpo (ni imports ni
 * funciones del módulo), porque el worker se arma con su código fuente (`dibujarPlaca.toString()`).
 */
export function dibujarPlaca(ctx: Ctx, e: Encargo, datos: Datos) {
  const reticula = (c: { x: number; y: number }, paso: number, radio: number) => {
    const p = new Path2D();
    const x0 = Math.floor((c.x - radio) / paso) * paso;
    const y0 = Math.floor((c.y - radio) / paso) * paso;
    for (let x = x0; x <= c.x + radio; x += paso) {
      p.moveTo(x, c.y - radio);
      p.lineTo(x, c.y + radio);
    }
    for (let y = y0; y <= c.y + radio; y += paso) {
      p.moveTo(c.x - radio, y);
      p.lineTo(c.x + radio, y);
    }
    return p;
  };
  const g = globalThis as unknown as { __arcoCaminos?: { clave: string; contorno: Path2D; limites: Path2D; gruesa: Path2D; fina: Path2D } };
  const clave = `${e.centroEstado.x},${e.centroEstado.y},${e.capital.x},${e.capital.y}`;
  if (!g.__arcoCaminos || g.__arcoCaminos.clave !== clave) {
    g.__arcoCaminos = {
      clave,
      contorno: new Path2D(datos.contorno),
      limites: new Path2D(datos.limites),
      // retícula de 10 km hasta mucho más allá del encuadre más abierto: el plano llega a todos los bordes
      gruesa: reticula(e.centroEstado, datos.km * 10, 1800),
      fina: reticula(e.capital, datos.km, 320),
    };
  }
  const c = g.__arcoCaminos;
  const [a, b, cc, d] = e.L;
  const en = (p: Path2D, o: { x: number; y: number }) => {
    // los trazos quedan en px de pantalla (grosor constante), no escalados con el mapa
    const q = new Path2D();
    q.addPath(p, new DOMMatrix([a, b, cc, d, o.x, o.y]));
    return q;
  };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, Math.round(e.cw * e.dpr), Math.round(e.ch * e.dpr));
  ctx.setTransform(e.dpr, 0, 0, e.dpr, 0, 0);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // suelo: retícula de 10 km
  ctx.globalAlpha = e.oscuro ? 0.09 : 0.08;
  ctx.strokeStyle = e.color.tinta;
  ctx.lineWidth = 1;
  ctx.stroke(en(c.gruesa, e.suelo));

  // sombra de la placa
  ctx.globalAlpha = e.oscuro ? 0.6 : 0.07;
  ctx.fillStyle = e.color.sombra;
  ctx.fill(en(c.contorno, e.sombra));

  // canto: copias del contorno solo con trazo (un relleno por copia cubriría todo el canvas)
  ctx.globalAlpha = 1;
  ctx.strokeStyle = e.color.canto;
  ctx.lineWidth = 2.5;
  for (const o of e.copias) ctx.stroke(en(c.contorno, o));

  // cara
  const cara = en(c.contorno, e.cara);
  ctx.fillStyle = e.color.cara;
  ctx.fill(cara);
  ctx.globalAlpha = e.oscuro ? 0.25 : 0.3;
  ctx.strokeStyle = e.color.tinta;
  ctx.lineWidth = 1.25;
  ctx.stroke(cara);

  // retícula fina de 1 km sobre la cara (entra con el zoom)
  if (e.fina > 0.01) {
    ctx.globalAlpha = 0.08 * e.fina;
    ctx.strokeStyle = e.color.tinta;
    ctx.lineWidth = 1;
    ctx.stroke(en(c.fina, e.cara));
  }

  // límites municipales
  ctx.globalAlpha = e.oscuro ? 0.16 : 0.35;
  ctx.strokeStyle = e.oscuro ? e.color.tinta : e.color.suave;
  ctx.lineWidth = 1;
  ctx.stroke(en(c.limites, e.cara));
  ctx.globalAlpha = 1;
}

/**
 * Cuerpo del worker que rasteriza la placa fuera del hilo principal, directo en los canvas del display
 * (transferidos con `transferControlToOffscreen`). Autocontenido: se serializa con `toString()`.
 */
function cuerpoWorker(dibujar: typeof dibujarPlaca) {
  let lienzos: OffscreenCanvas[] = [];
  let datos: Datos | null = null;
  const yo = self as unknown as Worker & { requestAnimationFrame?: (cb: () => void) => void };
  yo.onmessage = (ev: MessageEvent) => {
    const m = ev.data;
    if (m.tipo === "lienzos") {
      lienzos = m.canvas;
      datos = m.datos;
      return;
    }
    const e = m.encargo as Encargo;
    const c = lienzos[e.buffer];
    if (!c || !datos) return;
    const w = Math.round(e.cw * e.dpr);
    const h = Math.round(e.ch * e.dpr);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    dibujar(ctx, e, datos);
    // avisar cuando el cuadro del canvas ya se entregó, para que el cambio de búfer no parpadee
    const avisar = () => yo.postMessage({ id: e.id, buffer: e.buffer });
    if (yo.requestAnimationFrame) yo.requestAnimationFrame(avisar);
    else setTimeout(avisar, 16);
  };
}

/** crea el worker desde un Blob con el código de arriba (sin archivo aparte: el sitio es estático) */
export function crearWorker(): Worker | null {
  try {
    const fuente = `(${cuerpoWorker.toString()})(${dibujarPlaca.toString()});`;
    return new Worker(URL.createObjectURL(new Blob([fuente], { type: "text/javascript" })));
  } catch {
    return null;
  }
}
