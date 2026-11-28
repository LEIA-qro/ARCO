/**
 * CAPTCHA SIMULADO para la web de demostración, que corre sin backend.
 *
 * NO ES UN CONTROL DE SEGURIDAD. El desafío y su respuesta se generan y se guardan en esta misma
 * página: cualquier script que corra aquí los puede leer. Existe solo para que la demostración se
 * vea y se use igual que el sistema real (mismo aspecto, mismas reglas de vencimiento y de un solo
 * uso). Con el hub (`?fuente=hub`) la web usa siempre el desafío del servidor (`captcha.ts`).
 *
 * El dibujo se parece al del nodo (5 caracteres de un alfabeto sin ambiguos, trazados como paths,
 * con rotación, desplazamiento y ruido, tinta oscura sobre fondo transparente), pero es SVG: el nodo
 * entrega un PNG (`node/captcha_png.py`) y el componente acepta los dos como `data:` URI.
 */
import { CaptchaError, type CaptchaCodigo, type Desafio, type FuenteCaptcha, type PaseCaptcha, type PropositoCaptcha, type TipoCaptcha } from "./captcha";

/** Sin 0/O, 1/I/L, 2/Z, 5/S, 6/G, 8/B. */
export const ALFABETO = "ACDEFHJKMNPRTUVWXY3479";
export const LARGO = 5;
export const VIGENCIA_S = 120;

type Pt = [number, number];
type Trazo = Pt[];

/** Arco de elipse de `a0` a `a1` grados (y hacia abajo). */
function arco(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, pasos = 10): Trazo {
  const out: Trazo = [];
  for (let i = 0; i <= pasos; i++) {
    const a = ((a0 + ((a1 - a0) * i) / pasos) * Math.PI) / 180;
    out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
  }
  return out;
}

/** Glifos de trazo en una rejilla de 10 × 14. */
const GLIFOS: Record<string, Trazo[]> = {
  A: [[[0, 14], [5, 0], [10, 14]], [[2.2, 8.5], [7.8, 8.5]]],
  C: [arco(5.5, 7, 4.5, 7, 45, 315)],
  D: [[[1, 14], [1, 0], [4, 0], ...arco(4, 7, 5, 7, 270, 450), [1, 14]]],
  E: [[[9, 0], [1, 0], [1, 14], [9, 14]], [[1, 7], [7, 7]]],
  F: [[[9, 0], [1, 0], [1, 14]], [[1, 7], [7, 7]]],
  H: [[[1, 0], [1, 14]], [[9, 0], [9, 14]], [[1, 7], [9, 7]]],
  J: [[[3, 0], [9, 0]], [[7, 0], [7, 10], ...arco(4, 10, 3, 4, 0, 180)]],
  K: [[[1, 0], [1, 14]], [[9, 0], [1, 8]], [[3.5, 5.8], [9, 14]]],
  M: [[[0, 14], [1, 0], [5, 9], [9, 0], [10, 14]]],
  N: [[[1, 14], [1, 0], [9, 14], [9, 0]]],
  P: [[[1, 14], [1, 0], [5, 0], ...arco(5, 4, 4, 4, 270, 450), [1, 8]]],
  R: [[[1, 14], [1, 0], [5, 0], ...arco(5, 4, 4, 4, 270, 450), [1, 8]], [[5, 8], [9, 14]]],
  T: [[[0, 0], [10, 0]], [[5, 0], [5, 14]]],
  U: [[[1, 0], [1, 9], ...arco(5, 9, 4, 5, 180, 0), [9, 0]]],
  V: [[[0, 0], [5, 14], [10, 0]]],
  W: [[[0, 0], [2.5, 14], [5, 5], [7.5, 14], [10, 0]]],
  X: [[[1, 0], [9, 14]], [[9, 0], [1, 14]]],
  Y: [[[0, 0], [5, 7], [10, 0]], [[5, 7], [5, 14]]],
  "3": [arco(5, 3.6, 4, 3.6, 200, 450), arco(5, 10.4, 4.5, 3.6, 270, 520)],
  "4": [[[7, 14], [7, 0], [0, 10], [10, 10]]],
  "7": [[[0, 0], [10, 0], [4, 14]]],
  "9": [arco(5, 4.5, 4, 4.5, 0, 360, 14), [[9, 4.5], [7.5, 14]]],
};

