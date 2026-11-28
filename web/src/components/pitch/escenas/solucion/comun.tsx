"use client";
/**
 * Piezas propias del momento «solucion» (solo las usan las escenas de esta carpeta).
 *
 * - Objetos de la analogía, sin marca: `Tarjeta`, `Terminal` (cuerpo con pantalla donde se pinta HTML),
 *   `Banco`. Trazo con `currentColor`.
 * - `Comprobante`: el recibo «Sí» firmado de la página de inicio 3 (arco-wt/l3, inicio/comprobante.tsx),
 *   reimplementado a escala de lienzo y destilado: quién preguntó a quién, la pregunta, el Sí y el sello.
 *   Sin hashes ni filas de detalle (a 1920×1080 no se leen y la voz no los dice).
 * - `Expediente`: la hoja que no se mueve de la figura de la página de inicio 1 (arco-wt/l1,
 *   inicio/figura/piezas.tsx), a escala de lienzo.
 *
 * Datos: los textos de las preguntas son los de la configuración firmada (edad 18–29, residencia en Qro).
 * El fundamento que se muestra es el artículo real de la LPDPPSO-Qro; nunca el `legal_basis` crudo
 * (trae huecos «__»).
 */
import { BadgeCheck, Check } from "lucide-react";
import { motion, type MotionValue } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { ArcoGlyph } from "@/components/brand/logo";

export const PREGUNTA_RC = "¿Tiene entre 18 y 29 años?";
export const PREGUNTA_CEA = "¿Vive en Querétaro?";
export const FUNDAMENTO = "LPDPPSO-Qro art. 64 fr. II";

/** texto marino que sigue legible en oscuro (el marino no se redefine en `.dark`) */
export const MARINO = "text-brand dark:text-foreground";

// ------------------------------------------------------------------ analogía

/** Tarjeta sin marca: chip y banda. */
export function Tarjeta({ className, ancho = 300 }: { className?: string; ancho?: number }) {
  return (
    <svg viewBox="0 0 300 190" width={ancho} height={(ancho * 190) / 300} className={className} aria-hidden="true">
      <rect x="3" y="3" width="294" height="184" rx="22" className="fill-card stroke-current" strokeWidth="5" />
      <rect x="34" y="62" width="58" height="44" rx="8" className="fill-current" opacity="0.55" />
      <path d="M34 84H92M63 62V106" className="stroke-card" strokeWidth="3" />
      <rect x="34" y="138" width="150" height="12" rx="6" className="fill-current" opacity="0.35" />
      <rect x="200" y="138" width="64" height="12" rx="6" className="fill-current" opacity="0.35" />
    </svg>
  );
}

/** Banco sin marca: frontón y columnas. */
export function Banco({ className, ancho = 220 }: { className?: string; ancho?: number }) {
  return (
    <svg viewBox="0 0 220 200" width={ancho} height={(ancho * 200) / 220} className={className} aria-hidden="true">
      <path d="M14 66 L110 12 L206 66 Z" className="fill-none stroke-current" strokeWidth="6" strokeLinejoin="round" />
      {[46, 88, 132, 174].map((x) => (
        <rect key={x} x={x - 9} y="84" width="18" height="78" rx="4" className="fill-current" opacity="0.8" />
      ))}
      <path d="M14 78H206M8 176H212M20 192H200" className="stroke-current" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Terminal de pago sin marca, de frente. `pantalla` es HTML dentro de la pantalla (440×300 px).
 * La ranura del lector queda abajo: la tarjeta entra desde abajo.
 */
export function Terminal({ pantalla, className, pantallaClassName }: { pantalla?: ReactNode; className?: string; pantallaClassName?: string }) {
  return (
    <div className={cn("relative h-[700px] w-[520px] rounded-[56px] border-[5px] border-border bg-card", className)}>
      <div className={cn("absolute top-[40px] left-[40px] h-[300px] w-[440px] overflow-hidden rounded-[28px] bg-muted", pantallaClassName)}>{pantalla}</div>
      <div className="absolute top-[384px] left-[64px] grid grid-cols-3 gap-x-[28px] gap-y-[22px]">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="block h-[52px] w-[112px] rounded-[16px] bg-muted" />
        ))}
      </div>
      {/* ranura */}
      <div className="absolute bottom-[-5px] left-[90px] h-[14px] w-[340px] rounded-t-[8px] bg-background" />
    </div>
  );
}

/** pantalla de la terminal: palomita y «aprobado» en marino (el lado del banco; no es el verde de la firma) */
export function Aprobado({ className }: { className?: string }) {
  return (
    <div className={cn("flex h-full flex-col items-center justify-center gap-5", MARINO, className)}>
      <span className="grid size-[112px] place-items-center rounded-full border-[6px] border-current">
        <Check className="size-[64px]" strokeWidth={3} aria-hidden="true" />
      </span>
      <span className="text-[64px] leading-none font-semibold tracking-tight">aprobado</span>
    </div>
  );
}

