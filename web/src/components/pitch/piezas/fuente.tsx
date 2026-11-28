"use client";
/**
 * La referencia de una cifra o del mapa: una nota al pie de pantalla grande. Cada cifra en pantalla
 * lleva la suya (STACK.md: la web no inventa números), pero no compite con el contenido: se lee si
 * alguien la busca y nada más.
 *
 * Es la ÚNICA excepción a «texto mínimo 28 px» del lienzo: 18 px, peso normal, contraste bajo
 * (blanco al 40 % en oscuro, tinta al 55 % en claro, blanco al 45 % sobre marino), en una sola línea y
 * pegada a una esquina de abajo, en la franja del margen: 96 px de los lados y 56 px del borde de
 * abajo, la misma línea del `Rotulo`. El contenido llega hasta la zona segura (96 px), así que ahí la
 * nota nunca lo toca; y 56 px sigue dentro del 5 % que un proyector puede comerse por los bordes. El
 * estilo vive aquí y en ningún otro lado: las escenas eligen la esquina (`esquina`) y el fondo
 * (`sobre`), no tamaños ni colores. El crédito del mapa (`MapaPitch`) usa esta misma pieza.
 *
 * Si la escena tiene `Rotulo` (abajo a la izquierda), la referencia va abajo a la derecha. Dos
 * referencias en la misma esquina (la de la cifra y la del mapa) van en UNA `Fuente` con `lineas`,
 * una encima de otra; nunca dos piezas encimadas.
 */
import { motion, type MotionValue } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { ZONA } from "../lienzo";

export type Esquina = "abajo-izquierda" | "abajo-derecha";

/** distancia al borde de abajo: la línea del `Rotulo` (`ZONA.margen - 40`) */
const ABAJO = ZONA.margen - 40;

/** un renglón de `lineas`: el texto, o el texto con su propia opacidad (la cifra entra y sale; el mapa se queda) */
export type LineaFuente = ReactNode | { texto: ReactNode; opacidad: MotionValue<number> };
const conOpacidad = (l: LineaFuente): l is { texto: ReactNode; opacidad: MotionValue<number> } => typeof l === "object" && l !== null && "opacidad" in l;

/** el estilo de toda referencia del pitch (tamaño, interlineado, peso, color por tema) */
export const CLASE_REFERENCIA = "text-[18px] leading-[1.3] font-normal tracking-[0.01em] whitespace-nowrap";
const TONO = {
  fondo: "text-foreground/55 dark:text-foreground/40",
  marino: "text-white/45",
} as const;

export function Fuente({
  children,
  lineas,
  esquina = "abajo-izquierda",
  sobre = "fondo",
}: {
  children?: ReactNode;
  /** varias referencias en la misma esquina, una por renglón (en vez de `children`) */
  lineas?: readonly LineaFuente[];
  esquina?: Esquina;
  /** `marino`: sobre el sello del cierre (mismo tono en los dos temas) */
  sobre?: keyof typeof TONO;
}) {
  const derecha = esquina === "abajo-derecha";
  return (
    <p
      data-pitch-referencia=""
      className={cn("pointer-events-none absolute", CLASE_REFERENCIA, TONO[sobre], derecha && "text-right")}
      style={{ [derecha ? "right" : "left"]: ZONA.margen, bottom: ABAJO, maxWidth: ZONA.ancho - 2 * ZONA.margen }}
    >
      {lineas ? (
        lineas.map((l, i) =>
          conOpacidad(l) ? (
            <motion.span key={i} className="block" style={{ opacity: l.opacidad }}>
              Fuente: {l.texto}
            </motion.span>
          ) : (
            <span key={i} className="block">
              Fuente: {l}
            </span>
          ),
        )
      ) : (
        <>Fuente: {children}</>
      )}
    </p>
  );
}
