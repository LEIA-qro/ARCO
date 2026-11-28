/**
 * La placa del estado como mapa de bits. Pintar el SVG vectorial del estado (contorno, canto, límites,
 * retícula) en cada cuadro de un zoom era lo que trababa: el rasterizado se comía el cuadro (medido:
 * ~1–1.5 s de rasterizado por segundo con rasterizado por software a 2×). Aquí se rasteriza de vez en
 * cuando con una cámara de referencia y, cuadro a cuadro, solo se le aplica una matriz CSS 2D (afín, sin
 * `perspective`) que lleva la cámara de referencia a la actual; como la proyección de una capa plana es
 * afín, la matriz es exacta para la cara. Cada canvas vive en su propia capa de composición
 * (`will-change: transform`): moverlo no re-rasteriza nada.
 *
 * Se vuelve a rasterizar solo si la escala respecto a la referencia sale de [0.72, 1.38], si la retícula
 * fina cambió de opacidad o si el canvas está por dejar de cubrir el panel. El canvas es un cuadrado
 * centrado en el panel de lado 1.2 × su diagonal: el giro de la cámara no lo descubre.
 *
 * El rasterizado va en un worker (OffscreenCanvas) con doble búfer: el hilo principal sigue moviendo el
 * búfer visible y cambia al otro cuando el worker avisa que ya está pintado. Sin OffscreenCanvas, se
 * pinta en el hilo principal (mismo dibujo, placa-raster.ts).
 */
import { type Proyeccion } from "./escena";
import { crearWorker, dibujarPlaca, type Datos, type Encargo } from "./placa-raster";
import { CONTORNO, LIMITES, VISTA } from "./queretaro";

const DATOS: Datos = { contorno: CONTORNO, limites: LIMITES, km: VISTA.esc };
import { ANCLA, DEMO } from "./sedes";

const COPIAS = 7;
const CENTRO_ESTADO = { x: 500, y: 540 };
const CAPITAL = DEMO.reduce((a, id) => ({ x: a.x + ANCLA[id].x / DEMO.length, y: a.y + ANCLA[id].y / DEMO.length }), { x: 0, y: 0 });

type M2 = [number, number, number, number];

interface Ref {
  L: M2;
  /** origen de la cara en px del canvas */
  q0: { x: number; y: number };
  fina: number;
}

const opFina = (cerca: number) => Math.round(Math.min(1, Math.max(0, (cerca - 0.35) / 0.35)) * 20) / 20;

const LIENZOS = new WeakMap<HTMLCanvasElement, Lienzo>();

export class Lienzo {
  /** un canvas solo se puede transferir al worker una vez: se reutiliza el mismo Lienzo por canvas */
  static de(canvas: [HTMLCanvasElement, HTMLCanvasElement], raiz: HTMLElement) {
    let l = LIENZOS.get(canvas[0]);
    if (!l) {
      l = new Lienzo(canvas, raiz);
      LIENZOS.set(canvas[0], l);
    }
    return l;
  }

  private w = 0;
  private h = 0;
  private S = 0;
  private off = { x: 0, y: 0 };
  private dpr = 1;
  private refs: (Ref | null)[] = [null, null];
  private activo = -1;
  private pendiente: { id: number; ref: Ref } | null = null;
  private sigId = 0;
  private sucio = true;
  private worker: Worker | null = null;
  private ultimo: { P: Proyeccion; cerca: number } | null = null;
  /** rasterizados hechos (para medir) */
  rasterizados = 0;

  private constructor(
    private canvas: [HTMLCanvasElement, HTMLCanvasElement],
    private raiz: HTMLElement,
  ) {
    const offscreen = typeof OffscreenCanvas !== "undefined" && "transferControlToOffscreen" in HTMLCanvasElement.prototype;
    if (offscreen) {
      this.worker = crearWorker();
      if (this.worker) {
        const off = canvas.map((c) => c.transferControlToOffscreen());
        this.worker.postMessage({ tipo: "lienzos", canvas: off, datos: DATOS }, off);
        this.worker.onmessage = (ev: MessageEvent<{ id: number; buffer: number }>) => this.listo(ev.data.id, ev.data.buffer);
      }
    }
    for (const c of canvas) c.style.visibility = "hidden";
  }

  destruir() {
    this.worker?.terminate();
  }

  tamano(w: number, h: number) {
    if (w === this.w && h === this.h) return;
    this.w = w;
    this.h = h;
    this.S = Math.ceil(Math.hypot(w, h) * 1.2);
    this.off = { x: (w - this.S) / 2, y: (h - this.S) / 2 };
    this.dpr = Math.min(1.25, window.devicePixelRatio || 1);
    for (const c of this.canvas) {
      c.style.width = `${this.S}px`;
      c.style.height = `${this.S}px`;
      if (!this.worker) {
        c.width = Math.round(this.S * this.dpr);
        c.height = Math.round(this.S * this.dpr);
      }
    }
    this.refs = [null, null];
    this.activo = -1;
    this.pendiente = null;
    for (const c of this.canvas) c.style.visibility = "hidden";
    this.sucio = true;
  }

  /** el tema cambió: hay que volver a pintar con los colores nuevos */
  invalidar() {
    this.sucio = true;
    if (this.ultimo) this.actualizar(this.ultimo.P, this.ultimo.cerca);
  }