// ------------------------------------------------------------------ comprobante

/** El sello del recibo: «Firmado · Ed25519» en verde. */
export function Sello({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-3 rounded-full bg-ok/12 px-6 py-3 text-[32px] leading-none font-medium text-ok", className)}>
      <BadgeCheck className="size-[34px]" aria-hidden="true" />
      Firmado · Ed25519
    </span>
  );
}

/**
 * El comprobante «Sí» a escala de lienzo (1040×480). `resto` = opacidad de todo menos el «Sí» (para que
 * el «Sí» se quede solo y se encoja); `si` = el «Sí» (por omisión `SiGigante`), colocado abajo a la
 * derecha: quien lo anima lo envuelve en un motion.div.
 */
export function Comprobante({ className, si, resto = 1 }: { className?: string; si?: ReactNode; resto?: MotionValue<number> | number }) {
  return (
    <article className={cn("relative h-[480px] w-[1040px]", className)}>
      <motion.div className="absolute inset-0 rounded-[40px] border-[3px] border-border bg-card shadow-2xl shadow-black/40" style={{ opacity: resto }} />
      <motion.header className="relative flex items-center justify-between border-b-2 border-border px-14 py-9" style={{ opacity: resto }}>
        <ArcoGlyph className={cn("size-[56px]", MARINO)} aria-label="Comprobante ARCO" />
        <Sello />
      </motion.header>
      <motion.div className="absolute bottom-[60px] left-14" style={{ opacity: resto }}>
        <p className="text-[34px] leading-tight text-muted-foreground">
          SEJUVE preguntó a <span className="font-medium text-foreground">Registro Civil</span>
        </p>
        <p className="mt-4 max-w-[15ch] text-[64px] leading-[1.05] font-semibold tracking-tight text-foreground">{PREGUNTA_RC}</p>
      </motion.div>
      <div className="absolute right-14 bottom-[60px]">{si ?? <SiGigante />}</div>
    </article>
  );
}

export function SiGigante({ className }: { className?: string }) {
  return <span className={cn("block text-[240px] leading-[0.8] font-semibold tracking-[-0.05em] text-ok", className)}>Sí</span>;
}

// ------------------------------------------------------------------ expediente

/** largo de cada renglón del expediente, en fracción del ancho útil (los de la figura de l1) */
const RENGLONES = [0.5, 0.92, 0.74, 0.86, 0.62, 0.8, 0.44];

/**
 * Expediente: una hoja con renglones. No se mueve; solo se marca el renglón consultado (`marca` 0..1)
 * y aparece la palomita (`hecho` 0..1). Para animarlos por cuadro, pásale refs con `useCuadro`.
 * Aquí se dibuja en coordenadas propias (`w`×`h`) para meterlo en un <svg> de la escena.
 */
export function Expediente({ x, y, w, h, renglon, marcaRef, hechoRef }: { x: number; y: number; w: number; h: number; renglon: number; marcaRef?: React.Ref<SVGGElement>; hechoRef?: React.Ref<SVGPathElement> }) {
  const doblez = Math.round(w * 0.2);
  const m = Math.round(w * 0.14);
  const paso = (h - m * 2) / (RENGLONES.length - 1);
  const ry = y + m + renglon * paso;
  return (
    <g aria-hidden="true">
      <path d={`M${x} ${y}H${x + w - doblez}L${x + w} ${y + doblez}V${y + h}H${x}Z`} className="fill-card stroke-foreground" strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${x + w - doblez} ${y}V${y + doblez}H${x + w}`} className="fill-none stroke-foreground" strokeWidth={3} />
      <g ref={marcaRef} opacity={0}>
        <rect x={x + m - 10} y={ry - 14} width={w - m * 2 + 20} height={28} rx={6} className="fill-signal" opacity={0.35} />
      </g>
      {RENGLONES.map((f, i) => {
        const yy = y + m + i * paso;
        const x2 = x + m + (w - m * 2 - (i === 0 ? doblez : 0)) * f;
        return <line key={i} x1={x + m} x2={x2} y1={yy} y2={yy} className={i === 0 ? "stroke-foreground" : "stroke-muted-foreground"} strokeWidth={i === 0 ? 6 : 4} strokeLinecap="round" opacity={i === 0 ? 1 : 0.7} />;
      })}
      <path ref={hechoRef} d={`M${x + w - m - 26} ${ry}l9 9l18 -18`} className="fill-none stroke-ok" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0} />
    </g>
  );
}
