/**
 * Guion de la cámara del mapa. Todo sale del tiempo del ciclo `tc` (segundos): mismo `tc`, mismo
 * cuadro. Así `?t=<s>` congela un instante y el movimiento reducido es un instante fijo.
 *
 * El guion es el de la partitura (SEJUVE pregunta a Registro Civil y a CEA, regresan respuestas
 * firmadas; pide a Finanzas sin finalidad y se bloquea) y las fases de cada consulta guardan sus
 * proporciones (`FASE`), estiradas ×1.8: a 1.45 s por ida y vuelta la cámara no alcanza a seguirla
 * sin marear.
 *
 * Ciclo: estado completo → zoom a la zona de las sedes → cada consulta con la cámara siguiéndola
 * (encuadra origen→destino, se asienta en el destino, acompaña la vuelta) → zona con el resumen →
 * abre otra vez al estado. Una sola cosa ocurre a la vez: cada consulta se retira (su ruta se
 * desvanece) antes de que la cámara vaya a la siguiente, y en el resumen solo queda el resultado en
 * cada sede, sin rutas. Ninguna pausa pasa de ~2.5 s sin movimiento.
 */
import type { NodeId } from "@/lib/arco/types";
import { FASE } from "@/components/acceso/partitura/simulacion";

export const ESTIRA = 1.8;
/** fases de una consulta, en segundos desde que sale */
export const F = {
  bajada: FASE.bajada * ESTIRA,
  subida: FASE.subida * ESTIRA,
  fin: FASE.fin * ESTIRA,
  sello: FASE.fin * ESTIRA + 0.4,
} as const;
/** duración de una consulta, del despegue al sello asentado */
export const DUR = F.sello + 0.3;
/** la cámara llega al encuadre de la consulta un poco antes de que salga */
export const LEAD = 1.0;
/** al terminar, la consulta se retira (su ruta se desvanece) antes de mover la cámara */
export const RETIRO = 0.9;

export interface Solicitud {
  id: string;
  destino: Exclude<NodeId, "sejuve">;
  bloqueada: boolean;
  inicio: number;
}

const T_ZOOM = [1.4, 3.8] as const;
const R1 = T_ZOOM[1] + 0.6 + LEAD;

export const SOLICITUDES: readonly Solicitud[] = (["registro_civil", "cea", "finanzas"] as const).map((destino, i) => ({
  id: destino,
  destino,
  bloqueada: destino === "finanzas",
  inicio: R1 + i * (DUR + RETIRO + LEAD),
}));

const FIN_CONSULTAS = SOLICITUDES[SOLICITUDES.length - 1].inicio + DUR + RETIRO;
/** de vuelta a la zona: el resultado de las tres consultas en sus sedes */
export const T_RESUMEN = FIN_CONSULTAS + LEAD;
export const T_SALIDA = T_RESUMEN + 1.6;
const T_ESTADO = T_SALIDA + 2.2;
export const CICLO = T_ESTADO + 0.8;

export type Encuadre =
  | { tipo: "estado" }
  | { tipo: "zona" }
  /** `sesgo` corre el centro hacia el origen (−) o el destino (+) */
  | { tipo: "par"; destino: Solicitud["destino"]; sesgo: number };

interface Clave {
  t: number;
  e: Encuadre;
}

const SESGO = 0.16;

export const CLAVES: readonly Clave[] = [
  { t: 0, e: { tipo: "estado" } },
  { t: T_ZOOM[0], e: { tipo: "estado" } },
  { t: T_ZOOM[1], e: { tipo: "zona" } },
  { t: T_ZOOM[1] + 0.6, e: { tipo: "zona" } },
  ...SOLICITUDES.flatMap((s) => [
    { t: s.inicio, e: { tipo: "par", destino: s.destino, sesgo: -SESGO } } as Clave,
    // sigue a la ida y se asienta en el destino mientras decide
    { t: s.inicio + F.bajada + 0.3, e: { tipo: "par", destino: s.destino, sesgo: SESGO } } as Clave,
    // acompaña la vuelta
    { t: s.inicio + F.fin, e: { tipo: "par", destino: s.destino, sesgo: -SESGO } } as Clave,
    { t: s.inicio + DUR + RETIRO, e: { tipo: "par", destino: s.destino, sesgo: -SESGO } } as Clave,
  ]),
  { t: T_RESUMEN, e: { tipo: "zona" } },
  { t: T_SALIDA, e: { tipo: "zona" } },
  { t: T_ESTADO, e: { tipo: "estado" } },
  { t: CICLO, e: { tipo: "estado" } },
];

