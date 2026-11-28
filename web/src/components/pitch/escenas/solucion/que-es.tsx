"use client";
/**
 * Piezas de las opciones «Qué es ARCO» (solucion-g … solucion-k). Solo las usan esas escenas.
 *
 * Lo que dicen las cinco, contrastado con el código (28-nov):
 * - El conector lee la base de la dependencia en solo lectura (`node/predicates.py`, `mode=ro`); no hay
 *   base central y el expediente no se copia.
 * - La consulta es un predicado de sí o no con su finalidad (`purpose_code`), autorizado por una política
 *   firmada (`config/global_config.yaml`, quórum 2 de 3 en `registry/trust.py`).
 * - La respuesta va firmada con Ed25519 (JWS EdDSA) y viaja cifrada.
 * - Las dos dependencias la registran en su bitácora, sin el valor de la respuesta ni la CURP
 *   (`common/audit.py`).
 *
 * Color: azul `signal` = la pregunta; verde `ok` = el sí firmado. Ninguna usa rojo: aquí no hay rechazo.
 */
import { BadgeCheck } from "lucide-react";
import { motion } from "motion/react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro } from "../../tipos";

/** la finalidad y la política reales de la consulta de edad (config/global_config.yaml) */
export const FINALIDAD = "SEJUVE-JUVENTUDES-2026";
export const POLITICA = "POL-SEJUVE-RC-001";

type Prog = (c: Cuadro) => number;

/** Hoja con esquina doblada y renglones. `tono`: el original (tinta) o una copia (gris). */
export function Hoja({ ancho = 220, tono = "original", className }: { ancho?: number; tono?: "original" | "copia"; className?: string }) {
  const copia = tono === "copia";
  return (
    <svg width={ancho} height={Math.round(ancho * 1.3)} viewBox="0 0 200 260" className={cn("block", className)} aria-hidden="true">
      <path d="M4 4H146L196 54V256H4Z" className={cn("fill-card", copia ? "stroke-muted-foreground/70" : "stroke-foreground")} strokeWidth={copia ? 4 : 5} strokeLinejoin="round" />
      <path d="M146 4V54H196" className={cn("fill-none", copia ? "stroke-muted-foreground/70" : "stroke-foreground")} strokeWidth={4} strokeLinejoin="round" />
      {[84, 118, 152, 186, 220].map((y, i) => (
        <path key={y} d={`M32 ${y}H${[150, 168, 132, 168, 104][i]}`} className={copia ? "stroke-muted-foreground/45" : "stroke-muted-foreground/80"} strokeWidth={8} strokeLinecap="round" />
      ))}
    </svg>
  );
}

/** Un punto que recorre un tramo horizontal; solo se ve mientras viaja. */
export function Viajero({ x0, x1, y, prog, tono = "pregunta", r = 18 }: { x0: number; x1: number; y: number; prog: Prog; tono?: "pregunta" | "si" | "neutro"; r?: number }) {
  const x = useValor((c) => mezcla(x0, x1, prog(c)));
  const o = useValor((c) => {
    const p = prog(c);
    return p > 0 && p < 1 ? 1 : 0;
  });
  return (
    <motion.span
      className={cn("absolute rounded-full", tono === "si" ? "bg-ok" : tono === "neutro" ? "bg-muted-foreground" : "bg-signal")}
      style={{ left: -r, top: y - r, width: 2 * r, height: 2 * r, x, opacity: o }}
    />
  );
}

/** El sí firmado: la palabra y la insignia, en verde. Sin `insignia` cuando al lado va el `Sello`. */
export function Si({ px = 160, insignia = true, className }: { px?: number; insignia?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center font-semibold text-ok", className)} style={{ fontSize: px, lineHeight: 0.85, letterSpacing: "-0.04em", gap: px * 0.14 }}>
      Sí
      {insignia && <BadgeCheck style={{ width: px * 0.5, height: px * 0.5 }} strokeWidth={2} aria-hidden="true" />}
    </span>
  );
}
