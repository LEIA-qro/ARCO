/**
 * La línea de tiempo del cierre de consulta-g en «Mis datos» (beats 6 y 7), como funciones puras.
 *
 * Todo lo que se ve en el cierre sale de UN solo tiempo `tau` que nunca se adelanta a sí mismo:
 * tarjeta cerrada → el cursor la despliega → cursor sobre «Denunciar esta consulta» → clic → formulario.
 * El tiempo del beat 7 solo cuenta cuando el beat 6 ya terminó: aunque quien presenta dé clic antes de
 * tiempo (el motor completa lo pendiente a 3×), el formulario no puede aparecer sin que antes se haya
 * visto la tarjeta abierta y el clic sobre el botón.
 */
import { CURVAS, clamp01 } from "../../motor/curvas";

export const CIERRE = {
  /** duración del beat 6 (la tarjeta) */
  dur6: 2.6,
  /** el cursor da clic en la tarjeta y empieza a desplegarse */
  abre: 1.5,
  /** ya está abierta del todo */
  abierta: 2.1,
  /** segundos del beat 7: llega al botón y da clic */
  denunciar: 0.4,
  /** la lista se va… */
  seVa: [0.5, 0.9],
  /** …y llega el formulario */
  llega: [0.6, 1.0],
} as const;

/** El tiempo único del cierre a partir de los segundos corridos de los beats 6 y 7. */
export function tiempoCierre(en6: number, en7: number): number {
  const a = Math.max(0, Math.min(en6, CIERRE.dur6));
  return a >= CIERRE.dur6 ? CIERRE.dur6 + Math.max(0, en7) : a;
}

const rampa = (tau: number, t0: number, t1: number) => CURVAS.inOut(clamp01((tau - t0) / (t1 - t0)));

export interface EstadoCierre {
  /** 0 cerrada … 1 desplegada */
  abre: number;
  /** el cursor ya dio clic en la tarjeta */
  clicTarjeta: boolean;
  /** el cursor ya dio clic en «Denunciar esta consulta» */
  clicDenunciar: boolean;
  /** opacidad de la lista y del formulario */
  lista: number;
  formulario: number;
}

export function estadoCierre(tau: number): EstadoCierre {
  const t7 = tau - CIERRE.dur6;
  return {
    abre: rampa(tau, CIERRE.abre, CIERRE.abierta),
    clicTarjeta: tau >= CIERRE.abre,
    clicDenunciar: t7 >= CIERRE.denunciar,
    lista: 1 - rampa(t7, CIERRE.seVa[0], CIERRE.seVa[1]),
    formulario: rampa(t7, CIERRE.llega[0], CIERRE.llega[1]),
  };
}
