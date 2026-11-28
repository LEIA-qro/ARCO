/**
 * Motor del diorama: el reloj del guion, la inclinación (resortes que siguen al puntero o una deriva
 * lenta) y el cuadro a cuadro, todo FUERA de React. En cada cuadro llama a `pintar` (que escribe el DOM
 * directamente); a React solo le avisa con `onFase` cuando cambia la fase del guion, unas pocas veces
 * por consulta. Se pausa con la pestaña oculta o el display sin tamaño.
 *
 * Dos relojes:
 * - `reloj`: el instante del guion (cámara, consultas, sedes). Sin conductor avanza con el tiempo real
 *   y da la vuelta al ciclo (el acceso). Con un `conductor` lo gobierna otra cosa (el scroll del inicio).
 * - `vida`: tiempo real acumulado. Mueve lo que respira aunque el guion esté quieto (deriva de la
 *   inclinación y pulsos). Sin conductor es igual al reloj, así que el acceso no cambia.
 *
 * Sin DOM ni React a propósito: `raf` y `ahora` se inyectan, así la prueba puede simular el reloj.
 */
import { RECORRIDO, REPOSO } from "./escena";
import { claveDeFase, tramo } from "./guion";

/** quien gobierna el reloj del guion en lugar del tiempo real (ver conductor.ts) */
export interface Conductor {
  /** instante del guion con el que arranca */
  inicio(): number;
  /** el siguiente instante del guion, dado el actual, el paso de tiempo real (s) y la hora (ms) */
  paso(reloj: number, dt: number, ahora: number): number;
}

export interface MotorOpciones {
  /** dibuja el instante `tc` con la inclinación (rx, ry); `vida` es el tiempo real acumulado */
  pintar: (tc: number, rx: number, ry: number, vida: number) => void;
  onFase: (clave: string) => void;
  raf: (cb: (t: number) => void) => number;
  cancelar: (id: number) => void;
  ahora: () => number;
  conductor?: Conductor;
}

/** resorte con mucha inercia, como el `useSpring` de la partitura (rigidez 26, amortiguación 14, masa 1.6) */
class Resorte {
  x = 0;
  v = 0;
  paso(objetivo: number, dt: number) {
    // varios subpasos: estable aunque el cuadro llegue tarde
    const n = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      const a = (26 * (objetivo - this.x) - 14 * this.v) / 1.6;
      this.v += a * h;
      this.x += this.v * h;
    }
    return this.x;
  }
}

export function crearMotor(op: MotorOpciones) {
  let raf = 0;
  let corriendo = false;
  let prev = 0;
  let reloj = op.conductor ? op.conductor.inicio() : 0;
  let vida = 0;
  let ultimaFase = "";
  let ultimoPuntero = -1e9;
  const puntero = { x: 0, y: 0 };
  const rx = new Resorte();
  const ry = new Resorte();

  const fase = (tc: number) => {
    const k = claveDeFase(tc);
    if (k !== ultimaFase) {
      ultimaFase = k;
      op.onFase(k);
    }
  };

  const cuadro = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, (now - prev) / 1000));
    prev = now;
    vida += dt;
    reloj = op.conductor ? op.conductor.paso(reloj, dt, now) : reloj + dt;
    const factor = tramo(reloj).quieta ? 1 : 0.35;
    let ox: number;
    let oy: number;
    if (now - ultimoPuntero > 3500) {
      // deriva: dos senos lentos con periodos distintos para que no se note el ciclo
      ox = factor * (0.55 * Math.sin(vida * 0.17) + 0.15 * Math.sin(vida * 0.41));
      oy = factor * 0.45 * Math.sin(vida * 0.11 + 1.3);
    } else {
      ox = factor * puntero.x;
      oy = factor * puntero.y;
    }
    const ix = rx.paso(ox, dt);
    const iy = ry.paso(oy, dt);
    fase(reloj);
    op.pintar(reloj, REPOSO.rx - iy * RECORRIDO.rx, REPOSO.ry + ix * RECORRIDO.ry, op.conductor ? vida : reloj);
    if (corriendo) raf = op.raf(cuadro);
  };

  return {
    /** arranca (o reanuda) el cuadro a cuadro */
    iniciar() {
      if (corriendo) return;
      corriendo = true;
      prev = op.ahora();
      raf = op.raf(cuadro);
    },
    /** pausa: no queda ningún rAF pendiente */
    detener() {
      corriendo = false;
      op.cancelar(raf);
    },
    /** un solo cuadro fijo (movimiento reducido, `?t=`) */
    fijo(tc: number) {
      reloj = tc;
      fase(tc);
      op.pintar(tc, REPOSO.rx, REPOSO.ry, tc);
    },
    puntero(x: number, y: number, now: number) {
      puntero.x = x;
      puntero.y = y;
      ultimoPuntero = now;
    },
    get reloj() {
      return reloj;
    },
    get corriendo() {
      return corriendo;
    },
  };
}

export type Motor = ReturnType<typeof crearMotor>;
