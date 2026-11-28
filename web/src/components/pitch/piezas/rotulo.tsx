/**
 * Rótulo de simulación («○ Simulación · datos de prueba», «Ejemplo», «Esquema»).
 *
 * APAGADO el 2026-11-28 por decisión de Felipe: ninguna animación del pitch lleva ya ese punto con
 * texto encima. La pieza se conserva con la misma firma para no tocar las escenas que la usan; no
 * pinta nada. Para volver a mostrarlo, pon `VISIBLE` en `true`.
 */
import { cn } from "cn";
import { ZONA } from "../lienzo";

const VISIBLE = false;

export function Rotulo({ texto = "Simulación · datos de prueba", className }: { texto?: string; className?: string }) {
  if (!VISIBLE) return null;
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
