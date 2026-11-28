/**
 * La línea de fuente de una cifra: discreta y legible (28 px, el mínimo del lienzo). Cada cifra en
 * pantalla lleva la suya (STACK.md: la web no inventa números). Se coloca donde la escena quiera; por
 * omisión, abajo a la izquierda dentro del margen seguro.
 */
import type { CSSProperties, ReactNode } from "react";
import { cn } from "cn";
import { ZONA } from "../lienzo";

export function Fuente({ children, className, style, abajo = true }: { children: ReactNode; className?: string; style?: CSSProperties; abajo?: boolean }) {
  return (
    <p
      className={cn("text-[28px] leading-snug text-muted-foreground", abajo && "absolute", className)}
      style={abajo ? { left: ZONA.margen, bottom: ZONA.margen - 40, maxWidth: ZONA.ancho - 2 * ZONA.margen, ...style } : style}
    >
      <span className="text-muted-foreground/70">Fuente: </span>
      {children}
    </p>
  );
}
