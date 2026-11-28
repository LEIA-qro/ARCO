/**
 * Cómo se separa del fondo el texto de un rótulo del mapa neon (los dos estilos: legacy y maqueta).
 * Se elige por URL para comparar, sin recompilar:
 * - `?halo=sombra` (por omisión): sin trazo; una sombra difusa bajo el texto. La sombra se pinta una vez
 *   por texto a un lienzo chico en caché y cada cuadro solo se copia (`drawImage`): `shadowBlur` por
 *   cuadro es caro. El texto va encima con `fillText`, nítido y en su posición exacta.
 * - `?halo=placa`: placa redondeada translúcida detrás del rótulo, sin borde.
 * - `?halo=velo`: degradado radial oscuro muy difuminado detrás del rótulo, sin forma de placa.
 * - `?halo=ninguno`: texto a secas (referencia).
 * - `?halo=trazo`: el contorno original de cada estilo (referencia de cómo estaba).
 */
export type Halo = "sombra" | "placa" | "velo" | "ninguno" | "trazo";
const HALOS: readonly Halo[] = ["sombra", "placa", "velo", "ninguno", "trazo"];

let elegido: Halo | null = null;
export function haloElegido(): Halo {
  if (typeof location === "undefined") return "sombra";
  if (!elegido) {
    const q = new URLSearchParams(location.search).get("halo") as Halo | null;
    elegido = q && HALOS.includes(q) ? q : "sombra";
  }
  return elegido;
}

/** valores de cada variante, en px de pantalla */
export const HALO = {
  /** dos pasadas: una ancha que oscurece la zona y una corta que despega la letra */
  sombra: { color: "#04080b", pasadas: [{ blur: 13, veces: 3 }, { blur: 4, veces: 2 }] },
  placa: { color: "#070b0fa3", dx: 7, dy: 4, radio: 7 },
  velo: { centro: "#05090cd9", medio: "#05090c94", dx: 2.1, dy: 3.1 },
} as const;

export interface Bloque {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** lo que va DETRÁS de un rótulo completo (sigla y segunda línea): placa o velo. Se llama antes del texto */
export function fondoRotulo(c: CanvasRenderingContext2D, b: Bloque) {
  const halo = haloElegido();
  if (halo === "placa") {
    const { color, dx, dy, radio } = HALO.placa;
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(b.x0 - dx, b.y0 - dy, b.x1 - b.x0 + 2 * dx, b.y1 - b.y0 + 2 * dy, radio);
    c.fill();
  } else if (halo === "velo") {
    const { centro, medio, dx, dy } = HALO.velo;
    const w = b.x1 - b.x0, h = b.y1 - b.y0;
    c.save();
    // elipse: el degradado es un círculo unitario estirado a la forma del rótulo
    c.translate((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2);
    c.scale((w / 2 + h) * dx * 0.62, (h / 2) * dy);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, centro);
    g.addColorStop(0.45, medio);
    g.addColorStop(1, "#05090c00");
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
}

interface Sprite {
  lienzo: HTMLCanvasElement;
  /** margen alrededor del texto, px de pantalla */
  margen: number;
  ancho: number;
}
const sombras = new Map<string, Sprite>();
/** diagnóstico: cuántas sombras se han pintado de verdad (no copiado) */
export const sombrasPintadas = () => sombras.size;

function sombraDe(c: CanvasRenderingContext2D, texto: string, f: number, dpr: number): Sprite | null {
  // mientras la fuente no carga no se guarda nada: la sombra tendría la forma de la fuente de respaldo
  const lista = typeof document === "undefined" || !document.fonts || document.fonts.check(c.font);
  const clave = [c.font, c.letterSpacing, c.textBaseline, dpr, texto].join("|");
  const previa = sombras.get(clave);
  if (previa) return previa;
  const { color, pasadas } = HALO.sombra;
  const margen = Math.ceil(pasadas[0].blur * 1.6);
  const ancho = c.measureText(texto).width;
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.ceil((ancho + 2 * margen) * dpr);
  lienzo.height = Math.ceil((2 * f + 2 * margen) * dpr);
  const s = lienzo.getContext("2d");
  if (!s) return null;
  s.scale(dpr, dpr);
  s.font = c.font;
  s.letterSpacing = c.letterSpacing;
  s.textBaseline = c.textBaseline;
  s.textAlign = "left";
  s.fillStyle = "#000";
  s.shadowColor = color;
  // el texto se pinta fuera del lienzo y solo su sombra cae dentro (el desplazamiento no se escala)
  const LEJOS = 4096;
  s.shadowOffsetX = LEJOS * dpr;
  for (const p of pasadas) {
    s.shadowBlur = p.blur * dpr;
    for (let i = 0; i < p.veces; i++) s.fillText(texto, margen - LEJOS, margen + f);
  }
  const sprite = { lienzo, margen, ancho };
  if (lista) {
    if (sombras.size > 400) sombras.clear();
    sombras.set(clave, sprite);
  }
  return sprite;
}

/**
 * Escribe `texto` en (x, y) con la fuente, alineación y línea base ya puestas en `c`, separado del fondo
 * según la variante. `f`: cuerpo en px. `trazo`: el contorno original del estilo (solo con `?halo=trazo`).
 */
export function escribir(c: CanvasRenderingContext2D, texto: string, x: number, y: number, f: number, color: string, trazo: { ancho: number; color: string }) {
  const halo = haloElegido();
  if (halo === "trazo") {
    c.lineJoin = "round";
    c.lineWidth = trazo.ancho;
    c.strokeStyle = trazo.color;
    c.strokeText(texto, x, y);
  } else if (halo === "sombra") {
    const dpr = c.getTransform().a || 1;
    const s = sombraDe(c, texto, f, dpr);
    if (s) {
      const ox = c.textAlign === "center" ? x - s.ancho / 2 : c.textAlign === "right" || c.textAlign === "end" ? x - s.ancho : x;
      c.drawImage(s.lienzo, ox - s.margen, y - f - s.margen, s.lienzo.width / dpr, s.lienzo.height / dpr);
    }
  }
  c.fillStyle = color;
  c.fillText(texto, x, y);
}
