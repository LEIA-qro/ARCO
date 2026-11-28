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
 * Sin DOM: el scroll lo lee `usarScroll` (scroll.ts) y lo pasa con `progreso`. Fuera de React.
 */
import type { Conductor } from "./motor";

/** ms sin eventos de scroll para dar el scroll por suelto */
export const SUELTO_MS = 160;
/** al resolver: velocidad del reloj (s de guion por s real), entre real y ×5 según la distancia */
const RESOLVER = { min: 1, max: 5, k: 0.9 };
/** mientras se desplaza: qué tan pegado sigue el reloj al scroll (1/s) */
const SEGUIR = 7;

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

export function crearConductor(anclas: readonly number[]): ConductorScroll {
  let p = 0;
  let ultimo = -Infinity;
  let seccion = 0;
  const oyentes = new Set<(i: number) => void>();

  return {
    anclas,
    get seccion() {
      return seccion;
    },
    progreso(valor, ahora) {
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
      return anclas[seccion] ?? 0;
    },
    paso(reloj, dt, ahora) {
      const moviendo = ahora - ultimo < SUELTO_MS;
      const meta = moviendo ? instanteDe(anclas, p) : anclas[seccion];
      const d = meta - reloj;
      if (Math.abs(d) < 1e-4) return meta;
      if (moviendo) return reloj + d * (1 - Math.exp(-dt * SEGUIR));
      const v = Math.min(RESOLVER.max, Math.max(RESOLVER.min, Math.abs(d) * RESOLVER.k));
      const avance = Math.min(Math.abs(d), v * dt);
      return reloj + Math.sign(d) * avance;
    },
  };
}
