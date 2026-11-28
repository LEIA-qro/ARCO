/**
 * Contrato de escena del pitch. Una escena es un módulo que exporta un objeto `Escena`; lo registra el
 * `index.ts` de la carpeta de su momento (`escenas/<momento>/index.ts`). Nada más.
 *
 * El componente NO recibe el tiempo por props: lo lee con `useEscena()` (beat actual, se re-renderiza
 * solo al cambiar de beat) y con `useCuadro()` / `useValor()` (cada cuadro, fuera de React).
 * Ver README.md de esta carpeta.
 */
import type { ComponentType } from "react";

/**
 * Los momentos del pitch, en orden (los mismos de web/src/components/pitch/escenas.json). Los nueve
 * primeros son los 3:00; `ficha` (la ficha técnica para las preguntas) va después del cierre y fuera
 * del tiempo: no tiene elegida en `archivo.ts`, y la presentación la encadena como anexo
 * (`presentacion/secuencia.ts`, `ANEXO`).
 */
export const MOMENTOS_PITCH = ["gancho", "problema", "que-es", "solucion", "consulta", "bloqueo", "valor", "piloto", "cierre", "ficha"] as const;
export type MomentoPitch = (typeof MOMENTOS_PITCH)[number];

export type TipoEscena = "datos" | "ui" | "hibrida" | "mundo";

/**
 * Un beat: un tramo de animación que corre solo.
 * - `dur`: segundos que tarda su progreso `p` en ir de 0 a 1.
 * - `delay`: segundos de espera antes de que empiece `p` (opcional).
 * - `hold`: si está, el beat ESPERA AL PRESENTADOR al terminar (un clic lo pasa). En `?auto=1` el
 *   valor es cuántos segundos se queda quieto antes de seguir solo. Sin `hold`, al terminar encadena
 *   el siguiente beat sin clic (p. ej. "a los 5 s se fija la marca").
 */
export interface Beat {
  dur: number;
  delay?: number;
  hold?: number;
}

export interface Escena {
  /** igual que en escenas.json, p. ej. `gancho-a` */
  id: string;
  momento: MomentoPitch;
  nombre: string;
  tipo: TipoEscena;
  beats: readonly Beat[];
  /** dibuja la escena sobre el lienzo de 1920×1080; lee el tiempo con useEscena/useCuadro */
  Componente: ComponentType;
  /** lo que dice quien presenta en cada beat (opcional; para la vista de presentador) */
  notas?: readonly string[];
}

/** Curvas: las de `lib/motion.ts` por nombre, o lineal. */
export type Curva = "out" | "inOut" | "in" | "lineal";

/**
 * Lo que una escena puede leer en un cuadro. Es el mismo objeto en todos los cuadros (no lo guardes:
 * léelo dentro del callback).
 */
export interface Cuadro {
  /** segundos desde que la escena arrancó (o el `?t=` congelado) */
  readonly t: number;
  /** beat actual */
  readonly beat: number;
  /** progreso 0..1 del beat i (1 si ya pasó, 0 si no ha llegado; se revierte al ir atrás) */
  p(i: number): number;
  /** segundos dentro de la animación del beat i (= p(i) · dur) */
  en(i: number): number;
  /** rampa 0..1 entre los segundos t0 y t1 del beat i, con curva (por omisión `out`) */
  rampa(i: number, t0: number, t1: number, curva?: Curva): number;
  /** segundos REALES desde que se entró al beat i (sin tope); null si no se ha llegado */
  desde(i: number): number | null;
  /** segundos desde el primer avance de la presentación (contador global); null si no ha empezado */
  readonly pitch: number | null;
  /** la escena corre dentro de la presentación encadenada (`/pitch/`): `pitch` es su reloj compartido */
  readonly presentacion: boolean;
  /** hora de pared (ms epoch) para mostrar horas; fija cuando la escena está congelada */
  readonly ahora: number;
  readonly congelado: boolean;
  readonly reducido: boolean;
}
