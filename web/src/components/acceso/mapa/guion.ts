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
 * abre otra vez al estado.
 */
import type { NodeId } from "@/lib/arco/types";
import { FASE } from "../partitura/simulacion";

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
const LEAD = 0.7;

export interface Solicitud {
  id: string;
  destino: Exclude<NodeId, "sejuve">;
  bloqueada: boolean;
  inicio: number;
}

const T_ZOOM = [1.4, 3.6] as const;
const R1 = T_ZOOM[1] + 0.6 + LEAD;

export const SOLICITUDES: readonly Solicitud[] = (["registro_civil", "cea", "finanzas"] as const).map((destino, i) => ({
  id: destino,
  destino,
  bloqueada: destino === "finanzas",
  inicio: R1 + i * (DUR + LEAD),
}));

const FIN_CONSULTAS = SOLICITUDES[SOLICITUDES.length - 1].inicio + DUR;
/** de vuelta a la zona: las tres consultas resueltas a la vista */
export const T_RESUMEN = FIN_CONSULTAS + 0.8;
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
    { t: s.inicio + DUR, e: { tipo: "par", destino: s.destino, sesgo: -SESGO } } as Clave,
  ]),
  { t: T_RESUMEN, e: { tipo: "zona" } },
  { t: T_SALIDA, e: { tipo: "zona" } },
  { t: T_ESTADO, e: { tipo: "estado" } },
  { t: CICLO, e: { tipo: "estado" } },
];

const suave = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** tramo de cámara en curso: de `a` a `b` con avance suavizado `s`; `quieta` si es una pausa */
export function tramo(tc: number): { a: Encuadre; b: Encuadre; s: number; quieta: boolean } {
  const t = ((tc % CICLO) + CICLO) % CICLO;
  for (let i = 0; i < CLAVES.length - 1; i++) {
    const k0 = CLAVES[i];
    const k1 = CLAVES[i + 1];
    if (t >= k0.t && t < k1.t) {
      const quieta = JSON.stringify(k0.e) === JSON.stringify(k1.e);
      return { a: k0.e, b: k1.e, s: suave((t - k0.t) / (k1.t - k0.t)), quieta };
    }
  }
  const ultimo = CLAVES[CLAVES.length - 1].e;
  return { a: ultimo, b: ultimo, s: 1, quieta: true };
}

/** opacidad de una consulta: plena mientras ocurre, tenue cuando ya pasó, plena en el resumen, se va al abrir */
export function opacidad(tc: number, s: Solicitud): number {
  const a = tc - s.inicio;
  if (a < 0) return 0;
  if (tc >= T_SALIDA) return Math.max(0, 1 - (tc - T_SALIDA) / 1.2);
  if (tc >= FIN_CONSULTAS) return Math.min(1, 0.35 + (0.65 * (tc - FIN_CONSULTAS)) / 0.8);
  if (a <= DUR) return 1;
  return Math.max(0.35, 1 - (0.65 * (a - DUR)) / LEAD);
}

/** instante del movimiento reducido: el resumen en la zona, con las tres consultas resueltas */
export const T_QUIETO = T_RESUMEN + 0.6;
