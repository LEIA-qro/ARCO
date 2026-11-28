"use client";
/**
 * Display del acceso: configura el diorama compartido (`@/components/mapa`) para medio panel, a sangre,
 * con el ciclo por tiempo. Aquí solo va lo propio del acceso: el logo y "Simulación" arriba, el crédito
 * de INEGI abajo, la bruma del panel y la zona segura que los deja libres. La coreografía, la placa, las
 * marcas y los parámetros de revisión (`?t=`, `?muestra=nodos`, `?placa=local`) son del motor.
 *
 * `NOMBRES_MUNICIPIOS`: la capa de nombres de municipios del motor, lista y apagada en el acceso.
 */
import { useCallback, useRef } from "react";
import { ArcoLockup } from "@/components/brand/logo";
import { ATRIBUCION, Diorama, type Caja2 } from "@/components/mapa";

export const NOMBRES_MUNICIPIOS = false;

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
    <Diorama
      zonaSegura={zonaSegura}
      quieto={forzarQuieto}
      nombres={NOMBRES_MUNICIPIOS}
      className={className}
      fondo={
        <>
          {/* bruma hacia el horizonte y apoyo de contraste para el logo y el crédito (sin cajas) */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-muted via-muted/60 to-transparent dark:from-card dark:via-card/60" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-muted/80 to-transparent dark:from-card/80" />
        </>
      }
    >
      <div ref={arriba} className="absolute inset-x-0 top-0 flex items-start justify-between gap-6 px-[clamp(1.5rem,3.6vw,4.5rem)] pt-[clamp(1.75rem,4vh,3.5rem)]">
        <ArcoLockup className="h-[clamp(4.5rem,10.5vh,8rem)] w-auto shrink-0 text-brand dark:text-foreground" />
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
          <span className="size-1.5 rounded-full border border-current" aria-hidden="true" />
          Simulación
        </span>
      </div>
      <p ref={abajo} className="absolute right-[clamp(1.5rem,3.6vw,4.5rem)] bottom-[clamp(1rem,2.5vh,2rem)] max-w-[26rem] text-right text-xs leading-snug text-muted-foreground">
        {ATRIBUCION}
      </p>
    </Diorama>
  );
}