const suave = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** tramo de cámara en curso: de `a` a `b` con avance suavizado `s`; `quieta` si es una pausa */
export function tramo(tc: number): { a: Encuadre; b: Encuadre; s: number; quieta: boolean; indice: number } {
  const t = ((tc % CICLO) + CICLO) % CICLO;
  for (let i = 0; i < CLAVES.length - 1; i++) {
    const k0 = CLAVES[i];
    const k1 = CLAVES[i + 1];
    if (t >= k0.t && t < k1.t) {
      const quieta = JSON.stringify(k0.e) === JSON.stringify(k1.e);
      return { a: k0.e, b: k1.e, s: suave((t - k0.t) / (k1.t - k0.t)), quieta, indice: i };
    }
  }
  const ultimo = CLAVES[CLAVES.length - 1].e;
  return { a: ultimo, b: ultimo, s: 1, quieta: true, indice: CLAVES.length - 1 };
}

/** opacidad de la traza/ruta de una consulta: plena mientras ocurre y se retira por completo al terminar */
export function opacidad(tc: number, s: Solicitud): number {
  const a = tc - s.inicio;
  if (a < 0) return 0;
  if (a <= DUR) return 1;
  return Math.max(0, 1 - (a - DUR) / RETIRO);
}

/**
 * Cuánto se enfoca una consulta (0–1): desde que la cámara va hacia ella hasta que se retira. Mientras
 * hay foco, las sedes que no son origen ni destino bajan de opacidad.
 */
export function foco(tc: number): { destino: Solicitud["destino"] | null; k: number } {
  for (const s of SOLICITUDES) {
    const t0 = s.inicio - LEAD;
    const t1 = s.inicio + DUR + RETIRO;
    if (tc >= t0 && tc < t1) return { destino: s.destino, k: Math.min(1, (tc - t0) / 0.5, (t1 - tc) / 0.5) };
  }
  return { destino: null, k: 0 };
}

/** instante del movimiento reducido: el resumen en la zona, con las tres consultas resueltas */
export const T_QUIETO = T_RESUMEN + 0.6;

/**
 * Clave de la fase del guion en un instante: el tramo de cámara y la etapa de cada consulta. Cambia
 * unas pocas veces por consulta, nunca por cuadro. Es lo único que el diorama le pasa a React; lo que
 * cambia en cada cuadro se pinta fuera de React.
 */
export function claveDeFase(tc: number): string {
  const t = ((tc % CICLO) + CICLO) % CICLO;
  const etapas = SOLICITUDES.map((s) => {
    const a = t - s.inicio;
    if (a < 0) return 0;
    if (a < F.bajada) return 1;
    if (a < F.subida) return 2;
    if (a < F.fin) return 3;
    if (a < DUR) return 4;
    if (a < DUR + RETIRO) return 5;
    return 6;
  });
  return `${tramo(t).indice}:${etapas.join("")}`;
}

/**
 * Instantes del guion que se pueden anclar fuera del ciclo (el inicio ancla uno por sección):
 * - `estado`: el estado completo, antes de entrar a la capital.
 * - `pregunta`: la consulta de SEJUVE ya llegó a Registro Civil y se está verificando.
 * - `firmado`: el sí firmado de Registro Civil acaba de volver a SEJUVE (su traza verde aún se ve).
 * - `bloqueo`: la consulta a Finanzas llegó, Finanzas levantó su cerca y la consulta cayó.
 * - `resumen`: de vuelta a la zona, con el resultado de las tres consultas (el del movimiento reducido).
 */
const [RC, , FIN] = SOLICITUDES;
export const MOMENTOS = {
  estado: 0.7,
  // justo antes del cambio de tramo: la cámara ya está en el encuadre con el que se colocan los rótulos
  pregunta: RC.inicio + F.bajada + 0.29,
  firmado: RC.inicio + F.fin + 0.3,
  bloqueo: FIN.inicio + F.bajada + 1.0,
  resumen: T_QUIETO,
} as const;