  /** `cerca`: 0 en el estado, 1 en la zona (para la retícula fina) */
  actualizar(P: Proyeccion, cerca: number) {
    if (!this.w) return;
    this.ultimo = { P, cerca };
    const ref = this.activo >= 0 ? this.refs[this.activo] : null;
    const hace = !ref || this.sucio || this.necesita(ref, P, cerca);
    if (hace && !this.pendiente) this.encargar(P, cerca);
    this.colocar(P);
  }

  /** aplica la matriz CSS al búfer visible */
  private colocar(P: Proyeccion) {
    if (this.activo < 0) return;
    const ref = this.refs[this.activo]!;
    const L = P.lineal;
    const o = P.p(0, 0, P.grosor);
    const M = multiplicar(L, invertir(ref.L));
    // q (px del canvas) → panel: p = M·q + t, con t = o − M·q0
    const tx = o.x - (M[0] * ref.q0.x + M[2] * ref.q0.y);
    const ty = o.y - (M[1] * ref.q0.x + M[3] * ref.q0.y);
    this.canvas[this.activo].style.transform = `matrix(${M[0].toFixed(5)},${M[1].toFixed(5)},${M[2].toFixed(5)},${M[3].toFixed(5)},${tx.toFixed(2)},${ty.toFixed(2)})`;
  }

  private necesita(ref: Ref, P: Proyeccion, cerca: number) {
    if (Math.abs(opFina(cerca) - ref.fina) > 0.2) return true;
    const L = P.lineal;
    const M = multiplicar(L, invertir(ref.L));
    const s = Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]));
    if (s < 0.72 || s > 1.38) return true;
    // ¿las esquinas del panel siguen dentro del canvas, con holgura?
    const o = P.p(0, 0, P.grosor);
    const Mi = invertir(M);
    const tx = o.x - (M[0] * ref.q0.x + M[2] * ref.q0.y);
    const ty = o.y - (M[1] * ref.q0.x + M[3] * ref.q0.y);
    const holgura = (this.S - Math.hypot(this.w, this.h)) / 4;
    for (const [px, py] of [
      [0, 0],
      [this.w, 0],
      [0, this.h],
      [this.w, this.h],
    ]) {
      const qx = Mi[0] * (px - tx) + Mi[2] * (py - ty);
      const qy = Mi[1] * (px - tx) + Mi[3] * (py - ty);
      if (qx < holgura || qy < holgura || qx > this.S - holgura || qy > this.S - holgura) return true;
    }
    return false;
  }

  private encargar(P: Proyeccion, cerca: number) {
    this.sucio = false;
    this.rasterizados++;
    const buffer = this.activo === 0 ? 1 : 0;
    const L = [...P.lineal] as M2;
    const capa = (z: number, dx = 0, dy = 0) => {
      const o = P.p(0, 0, z);
      return { x: o.x - this.off.x + dx, y: o.y - this.off.y + dy };
    };
    const est = getComputedStyle(this.raiz);
    const v = (n: string) => est.getPropertyValue(n).trim();
    const oscuro = !!this.raiz.closest(".dark");
    const encargo: Encargo = {
      id: ++this.sigId,
      buffer,
      cw: this.S,
      ch: this.S,
      dpr: this.dpr,
      L,
      suelo: capa(0),
      sombra: capa(0, 12, 14),
      copias: Array.from({ length: COPIAS }, (_, i) => capa((P.grosor * i) / (COPIAS - 1))),
      cara: capa(P.grosor),
      fina: opFina(cerca),
      centroEstado: CENTRO_ESTADO,
      capital: CAPITAL,
      oscuro,
      color: {
        cara: oscuro ? v("--muted") : v("--background"),
        canto: oscuro ? v("--secondary") : v("--input"),
        tinta: v("--foreground"),
        suave: v("--muted-foreground"),
        sombra: oscuro ? v("--background") : v("--foreground"),
      },
    };
    const ref: Ref = { L, q0: encargo.cara, fina: encargo.fina };
    if (this.worker) {
      this.pendiente = { id: encargo.id, ref };
      this.worker.postMessage({ tipo: "pintar", encargo });
      return;
    }
    // sin worker: en el hilo principal
    const ctx = this.canvas[buffer].getContext("2d");
    if (!ctx) return;
    dibujarPlaca(ctx, encargo, DATOS);
    this.pendiente = { id: encargo.id, ref };
    this.listo(encargo.id, buffer);
  }

  private listo(id: number, buffer: number) {
    if (!this.pendiente || this.pendiente.id !== id) return;
    this.refs[buffer] = this.pendiente.ref;
    this.pendiente = null;
    const antes = this.activo;
    this.activo = buffer;
    if (this.ultimo) this.colocar(this.ultimo.P);
    this.canvas[buffer].style.visibility = "visible";
    if (antes >= 0 && antes !== buffer) this.canvas[antes].style.visibility = "hidden";
    // si mientras tanto la cámara ya pidió otro, se encarga en el siguiente cuadro
  }
}

function invertir(m: readonly number[]): M2 {
  const det = m[0] * m[3] - m[1] * m[2];
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det];
}

/** A·B en notación [a, b, c, d] (columnas: (a, b) y (c, d)) */
function multiplicar(A: readonly number[], B: readonly number[]): M2 {
  return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3]];
}
