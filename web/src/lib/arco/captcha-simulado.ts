/**
 * CAPTCHA SIMULADO para la web de demostración, que corre sin backend.
 *
 * NO ES UN CONTROL DE SEGURIDAD. El desafío y su respuesta se generan y se guardan en esta misma
 * página: cualquier script que corra aquí los puede leer. Existe solo para que la demostración se
 * vea y se use igual que el sistema real (mismo aspecto, mismas reglas de vencimiento y de un solo
 * uso). Con el hub (`?fuente=hub`) la web usa siempre el desafío del servidor (`captcha.ts`).
 *
 * El reto es el mismo del nodo: una cuadrícula de 3 × 3 y "Selecciona todas las imágenes con …",
 * con 2 a 4 casillas correctas. Las figuras son las mismas (`captcha-figuras.json` es un volcado
 * de `node/captcha_figuras.py`; una prueba del backend falla si se desfasan), pero aquí cada
 * casilla es un SVG y en el nodo es un PNG (`node/captcha_png.py`); el componente acepta los dos
 * como `data:` URI.
 */
import { CASILLAS, CaptchaError, TC, casillasElegidas, type CaptchaCodigo, type Desafio, type FuenteCaptcha, type PaseCaptcha, type PropositoCaptcha, type TipoCaptcha } from "./captcha";
import figuras from "./captcha-figuras.json";

type Pt = number[];
interface Primitiva {
  /** color de la paleta de la casilla: a cuerpo, b más oscuro, c más claro, d segundo tono, k casi negro, w casi blanco */
  r: string;
  /** polígono relleno */
  p?: Pt[];
  /** o trazo de puntas redondas, con su ancho */
  s?: Pt[];
  w?: number;
}
interface Figura {
  /** con artículo: "una llave" */
  nombre: string;
  /** cuánto puede girar (grados a cada lado) sin dejar de reconocerse */
  giro: number;
  prims: Primitiva[];
}

export const FIGURAS = figuras as Record<string, Figura>;
export const CATEGORIAS = Object.keys(FIGURAS);
export const VIGENCIA_S = 120;
/** cuántas casillas muestran lo que se pide */
export const ACIERTOS = [2, 3, 4] as const;

const NUMEROS = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho"];

export type Azar = () => number;

/** Azar del navegador (no hace falta que sea criptográfico: esto no protege nada). */
const azarPorDefecto: Azar = () => {
  const b = new Uint32Array(1);
  globalThis.crypto.getRandomValues(b);
  return b[0] / 2 ** 32;
};

