/**
 * Contrato de datos de la placa del estado y carga de su dibujo. El dibujo vive en web/public/mapa-worker.js
 * (JS plano, del mismo origen) para cumplir la CSP del hub: el Worker se crea con su URL y el respaldo
 * en el hilo principal lo carga como <script>. Recibe todo ya calculado: la parte lineal de la
 * proyección de las capas planas y el origen de cada capa en px del canvas.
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

/** la placa se dibuja con /mapa-worker.js (web/public), el mismo archivo en el worker y en el respaldo */
export const RUTA_WORKER = "/mapa-worker.js";

export type DibujarPlaca = (ctx: Ctx, e: Encargo, datos: Datos) => void;

let cargando: Promise<DibujarPlaca | null> | null = null;

/**
 * Respaldo en el hilo principal: carga /mapa-worker.js como <script> del mismo origen (lo permite
 * `script-src 'self'`) y devuelve su función de dibujo. Sin blob:, data: ni eval.
 */
export function cargarDibujoLocal(): Promise<DibujarPlaca | null> {
  const g = window as unknown as { arcoDibujarPlaca?: DibujarPlaca };
  if (g.arcoDibujarPlaca) return Promise.resolve(g.arcoDibujarPlaca);
  if (!cargando) {
    cargando = new Promise((resolver) => {
      const s = document.createElement("script");
      s.src = RUTA_WORKER;
      s.async = true;
      s.onload = () => resolver(g.arcoDibujarPlaca ?? null);
      s.onerror = () => resolver(null);
      document.head.appendChild(s);
    });
  }
  return cargando;
}
