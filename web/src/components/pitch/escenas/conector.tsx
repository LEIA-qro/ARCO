/**
 * El conector de ARCO: un círculo azul con el glifo dentro. Es la misma pieza en «Qué es ARCO»
 * (`que-es/que-es-c.tsx`) y en «Viabilidad» (`piloto/piloto-h.tsx`): misma forma, color y proporción;
 * solo cambia el tamaño. Va montado sobre el borde del recinto de la dependencia y lleva un anillo del
 * color del fondo que lo separa del muro.
 *
 * - `MarcaConector`: el dibujo en SVG, centrado en el origen (para planos en SVG).
 * - `ConectorArco`: lo mismo como elemento HTML de `diametro` px.
 */
import { cn } from "cn";
import { ArcoGlyph } from "@/components/brand/logo";

/** lado del glifo respecto al diámetro del círculo */
export const GLIFO_POR_DIAMETRO = 0.68;
/** grosor del anillo, en px de pantalla */
export const ANILLO = 6;

export function MarcaConector({ r }: { r: number }) {
  const lado = 2 * r * GLIFO_POR_DIAMETRO;
  return (
    <>
      <circle r={r} className="fill-signal stroke-background" strokeWidth={ANILLO} style={{ vectorEffect: "non-scaling-stroke" }} />
      <ArcoGlyph x={-lado / 2} y={-lado / 2} width={lado} height={lado} className="text-signal-foreground" aria-hidden="true" />
    </>
  );
}

export function ConectorArco({ diametro, className }: { diametro: number; className?: string }) {
  const r = diametro / 2;
  return (
    <svg width={diametro} height={diametro} viewBox={`${-r} ${-r} ${diametro} ${diametro}`} className={cn("block overflow-visible", className)} aria-hidden="true">
      <MarcaConector r={r} />
    </svg>
  );
}
