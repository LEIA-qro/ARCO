/**
 * Rótulo de simulación para escenas de UI y mundo: la demo del pitch está actuada por guion con
 * componentes reales y datos de prueba, y se dice. Discreto, abajo a la izquierda, dentro del margen.
 */
import { cn } from "cn";
import { ZONA } from "../lienzo";

export function Rotulo({ texto = "Simulación · datos de prueba", className }: { texto?: string; className?: string }) {
  return (
    <p
      className={cn("pointer-events-none absolute inline-flex items-center gap-3 text-[28px] leading-none text-muted-foreground", className)}
      style={{ left: ZONA.margen, bottom: ZONA.margen - 40 }}
    >
      <span className="size-3 rounded-full border-2 border-current" aria-hidden="true" />
      {texto}
    </p>
  );
}
