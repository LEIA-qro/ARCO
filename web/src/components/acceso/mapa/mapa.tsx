"use client";
/**
 * El recorrido de Acceso mantiene el logotipo y la atribución fuera de la cámara. Los edificios altos
 * pueden pasar por detrás de "Simulación" y de la atribución: un halo oscuro los mantiene legibles.
 */
import { useCallback, useRef } from "react";
import { ArcoLockup } from "@/components/brand/logo";
import { ATRIBUCION, EscenarioNeon, type Caja2 } from "@/components/mapa";

const HALO = "[text-shadow:0_0_2px_#05080b,0_0_10px_#05080b,0_0_18px_#05080b]";

export function MapaAcceso({ forzarQuieto = false, className }: { forzarQuieto?: boolean; className?: string }) {
  const arriba = useRef<HTMLDivElement>(null);
  const abajo = useRef<HTMLParagraphElement>(null);
  const zonaSegura = useCallback((r: HTMLElement, w: number, h: number): Caja2 => {
    const caja = r.getBoundingClientRect();
    const ar = arriba.current?.getBoundingClientRect();
    const ab = abajo.current?.getBoundingClientRect();
    const lado = Math.max(24, Math.min(72, w * 0.036));
    return { x0: lado, x1: w - lado, y0: (ar ? ar.bottom - caja.top : 120) + 20, y1: (ab ? ab.top - caja.top : h - 48) - 16 };
  }, []);

  return (
    <EscenarioNeon zonaSegura={zonaSegura} quieto={forzarQuieto} className={className}>
      <div ref={arriba} className="absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-[clamp(1.5rem,3.6vw,4.5rem)] pt-[clamp(1.75rem,4vh,3.5rem)]">
        <ArcoLockup className="h-[clamp(4.5rem,10.5vh,8rem)] w-auto shrink-0 text-[#f1f7ff]" />
        <span className={`mt-1 inline-flex shrink-0 items-center gap-1.5 text-sm text-[#a8bac6] ${HALO}`}>
          <span className="size-1.5 rounded-full border border-current" aria-hidden="true" />
          Simulación
        </span>
      </div>
      <p ref={abajo} className={`absolute right-[clamp(1.5rem,3.6vw,4.5rem)] bottom-[clamp(1rem,2.5vh,2rem)] max-w-[26rem] text-right text-xs leading-snug text-[#a8bac6] ${HALO}`}>
        {ATRIBUCION}
      </p>
    </EscenarioNeon>
  );
}
