/**
 * Reloj de una escena del pitch: beats, progreso por beat y el cuadro a cuadro, todo FUERA de React.
 *
 * - Cada cuadro (requestAnimationFrame inyectado) avanza `t`, integra el progreso `p[i]` de cada beat
 *   y llama a los suscriptores con el `Cuadro` (ellos escriben el DOM o un MotionValue directamente).
 * - A React solo le avisa `alCambiarBeat` cuando cambia el beat: unas pocas veces por escena.
 * - Beat actual: `p` sube `dt/dur` (después de `delay`). Anteriores: se completan 3× más rápido.
 *   Posteriores: se revierten 2.4× más rápido. Por eso ir atrás "desanima" solo.
 * - `hold` en un beat = espera al presentador al terminar; sin `hold` encadena el siguiente. Con `auto`
 *   espera `hold` segundos y sigue solo.
 * - Línea de tiempo: el beat i arranca en `inicios[i]` = Σ (delay + dur + hold) de los anteriores. Es lo
 *   que recorre `auto` y lo que congela `t` (`?t=`): el mismo instante dibuja el mismo cuadro.
 * - Movimiento reducido: el progreso expuesto salta a 1 en cuanto el beat empieza.
 *
 * Sin DOM ni React a propósito (lo exige reloj.test.ts): `raf`, `ahora` y `pared` se inyectan.
 */
import type { Beat, Cuadro, Curva } from "../tipos";
import { CURVAS, clamp01 } from "./curvas";

export interface OpcionesReloj {
  beats: readonly Beat[];
  raf: (cb: (ms: number) => void) => number;
  cancelar: (id: number) => void;
  /** reloj monótono en ms (performance.now) */
  ahora: () => number;
  /** hora de pared en ms epoch (Date.now) */
  pared: () => number;
  /** React se entera aquí, y solo aquí, de que cambió el beat */
  alCambiarBeat?: (beat: number) => void;
  /** congela la escena en este segundo de su línea de tiempo (`?t=`) */
  congelarEn?: number | null;
  /** beat de arranque (`?beat=`) */
  beat?: number;
  /** corre sola: no espera al presentador, espera `hold` segundos (`?auto=1`) */
  auto?: boolean;
  /** prefers-reduced-motion: cada beat salta a su estado final */
  reducido?: boolean;
  /** ms epoch del primer avance de la presentación (contador global), si ya empezó */
  origenPitch?: () => number | null;
  /** con la escena congelada: segundos de presentación a simular (`?pitch=`); por omisión `t` */
  pitchCongelado?: number | null;
  /** primer avance de la escena (el presentador hizo el primer clic) */
  alPrimerAvance?: () => void;
  /** la escena va dentro de la presentación encadenada: `origenPitch` es el reloj compartido de `/pitch/` */
  presentacion?: boolean;
}

/** hora fija para las capturas: 28-nov-2026 10:42:00 local */
export const HORA_CONGELADA = new Date(2026, 10, 28, 10, 42, 0).getTime();

/** segundo en que arranca cada beat en la línea de tiempo (más uno al final: la duración total) */
export function lineaDeTiempo(beats: readonly Beat[]): number[] {
  const r = [0];
  for (const b of beats) r.push(r[r.length - 1] + (b.delay ?? 0) + b.dur + (b.hold ?? 0));
  return r;
}

/** segundo de la línea de tiempo en que el beat i ya terminó su animación */
export function finDeBeat(beats: readonly Beat[], i: number): number {
  const ini = lineaDeTiempo(beats)[i];
  return ini + (beats[i].delay ?? 0) + beats[i].dur;
}

function progresoEn(b: Beat, s: number): number {
  const d = s - (b.delay ?? 0);
  if (b.dur <= 0) return d >= 0 ? 1 : 0;
  return clamp01(d / b.dur);
}

/** el bucle integra en pasos de, como mucho, este tamaño (s); y no más de tantos por cuadro (10 min) */
const PASO_MAX = 0.1;
const PASOS_MAX = 6000;

