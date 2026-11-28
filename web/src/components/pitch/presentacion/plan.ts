/**
 * El plan de tiempos de la presentación y su posición (`#<escena>/<beat>`). Funciones puras: sin DOM.
 *
 * El reloj de la presentación arranca con el PRIMER CLIC dentro de la primera escena (en el gancho, el
 * que echa a andar el contador): lo que esa escena dura antes de ese clic (`previo`) no cuenta. El plan
 * es la línea de tiempo de `?auto=1`: cada escena dura Σ (delay + dur + hold) de sus beats y la
 * siguiente arranca en cuanto termina (el fundido entre escenas no suma tiempo).
 */
import { lineaDeTiempo } from "../motor/reloj";
import type { Escena } from "../tipos";

/** el presupuesto del pitch y sus dos avisos, en segundos */
export const PRESUPUESTO = 180;
export const AVISO = 150;

export interface TramoPlan {
  id: string;
  /** segundo del pitch en que arranca la escena (la primera, negativo: su tramo previo al clic) */
  inicio: number;
  fin: number;
  /** segundo del pitch en que arranca cada beat */
  beats: number[];
}

export interface Plan {
  tramos: TramoPlan[];
  /** segundos de la primera escena antes del primer clic (no cuentan) */
  previo: number;
  /** duración total desde el primer clic */
  total: number;
}

export function planDe(escenas: readonly Escena[]): Plan {
  const primera = escenas[0];
  // con una espera en su primer beat, la primera escena aguarda el clic que arranca el reloj
  const previo = primera && primera.beats.length > 1 && primera.beats[0].hold !== undefined ? lineaDeTiempo(primera.beats)[1] : 0;
  let s = -previo;
  const tramos = escenas.map((e) => {
    const l = lineaDeTiempo(e.beats);
    const inicio = s;
    s += l[l.length - 1];
    return { id: e.id, inicio, fin: s, beats: l.slice(0, -1).map((x) => inicio + x) };
  });
  return { tramos, previo, total: Math.max(0, s) };
}

export interface Posicion {
  /** índice en la secuencia */
  i: number;
  beat: number;
}

export const hashDe = (id: string, beat: number) => `#${id}/${beat}`;

/** `#consulta-g/3` → posición; null si la escena no está en la secuencia. El beat se acota a la escena. */
export function posicionDelHash(hash: string, escenas: readonly Escena[]): Posicion | null {
  const m = hash.match(/^#([a-z0-9-]+)(?:\/(\d+))?$/);
  if (!m) return null;
  const i = escenas.findIndex((e) => e.id === m[1]);
  if (i < 0) return null;
  return { i, beat: Math.min(escenas[i].beats.length - 1, m[2] ? Number(m[2]) : 0) };
}

/** la posición que sigue (el siguiente beat, o el primero de la escena siguiente); null al final */
export function siguientePosicion(p: Posicion, escenas: readonly Escena[]): Posicion | null {
  const e = escenas[p.i];
  if (!e) return null;
  if (p.beat < e.beats.length - 1) return { i: p.i, beat: p.beat + 1 };
  return p.i < escenas.length - 1 ? { i: p.i + 1, beat: 0 } : null;
}

/** «2:54» (y «−0:01» antes del primer clic) */
export function minutos(s: number): string {
  const t = Math.floor(Math.abs(s) + 1e-9);
  return `${s < 0 && t > 0 ? "−" : ""}${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
