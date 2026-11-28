"use client";
/**
 * Piezas propias del momento «piloto» (viabilidad). Solo las usan las escenas de esta carpeta.
 *
 * La cifra: 21.3 % de los queretanos tiene de 18 a 29 años (CIJ, diagnóstico sociodemográfico de
 * Querétaro sobre el Censo 2020 de INEGI; archivo:doc/pitch-analytics.md, beat 5). En pantalla se dice «más de
 * 1 de cada 5»: cinco figuras con una encendida dirían 20 % exacto.
 */
import { motion, useTransform, type MotionValue } from "motion/react";
import { cn } from "cn";

export const JOVENES = 21.3;
/** de cada 1,000 queretanos, 213 tienen de 18 a 29 años */
export const DE_CADA_MIL = Math.round(JOVENES * 10);
export const FUENTE_JOVENES = "CIJ, diagnóstico de Querétaro sobre el Censo 2020 de INEGI";
/** las tres dependencias del piloto (Finanzas no entra) */
export const SEDES_PILOTO = ["SEJUVE", "Registro Civil", "CEA"] as const;

/** una persona: cabeza y torso; `fill` lo pone quien la usa */
export function Silueta({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 340" className={cn("block", className)} aria-hidden="true">
      <circle cx="80" cy="56" r="48" />
      <path d="M8 340 V188 Q8 124 72 124 H88 Q152 124 152 188 V340 Z" />
    </svg>
  );
}

/**
 * Silueta que se llena desde abajo hasta `nivel` (0..1), sin animar `height`: la máscara baja con
 * `translateY` lo que falta por llenar y el relleno sube lo mismo para quedarse en su sitio.
 */
export function SiluetaLlena({ alto, nivel, className }: { alto: number; nivel: MotionValue<number>; className?: string }) {
  const baja = useTransform(nivel, (k) => (1 - k) * alto);
  const sube = useTransform(baja, (v) => -v);
  return (
    <div className={cn("relative", className)} style={{ height: alto, width: (alto * 160) / 340 }}>
      <Silueta className="h-full w-full fill-muted-foreground/25" />
      <motion.div className="absolute inset-0 overflow-hidden" style={{ y: baja }}>
        <motion.div className="absolute inset-0" style={{ y: sube }}>
          <Silueta className="h-full w-full fill-signal" />
        </motion.div>
      </motion.div>
    </div>
  );
}

/** chip de una dependencia del piloto */
export function Sede({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-4 rounded-full border-2 border-border bg-card px-8 py-4 text-[48px] leading-none font-medium", className)}>
      <span className="size-4 rounded-full bg-signal" aria-hidden="true" />
      {nombre}
    </span>
  );
}