export function crearReloj(op: OpcionesReloj) {
  const { beats } = op;
  const n = beats.length;
  const inicios = lineaDeTiempo(beats);
  const p = new Array<number>(n).fill(0);
  const entrada = new Array<number | null>(n).fill(null);
  const suscriptores = new Set<(c: Cuadro) => void>();

  let t = 0;
  let beat = 0;
  let finEn: number | null = null;
  let congelado = op.congelarEn != null && Number.isFinite(op.congelarEn);
  let auto = Boolean(op.auto);
  const reducido = Boolean(op.reducido);
  let raf = 0;
  let corriendo = false;
  let prev = 0;
  let avanzoAlgunaVez = false;

  /** estado exacto de la línea de tiempo en el segundo s (congelado y arranque) */
  const colocarEn = (s: number, forzar?: number) => {
    t = Math.max(0, s);
    let b = 0;
    for (let i = 0; i < n; i++) if (inicios[i] <= t) b = i;
    // al final de un beat sin hold, el siguiente arranca en el mismo segundo: gana el pedido
    if (forzar !== undefined) b = forzar;
    beat = b;
    for (let i = 0; i < n; i++) {
      p[i] = i < b ? 1 : i === b ? progresoEn(beats[i], t - inicios[i]) : 0;
      entrada[i] = i <= b ? inicios[i] : null;
    }
    finEn = p[b] >= 1 ? inicios[b] + (beats[b].delay ?? 0) + beats[b].dur : null;
  };

  // un suscriptor que lanza no tapa a los demás ni corta el bucle: se registra una vez y se sigue
  const fallidos = new WeakSet<(c: Cuadro) => void>();
  const llamar = (fn: (c: Cuadro) => void) => {
    try {
      fn(cuadro);
    } catch (e) {
      if (!fallidos.has(fn)) {
        fallidos.add(fn);
        console.error("pitch: una animación de la escena falló; la escena sigue", e);
      }
    }
  };
  const avisar = () => {
    for (const fn of suscriptores) llamar(fn);
  };

  const cambiar = (b: number) => {
    op.alCambiarBeat?.(b);
  };

  const entrar = (b: number, en: number) => {
    beat = b;
    entrada[b] = en;
    for (let j = b + 1; j < n; j++) entrada[j] = null;
    finEn = null;
    // al encadenar, el beat nuevo ya lleva (t − en) segundos
    p[b] = Math.max(p[b], progresoEn(beats[b], t - en));
    cambiar(b);
  };

  const paso = (dtReal: number) => {
    t += dtReal;
    const dt = Math.min(0.1, dtReal);
    for (let i = 0; i < n; i++) {
      const b = beats[i];
      const k = b.dur > 0 ? dt / b.dur : 1;
      if (i < beat) p[i] = Math.min(1, p[i] + 3 * k);
      else if (i > beat) p[i] = Math.max(0, p[i] - 2.4 * k);
      else if (entrada[i] !== null && t - (entrada[i] as number) >= (b.delay ?? 0)) p[i] = Math.min(1, p[i] + k);
    }
    if (finEn === null && p[beat] >= 1 && entrada[beat] !== null) {
      // instante exacto en que terminó (no el del cuadro): la línea de tiempo no se corre
      const b = beats[beat];
      finEn = Math.min(t, (entrada[beat] as number) + (b.delay ?? 0) + b.dur);
    }
    if (finEn !== null && beat < n - 1) {
      const h = beats[beat].hold;
      if (h === undefined) entrar(beat + 1, finEn);
      else if (auto && t - finEn >= h) entrar(beat + 1, finEn + h);
    }
  };

  /**
   * Avanza hasta `ms` (reloj monótono) en pasos de 0.1 s como mucho: después de un cuadro largo, o de
   * un rato con la pestaña oculta (sin cuadros), el progreso alcanza al tiempo en vez de quedarse atrás.
   */
  const avanzarHasta = (ms: number) => {
    let dt = Math.max(0, (ms - prev) / 1000);
    prev = Math.max(prev, ms);
    for (let k = 0; dt > PASO_MAX && k < PASOS_MAX; k++) {
      paso(PASO_MAX);
      dt -= PASO_MAX;
    }
    paso(Math.min(dt, PASO_MAX));
  };

  const cuadroLoop = (ms: number) => {
    // primero el cuadro siguiente: si algo de este lanza, el reloj no se detiene
    if (corriendo) raf = op.raf(cuadroLoop);
    avanzarHasta(ms);
    avisar();
  };

  /** antes de un mando: si hace rato que no hay cuadro (pestaña oculta), se pone al día con el reloj */
  const alDia = () => {
    if (!corriendo || congelado) return;
    const ms = op.ahora();
    if (ms - prev > 100) avanzarHasta(ms);
  };

  const expuesto = (i: number): number => {
    if (i < 0 || i >= n) return 0;
    if (!reducido) return p[i];
    if (i < beat) return 1;
    if (i > beat) return 0;
    return p[i] > 0 || (entrada[i] !== null && t - (entrada[i] as number) >= (beats[i].delay ?? 0)) ? 1 : 0;
  };

  const cuadro: Cuadro = {
    get t() {
      return t;
    },
    get beat() {
      return beat;
    },
    p: expuesto,
    en: (i) => expuesto(i) * (beats[i]?.dur ?? 0),
    rampa(i, t0, t1, curva: Curva = "out") {
      const s = expuesto(i) * (beats[i]?.dur ?? 0);
      const x = t1 > t0 ? (s - t0) / (t1 - t0) : s >= t1 ? 1 : 0;
      return CURVAS[curva](clamp01(x));
    },
    desde(i) {
      const e = entrada[i];
      return e === null || e === undefined ? null : t - e;
    },
    get pitch() {
      if (congelado) return op.pitchCongelado ?? t;
      const o = op.origenPitch?.() ?? null;
      return o === null ? null : (op.pared() - o) / 1000;
    },
    get presentacion() {
      return Boolean(op.presentacion);
    },
    get ahora() {
      return congelado ? HORA_CONGELADA + t * 1000 : op.pared();
    },
    get congelado() {
      return congelado;
    },
    get reducido() {
      return reducido;
    },
  };

  if (congelado) colocarEn(op.congelarEn as number);
  else {
    entrada[0] = 0;
    if (op.beat && op.beat > 0) irA(Math.min(n - 1, op.beat), false);
  }

  function irA(b: number, avisarBeat = true) {
    if (b < 0 || b >= n) return;
    if (congelado) {
      colocarEn(finDeBeat(beats, b), b);
    } else {
      for (let j = 0; j < n; j++) {
        p[j] = j < b ? 1 : 0;
        entrada[j] = j <= b ? t - (inicios[b] - inicios[j]) : null;
      }
      beat = b;
      finEn = null;
    }
    if (avisarBeat) cambiar(beat);
    avisar();
  }

  const primerAvance = () => {
    if (avanzoAlgunaVez) return;
    avanzoAlgunaVez = true;
    op.alPrimerAvance?.();
  };

  return {
    cuadro,
    get beat() {
      return beat;
    },
    get n() {
      return n;
    },
    get congelado() {
      return congelado;
    },
    get auto() {
      return auto;
    },
    /** escucha cada cuadro; se llama de inmediato con el cuadro actual */
    suscribir(fn: (c: Cuadro) => void) {
      suscriptores.add(fn);
      llamar(fn);
      return () => {
        suscriptores.delete(fn);
      };
    },
    /** siguiente beat; false si ya está en el último */
    avanzar(): boolean {
      alDia();
      if (beat >= n - 1) return false;
      primerAvance();
      if (congelado) irA(beat + 1);
      else {
        entrar(beat + 1, t);
        avisar();
      }
      return true;
    },
    /**
     * Vuelve al punto de espera anterior (el último beat con `hold`). Si antes no hay ninguno (los beats
     * previos encadenan solos desde el arranque de la escena), devuelve false: retroceder ahí solo
     * volvería a correr hasta el mismo punto, así que quien presenta cruza a la escena anterior.
     */
    retroceder(): boolean {
      alDia();
      if (beat <= 0) return false;
      let j = beat - 1;
      while (j > 0 && beats[j].hold === undefined) j--;
      if (beats[j].hold === undefined) return false;
      if (congelado) irA(j);
      else {
        beat = j;
        for (let k = j + 1; k < n; k++) entrada[k] = null;
        finEn = null;
        cambiar(j);
        avisar();
      }
      return true;
    },
    /** salta al inicio del beat b (al final del beat si está congelada) */
    ir: (b: number) => irA(b),
    /** prende o apaga el modo automático */
    alternarAuto() {
      auto = !auto;
      return auto;
    },
    /** descongela: sigue en vivo desde el instante actual */
    descongelar() {
      congelado = false;
    },
    iniciar() {
      if (corriendo || congelado) return;
      corriendo = true;
      prev = op.ahora();
      raf = op.raf(cuadroLoop);
    },
    detener() {
      corriendo = false;
      op.cancelar(raf);
    },
    /**
     * Se pone al día con el reloj monótono sin esperar un cuadro: con la pestaña oculta no hay cuadros,
     * y así los beats encadenados siguen su curso (lo llama un temporizador mientras está oculta).
     */
    alcanzar() {
      if (!corriendo || congelado) return;
      avanzarHasta(op.ahora());
      avisar();
    },
    /** avanza a mano `dt` segundos (pruebas) */
    paso(dt: number) {
      paso(dt);
      avisar();
    },
    get corriendo() {
      return corriendo;
    },
  };
}

export type Reloj = ReturnType<typeof crearReloj>;