const NUMEROS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho"];

export type Azar = () => number;

/** Azar del navegador (no hace falta que sea criptográfico: esto no protege nada). */
const azarPorDefecto: Azar = () => {
  const b = new Uint32Array(1);
  globalThis.crypto.getRandomValues(b);
  return b[0] / 2 ** 32;
};

const entre = (r: Azar, a: number, b: number) => a + (b - a) * r();
const f1 = (n: number) => n.toFixed(1);

export function respuestaAleatoria(r: Azar): string {
  let s = "";
  for (let i = 0; i < LARGO; i++) s += ALFABETO[Math.floor(r() * ALFABETO.length)];
  return s;
}

/** SVG del desafío. Tinta oscura sobre fondo transparente (el componente lo invierte en oscuro). */
export function dibujar(texto: string, r: Azar): string {
  const W = 220;
  const H = 72;
  const tintas = ["#1A1E36", "#242B57", "#2B3A55"];
  const partes: string[] = [];

  // ruido de fondo: curvas finas que cruzan
  for (let i = 0; i < 4; i++) {
    const y0 = entre(r, 8, H - 8);
    const y1 = entre(r, 8, H - 8);
    partes.push(
      `<path d="M0 ${f1(y0)} C${f1(entre(r, 40, 90))} ${f1(entre(r, 0, H))} ${f1(entre(r, 130, 180))} ${f1(entre(r, 0, H))} ${W} ${f1(y1)}" stroke="${tintas[i % 3]}" stroke-width="${f1(entre(r, 0.8, 1.6))}" fill="none" opacity="0.55"/>`,
    );
  }
  for (let i = 0; i < 26; i++) {
    partes.push(`<circle cx="${f1(entre(r, 0, W))}" cy="${f1(entre(r, 0, H))}" r="${f1(entre(r, 0.6, 1.5))}" fill="${tintas[i % 3]}" opacity="0.5"/>`);
  }

  // glifos
  const paso = (W - 30) / texto.length;
  [...texto].forEach((c, i) => {
    const esc = entre(r, 2.3, 2.8);
    const x = 15 + i * paso + entre(r, -3, 3);
    const y = (H - 14 * esc) / 2 + entre(r, -5, 5);
    const rot = entre(r, -20, 20);
    const sesgo = entre(r, -12, 12);
    const d = (GLIFOS[c] ?? [])
      .map((t) => t.map(([px, py], k) => `${k ? "L" : "M"}${f1(px + entre(r, -0.35, 0.35))} ${f1(py + entre(r, -0.35, 0.35))}`).join(""))
      .join("");
    partes.push(
      `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(rot)} 15 18) skewX(${f1(sesgo)}) scale(${esc.toFixed(2)})" d="${d}" stroke="${tintas[i % 3]}" stroke-width="${f1(entre(r, 0.95, 1.2))}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    );
  });

  // un trazo más grueso por encima del texto
  const yA = entre(r, 24, 48);
  partes.push(
    `<path d="M4 ${f1(yA)} Q${f1(W / 2)} ${f1(entre(r, 0, H))} ${W - 4} ${f1(entre(r, 24, 48))}" stroke="#242B57" stroke-width="1.8" fill="none" opacity="0.7"/>`,
  );

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${partes.join("")}</svg>`;
}

function aDataUri(svg: string): string {
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}

function pregunta(r: Azar): { prompt: string; respuesta: string } {
  const a = 1 + Math.floor(r() * 9);
  const b = 1 + Math.floor(r() * 9);
  if (r() < 0.5 || a === b) return { prompt: `¿Cuánto es ${NUMEROS[a]} más ${NUMEROS[b]}?`, respuesta: String(a + b) };
  const [x, y] = a > b ? [a, b] : [b, a];
  return { prompt: `¿Cuánto es ${NUMEROS[x]} menos ${NUMEROS[y]}?`, respuesta: String(x - y) };
}

function normalizar(kind: TipoCaptcha, v: string): string {
  const s = v.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "").toUpperCase();
  if (kind === "texto") {
    const i = NUMEROS.map((n) => n.normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase()).indexOf(s);
    return i >= 0 ? String(i) : s;
  }
  return s;
}

export interface SimuladorCaptcha extends FuenteCaptcha {
  readonly modo: "simulado";
  /** Lo que haría el nodo en el login: consume el desafío salga como salga. null = correcto. */
  comprobar(id: string | null | undefined, respuesta: string | null | undefined, purpose: PropositoCaptcha): CaptchaCodigo | null;
}

export function crearSimuladorCaptcha(opts: { now?: () => number; azar?: Azar; latenciaMs?: number } = {}): SimuladorCaptcha {
  const now = opts.now ?? Date.now;
  const r = opts.azar ?? azarPorDefecto;
  const latencia = opts.latenciaMs ?? 0;
  const vivos = new Map<string, { respuesta: string; purpose: PropositoCaptcha; kind: TipoCaptcha; vence: number }>();
  const espera = () => (latencia ? new Promise<void>((ok) => setTimeout(ok, latencia)) : Promise.resolve());

  const nuevoId = () => {
    let s = "sim-";
    for (let i = 0; i < 24; i++) s += "abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(r() * 36)];
    return s;
  };

  function comprobar(id: string | null | undefined, respuesta: string | null | undefined, purpose: PropositoCaptcha): CaptchaCodigo | null {
    if (!id || respuesta == null || !respuesta.trim()) return "CAPTCHA_REQUIRED";
    const d = vivos.get(id);
    if (!d) return "CAPTCHA_USED";
    vivos.delete(id); // un solo uso, salga como salga
    if (d.vence <= now()) return "CAPTCHA_EXPIRED";
    if (d.purpose !== purpose) return "CAPTCHA_INVALID";
    return normalizar(d.kind, respuesta) === d.respuesta ? null : "CAPTCHA_INVALID";
  }

  return {
    modo: "simulado",
    comprobar,
    async pedir(purpose, kind) {
      await espera();
      for (const [k, v] of vivos) if (v.vence <= now()) vivos.delete(k);
      const id = nuevoId();
      if (kind === "texto") {
        const q = pregunta(r);
        vivos.set(id, { respuesta: q.respuesta, purpose, kind, vence: now() + VIGENCIA_S * 1000 });
        return { challenge_id: id, kind, image: null, prompt: q.prompt, expires_in: VIGENCIA_S } satisfies Desafio;
      }
      const texto = respuestaAleatoria(r);
      vivos.set(id, { respuesta: texto, purpose, kind, vence: now() + VIGENCIA_S * 1000 });
      return { challenge_id: id, kind, image: aDataUri(dibujar(texto, r)), prompt: `Escribe los ${LARGO} caracteres`, expires_in: VIGENCIA_S } satisfies Desafio;
    },
    async verificar(id, respuesta, purpose): Promise<PaseCaptcha> {
      await espera();
      const fallo = comprobar(id, respuesta, purpose);
      if (fallo) throw new CaptchaError(fallo);
      return { pass: nuevoId(), expires_in: VIGENCIA_S };
    },
  };
}

let compartido: SimuladorCaptcha | null = null;

/** Un solo simulador por página: el componente pide y el servicio simulado comprueba en el mismo. */
export function simuladorCaptcha(): SimuladorCaptcha {
  compartido ??= crearSimuladorCaptcha({ latenciaMs: 180 });
  return compartido;
}
