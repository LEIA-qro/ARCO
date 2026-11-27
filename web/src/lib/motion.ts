// Tokens de movimiento de ARCO. Todo lo que se anime en la web usa estos valores,
// para que la landing, la UI y el pitch se muevan igual.
import type { Transition, Variants } from "motion/react";

export const ease = {
  out: [0.16, 1, 0.3, 1], // entradas: rápido y se asienta
  inOut: [0.76, 0, 0.24, 1], // cambios de estado
  in: [0.7, 0, 0.84, 0], // salidas
} as const;

export const dur = { fast: 0.18, base: 0.35, slow: 0.7, scene: 1.1 } as const;

export const spring = {
  soft: { type: "spring", stiffness: 170, damping: 26 },
  snappy: { type: "spring", stiffness: 420, damping: 32 },
} satisfies Record<string, Transition>;

/** Pausa entre acciones de una demo guiada (clic, espera, clic). */
export const ACTION_GAP = 0.7;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: dur.slow, ease: ease.out } },
};

export const stagger = (each = 0.06, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: each, delayChildren: delay } },
});