const entre = (r: Azar, a: number, b: number) => a + (b - a) * r();
const entero = (r: Azar, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const elegir = <T,>(r: Azar, lista: readonly T[]): T => lista[Math.floor(r() * lista.length)];
const f1 = (n: number) => n.toFixed(1);
const hsl = (h: number, s: number, l: number) => `hsl(${Math.round((((h % 1) + 1) % 1) * 360)} ${Math.round(s * 100)}% ${Math.round(Math.min(0.94, Math.max(0.04, l)) * 100)}%)`;

const combinaciones = (n: number, k: number) => {
  let c = 1;
  for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return c;
};

export interface Reto {
  /** categoría que se pide ("llave") */
  objetivo: string;
  /** la categoría de cada casilla, en orden de lectura */
  casillas: string[];
  /** casillas correctas, canónica: "0,4,7" */
  respuesta: string;
}

/** Como `grid()` del nodo: todo subconjunto de 2, 3 o 4 casillas es igual de probable. */
export function nuevoReto(r: Azar): Reto {
  const objetivo = elegir(r, CATEGORIAS);
  const pesos = ACIERTOS.map((k) => combinaciones(CASILLAS, k));
  let tiro = r() * pesos.reduce((a, b) => a + b, 0);
  let cuantas: number = ACIERTOS[ACIERTOS.length - 1];
  for (let i = 0; i < ACIERTOS.length; i++) {
    if (tiro < pesos[i]) {
      cuantas = ACIERTOS[i];
      break;
    }
    tiro -= pesos[i];
  }
  const libres = Array.from({ length: CASILLAS }, (_, i) => i);
  const elegidas: number[] = [];
  while (elegidas.length < cuantas) elegidas.push(libres.splice(Math.floor(r() * libres.length), 1)[0]);
  const otras = CATEGORIAS.filter((c) => c !== objetivo);
  const casillas = Array.from({ length: CASILLAS }, (_, i) => (elegidas.includes(i) ? objetivo : elegir(r, otras)));
  return { objetivo, casillas, respuesta: elegidas.sort((a, b) => a - b).join(",") };
}

const puntos = (pts: Pt[]) => pts.map(([x, y]) => `${x},${y}`).join(" ");

/** Curva de un borde a otro de la casilla. */
function curva(r: Azar, lado: number): string {
  const borde = (): [number, number] => {
    const t = entre(r, -0.05, 1.05) * lado;
    return elegir(r, [[t, -3], [t, lado + 3], [-3, t], [lado + 3, t]] as [number, number][]);
  };
  const [x0, y0] = borde();
  const [x2, y2] = borde();
  return `M${f1(x0)} ${f1(y0)} Q${f1(entre(r, 0.1, 0.9) * lado)} ${f1(entre(r, 0.1, 0.9) * lado)} ${f1(x2)} ${f1(y2)}`;
}

/**
 * SVG de una casilla: la figura con su propio tamaño, giro, espejo, posición y paleta, sobre un
 * fondo con degradado y formas tenues, con sombra, trazos que la cruzan y grano. Mismo criterio que
 * `render_tile` del nodo. Sin texto, sin scripts y sin referencias externas.
 */
export function dibujarCasilla(categoria: string, r: Azar): string {
  const L = 120;
  const figura = FIGURAS[categoria];
  const oscuro = r() < 0.4;
  const tono = r();
  const tonoFondo = tono + entre(r, 0.2, 0.8);
  const sat = entre(r, 0.45, 0.75);
  const luz = oscuro ? entre(r, 0.6, 0.72) : entre(r, 0.36, 0.5);
  const fondo = oscuro
    ? [hsl(tonoFondo, entre(r, 0.25, 0.55), entre(r, 0.13, 0.2)), hsl(tonoFondo + 0.05, entre(r, 0.25, 0.55), entre(r, 0.2, 0.3))]
    : [hsl(tonoFondo, entre(r, 0.25, 0.6), entre(r, 0.76, 0.84)), hsl(tonoFondo + 0.05, entre(r, 0.25, 0.6), entre(r, 0.84, 0.92))];
  const segundo = tono + (r() < 0.5 ? -1 : 1) * entre(r, 0.08, 0.42);
  const paleta: Record<string, string> = {
    a: hsl(tono, sat, luz),
    b: hsl(tono, sat, luz * 0.7),
    c: hsl(tono, sat * 0.9, luz + (1 - luz) * 0.5),
    d: hsl(segundo, entre(r, 0.4, 0.7), luz + entre(r, -0.06, 0.1)),
    k: hsl(tono, 0.35, 0.14),
    w: hsl(tono, 0.3, 0.93),
  };
  const partes: string[] = [];
  const ang = entre(r, 0, 360);
  partes.push(
    `<defs><linearGradient id="f" gradientTransform="rotate(${f1(ang)} .5 .5)"><stop offset="0" stop-color="${fondo[0]}"/><stop offset="1" stop-color="${fondo[1]}"/></linearGradient>` +
      `<filter id="g" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="${entero(r, 1, 9999)}"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.6 -0.75"/></filter></defs>`,
    `<rect width="${L}" height="${L}" fill="url(#f)"/>`,
  );

  // formas tenues detrás, en dos tonos cercanos al fondo
  for (const signo of [1, -1]) {
    const color = signo * (oscuro ? 1 : -1) > 0 ? "#fff" : "#000";
    const opacidad = entre(r, 0.06, 0.14).toFixed(2);
    for (let i = entero(r, 1, 3); i > 0; i--) {
      const cx = entre(r, 0, L);
      const cy = entre(r, 0, L);
      const t = entre(r, 0.08, 0.3) * L;
      const tipo = entero(r, 0, 2);
      if (tipo === 0) partes.push(`<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(t)}" fill="${color}" opacity="${opacidad}"/>`);
      else if (tipo === 1) {
        const a = entre(r, 0, Math.PI);
        const dx = Math.cos(a) * t * 2.2;
        const dy = Math.sin(a) * t * 2.2;
        partes.push(`<path d="M${f1(cx - dx)} ${f1(cy - dy)}L${f1(cx + dx)} ${f1(cy + dy)}" stroke="${color}" stroke-width="${f1(t * entre(r, 0.2, 0.5))}" stroke-linecap="round" opacity="${opacidad}"/>`);
      } else {
        const ini = entre(r, 0, 6.3);
        const tri = [0, 1, 2].map((k) => [cx + t * 1.3 * Math.cos(ini + k * 2.094), cy + t * 1.3 * Math.sin(ini + k * 2.094)].map(f1));
        partes.push(`<polygon points="${tri.map((p) => p.join(",")).join(" ")}" fill="${color}" opacity="${opacidad}"/>`);
      }
    }
  }

  // la figura, con su sombra
  const unidad = (entre(r, 0.8, 1.04) * L) / 100;
  const sx = unidad * entre(r, 0.9, 1.1) * (r() < 0.5 ? -1 : 1);
  const sy = unidad * entre(r, 0.9, 1.1);
  const alcance = Math.max(L * 0.03, L / 2 - 42 * unidad + L * 0.03);
  const cx = L / 2 + entre(r, -alcance, alcance);
  const cy = L / 2 + entre(r, -alcance, alcance);
  const giro = entre(r, -figura.giro, figura.giro);
  const sesgo = entre(r, -8, 8);
  const colocar = (dx: number, dy: number) => `translate(${f1(cx + dx)} ${f1(cy + dy)}) rotate(${f1(giro)}) skewX(${f1(sesgo)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(-50 -50)`;
  const trazar = (color: (rol: string) => string) =>
    figura.prims
      .map((q) =>
        q.p
          ? `<polygon points="${puntos(q.p)}" fill="${color(q.r)}"/>`
          : `<polyline points="${puntos(q.s ?? [])}" fill="none" stroke="${color(q.r)}" stroke-width="${q.w}" stroke-linecap="round" stroke-linejoin="round"/>`,
      )
      .join("");
  partes.push(`<g transform="${colocar(entre(r, -1, 1), entre(r, 2, 4))}" opacity="${oscuro ? 0.34 : 0.24}">${trazar(() => (oscuro ? "#000" : hsl(tonoFondo, 0.4, 0.2)))}</g>`);
  partes.push(`<g transform="${colocar(0, 0)}">${trazar((rol) => paleta[rol] ?? paleta.a)}</g>`);

  // lo que cruza por encima: trazos y puntos
  const encima = hsl(tonoFondo + entre(r, -0.1, 0.1), entre(r, 0.2, 0.6), oscuro || r() < 0.35 ? entre(r, 0.82, 0.92) : entre(r, 0.18, 0.3));
  const opEncima = f1(entre(r, 0.7, 0.9));
  for (let i = entero(r, 1, 2); i > 0; i--) partes.push(`<path d="${curva(r, L)}" fill="none" stroke="${encima}" stroke-width="${f1(entre(r, 1.6, 3))}" stroke-linecap="round" opacity="${opEncima}"/>`);
  for (let i = entero(r, 3, 8); i > 0; i--) partes.push(`<circle cx="${f1(entre(r, 0, L))}" cy="${f1(entre(r, 0, L))}" r="${f1(entre(r, 1, 2.6))}" fill="${encima}" opacity="${opEncima}"/>`);

  partes.push(`<rect width="${L}" height="${L}" filter="url(#g)" opacity="0.1"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${L}" height="${L}" viewBox="0 0 ${L} ${L}">${partes.join("")}</svg>`;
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
  // como el nodo: el conjunto exacto de casillas, en cualquier orden; lo que no sea eso no coincide
  if (kind === "imagen") return /^\s*\d(\s*,\s*\d)*\s*$/.test(v) && casillasElegidas(v).length === v.split(",").length ? casillasElegidas(v).join(",") : "";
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
        return { challenge_id: id, kind, image: null, images: null, prompt: q.prompt, target: null, expires_in: VIGENCIA_S } satisfies Desafio;
      }
      const reto = nuevoReto(r);
      const target = FIGURAS[reto.objetivo].nombre;
      vivos.set(id, { respuesta: reto.respuesta, purpose, kind, vence: now() + VIGENCIA_S * 1000 });
      return { challenge_id: id, kind, image: null, images: reto.casillas.map((c) => aDataUri(dibujarCasilla(c, r))), prompt: `${TC.instruccion} ${target}`, target, expires_in: VIGENCIA_S } satisfies Desafio;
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
