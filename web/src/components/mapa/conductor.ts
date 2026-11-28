/**
 * Conductor por scroll: gobierna el reloj del guion del motor con el avance de la página, por
 * CHECKPOINTS.
 *
 * Cada sección ancla un instante del guion (`anclas`, en segundos) y es un checkpoint. El scroll no
 * mueve el reloj: solo decide cuál es el checkpoint activo. Cuando el scroll cruza el disparo hacia la
 * sección siguiente (o la anterior), el reloj camina solo, en tiempo propio, hasta el ancla de ese
 * checkpoint y ahí se queda; da igual cuánto o cómo se desplace entre dos checkpoints (rueda, trackpad,
 * teclado o barra), la animación se reproduce entera y sin trozos. Si a media caminata se dispara otro
 * checkpoint, el reloj cambia de destino sin salto.
 *
 * (Antes el reloj seguía al scroll entre anclas: con rueda de mouse la animación avanzaba a cachitos,
 * uno por muesca.)
 *
 * - Disparo: hacia abajo, cuando el progreso pasa de `s + DISPARO`; hacia arriba, cuando baja de
 *   `s + 1 − DISPARO`. Un salto largo (tecla Fin, ancla) dispara directo el checkpoint de llegada.
 * - Caminata: al dispararse un checkpoint se fija la velocidad de crucero para recorrer lo que falta en
 *   unos `CAMINAR.dura` segundos (entre `min` y `max`), así que cualquier tramo dura parecido; de
 *   regreso va más rápido (`atras`). La velocidad no cambia de golpe (`tau`) y frena al llegar
 *   (`frenar`), sin pasarse.
 *
 * Sin DOM: el scroll lo lee `usarScroll` (scroll.ts) y lo pasa con `progreso`. Fuera de React.
 */
import type { Conductor } from "./motor";

/**
 * fracción del tramo entre dos secciones en la que se dispara la siguiente: a 0.4, el texto de la
 * sección que entra ya va por el 60 % del alto de la ventana
 */
export const DISPARO = 0.4;
/**
 * caminata al checkpoint: velocidad de crucero (s de guion por s real) = distancia al dispararse /
 * `dura`, entre `min` y `max`; de regreso, × `atras`. Al llegar frena a `frenar` s/s² (sin pasarse); `tau`
 * (s) es lo que tarda la velocidad en acomodarse al arrancar o al cambiar de destino, y `tauFreno` al
 * frenar para llegar.
 */
export const CAMINAR = { dura: 3.6, min: 1.25, max: 7, atras: 1.6, frenar: 6, tau: 0.35, tauFreno: 0.06 } as const;
/** subpaso de integración (s): estable aunque el cuadro llegue tarde */
const H = 1 / 240;

export interface ConductorScroll extends Conductor {
  /** el scroll cambió: progreso continuo entre secciones (0 … anclas.length − 1) */
  progreso(p: number, ahora: number): void;
  /** checkpoint activo (la sección cuyo instante busca el reloj) */
  readonly seccion: number;
  /** avisa cuando cambia el checkpoint activo (movimiento reducido: un encuadre fijo por sección) */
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

/** checkpoint activo tras mover el progreso de `antes` a `p`, partiendo del checkpoint `s` */
export function checkpointDe(s: number, antes: number, p: number, n: number): number {
  let sig = s;
  if (p > antes) sig = Math.max(s, Math.floor(p - DISPARO + 1 + 1e-9));
  else if (p < antes) sig = Math.min(s, Math.ceil(p + DISPARO - 1 - 1e-9));
  return Math.min(n - 1, Math.max(0, sig));
}

/** velocidad de crucero (sin signo) para recorrer `d` s de guion desde que se dispara el checkpoint */
const crucero = (d: number) => Math.min(CAMINAR.max, Math.max(CAMINAR.min, Math.abs(d) / CAMINAR.dura)) * (d < 0 ? CAMINAR.atras : 1);

/** velocidad de la caminata, con signo, a `d` del ancla: la de crucero, frenando al llegar */
const caminata = (d: number, vc: number) => Math.sign(d) * Math.min(vc, Math.sqrt(2 * CAMINAR.frenar * Math.abs(d)));

/** `velocidad`: la del reloj ahora (s de guion por s real); para pruebas, fuera de la interfaz pública */
export function crearConductor(anclas: readonly number[]): ConductorScroll & { readonly velocidad: number } {
  let p = 0;
  let seccion = 0;
  let v = 0;
  /** velocidad de crucero de la caminata en curso; se fija al dispararse un checkpoint */
  let vc: number | null = null;
  const oyentes = new Set<(i: number) => void>();

  return {
    anclas,
    get seccion() {
      return seccion;
    },
    get velocidad() {
      return v;
    },
    progreso(valor) {
      const s = checkpointDe(seccion, p, valor, anclas.length);
      p = valor;
      if (s !== seccion) {
        seccion = s;
        vc = null;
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
    paso(reloj, dt) {
      const meta = anclas[seccion] ?? reloj;
      if (Math.abs(meta - reloj) < 1e-4 && Math.abs(v) < 0.05) {
        v = 0;
        return meta;
      }
      vc ??= crucero(meta - reloj);
      const n = Math.max(1, Math.ceil(dt / H));
      const h = dt / n;
      let x = reloj;
      for (let i = 0; i < n; i++) {
        const d = meta - x;
        const meta_v = caminata(d, vc);
        // frenar al llegar responde rápido (si no, llega con velocidad y se detiene de golpe); arrancar y
        // dar la vuelta, despacio
        const frenando = meta_v * v > 0 && Math.abs(meta_v) < Math.abs(v);
        v += (meta_v - v) * (1 - Math.exp(-h / (frenando ? CAMINAR.tauFreno : CAMINAR.tau)));
        const sig = x + v * h;
        // nunca se pasa del ancla: llega y se queda
        if (d !== 0 && Math.sign(meta - sig) !== Math.sign(d)) {
          v = 0;
          return meta;
        }
        x = sig;
      }
      return x;
    },
  };
}
