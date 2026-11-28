/**
 * Conductor por scroll: gobierna el reloj del guion del motor con el avance de la página.
 *
 * Cada sección ancla un instante del guion (`anclas`, en segundos). El scroll da un progreso continuo
 * `p` entre secciones (0 = primera sección en su sitio, 1 = la segunda, …) y, mientras la persona
 * desplaza, el reloj sigue de cerca al instante interpolado entre anclas: la cámara y las consultas
 * avanzan o retroceden con el dedo. Al soltar el scroll, el momento se resuelve: el reloj camina, a
 * velocidad real o algo más rápido si está lejos, hasta el ancla de la sección más cercana y ahí se
 * queda (lo que respira sigue con el tiempo real del motor).
 *
 * Continuidad (rueda de mouse): el reloj tiene posición Y velocidad, y la velocidad no cambia de golpe
 * (medido: < 1 s/s de un cuadro al siguiente; antes, hasta 16 s/s).
 * - Siguiendo, el reloj es un resorte críticamente amortiguado hacia el instante del scroll: una
 *   muesca de rueda (un escalón de ~100 px) arranca y frena la cámara sin golpe y sin pasarse.
 * - Resolviendo, la velocidad se acerca a la de la caminata con un retardo (`RESOLVER.tau`) y frena
 *   al llegar, así que el cambio de régimen tampoco se nota.
 * - Sin ida y vuelta entre muescas: si para resolver hay que regresar contra el sentido en que se
 *   desplazaba, espera más (`SUELTO_ATRAS_MS`: la rueda deja huecos entre muescas); y mientras se
 *   desplaza nunca tira del reloj hacia atrás de ese sentido (si ya iba adelante, lo deja frenar).
 *
 * Sin DOM: el scroll lo lee `usarScroll` (scroll.ts) y lo pasa con `progreso`. Fuera de React.
 */
import type { Conductor } from "./motor";

/** ms sin eventos de scroll para dar el scroll por suelto (el ancla queda adelante o en su sitio) */
export const SUELTO_MS = 160;
/** ms sin eventos para resolver hacia ATRÁS del sentido del scroll: más que el hueco entre muescas */
export const SUELTO_ATRAS_MS = 900;
/**
 * mientras se desplaza: resorte crítico (`w`, 1/s), tope de velocidad (`vmax`, s de guion por s real)
 * y de aceleración al arrancar (`amax`, s/s²: a 60 fps, menos de 1 s/s de un cuadro al siguiente)
 */
export const SEGUIR = { w: 12, vmax: 30, amax: 45 } as const;
/**
 * al resolver: velocidad de la caminata entre real (`min`) y ×`max` según la distancia (`k`), frenando
 * en los últimos `freno` s de guion; `tau` (s) es lo que tarda la velocidad en acomodarse
 */
export const RESOLVER = { min: 1, max: 5, k: 0.9, freno: 0.5, tau: 0.2 } as const;
/** subpaso de integración (s): estable aunque el cuadro llegue tarde */
const H = 1 / 240;

export interface ConductorScroll extends Conductor {
  /** el scroll cambió: progreso continuo entre secciones (0 … anclas.length − 1) */
  progreso(p: number, ahora: number): void;
  /** sección más cercana al progreso actual */
  readonly seccion: number;
  /** avisa cuando cambia la sección más cercana (movimiento reducido: un encuadre fijo por sección) */
  alCambiarSeccion(cb: (i: number) => void): () => void;
  readonly anclas: readonly number[];
}

/** instante del guion para un progreso: interpolación lineal entre anclas */
export function instanteDe(anclas: readonly number[], p: number): number {
  const n = anclas.length;
  if (n === 0) return 0;
  const q = Math.min(n - 1, Math.max(0, p));
  const i = Math.min(n - 2, Math.floor(q));
  if (i < 0) return anclas[0];
  return anclas[i] + (anclas[i + 1] - anclas[i]) * (q - i);
}

/** velocidad de la caminata al resolver, con signo, para una distancia `d` al ancla */
function caminata(d: number): number {
  const a = Math.abs(d);
  const v = Math.min(RESOLVER.max, Math.max(RESOLVER.min, a * RESOLVER.k), Math.sqrt(a / RESOLVER.freno));
  return Math.sign(d) * v;
}

/** `velocidad`: la del reloj ahora (s de guion por s real); para pruebas, fuera de la interfaz pública */
export function crearConductor(anclas: readonly number[]): ConductorScroll & { readonly velocidad: number } {
  let p = 0;
  let ultimo = -Infinity;
  let seccion = 0;
  /** sentido del último desplazamiento (+1 hacia abajo, −1 hacia arriba, 0 sin desplazar aún) */
  let sentido = 0;
  let v = 0;
  const oyentes = new Set<(i: number) => void>();

  return {
    anclas,
    get seccion() {
      return seccion;
    },
    get velocidad() {
      return v;
    },
    progreso(valor, ahora) {
      if (valor !== p) sentido = Math.sign(valor - p);
      p = valor;
      ultimo = ahora;
      const s = Math.min(anclas.length - 1, Math.max(0, Math.round(valor)));
      if (s !== seccion) {
        seccion = s;
        for (const cb of oyentes) cb(s);
      }
    },
    alCambiarSeccion(cb) {
      oyentes.add(cb);
      return () => oyentes.delete(cb);
    },
    inicio() {
      v = 0;
      return anclas[seccion] ?? 0;
    },
    paso(reloj, dt, ahora) {
      const quieto = ahora - ultimo;
      const ancla = anclas[seccion] ?? reloj;
      const atras = sentido !== 0 && Math.sign(ancla - reloj) === -sentido;
      const moviendo = quieto < (atras ? SUELTO_ATRAS_MS : SUELTO_MS);
      let meta = moviendo ? instanteDe(anclas, p) : ancla;
      // desplazando: no se tira del reloj contra el sentido del scroll; si ya va adelante, frena solo
      if (moviendo && sentido !== 0 && sentido * (reloj - meta) > 0) meta = reloj;

      if (!moviendo && Math.abs(meta - reloj) < 1e-4 && Math.abs(v) < 0.05) {
        v = 0;
        return meta;
      }
      const n = Math.max(1, Math.ceil(dt / H));
      const h = dt / n;
      let x = reloj;
      for (let i = 0; i < n; i++) {
        const d = meta - x;
        if (moviendo) {
          let a = SEGUIR.w * SEGUIR.w * d - 2 * SEGUIR.w * v;
          // al arrancar o al dar la vuelta (retomar tras resolver) la aceleración tiene tope; frenar al
          // llegar no, para no pasarse de la meta
          const llegando = a * v < 0 && d * v > 0;
          if (!llegando) a = Math.max(-SEGUIR.amax, Math.min(SEGUIR.amax, a));
          v = Math.max(-SEGUIR.vmax, Math.min(SEGUIR.vmax, v + a * h));
        } else {
          v += (caminata(d) - v) * (1 - Math.exp(-h / RESOLVER.tau));
        }
        const sig = x + v * h;
        // resolviendo nunca se pasa del ancla: llega y se queda
        if (!moviendo && d !== 0 && Math.sign(meta - sig) !== Math.sign(d)) {
          v = 0;
          return meta;
        }
        x = sig;
      }
      return x;
    },
  };
}
