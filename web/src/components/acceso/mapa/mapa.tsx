"use client";
/**
 * Display del acceso: el estado de Querétaro como diorama, a sangre en todo el panel izquierdo, con una
 * cámara que se acerca y sigue cada consulta. Empieza en el estado completo (un marcador con ondas
 * señala la capital); la cámara entra hasta la zona de las sedes, donde las dependencias aparecen como
 * marcadores clavados en su ubicación real; cada consulta sale de SEJUVE como un rombo sellado que vuela
 * en arco al custodio con la cámara siguiéndola, y la respuesta firmada vuelve como un sello redondo. La
 * de Finanzas choca con la frontera de Finanzas (una cerca que se levanta) y cae. Al final abre de nuevo
 * al estado. Guion y tiempos: guion.ts; familia de marcas: marcas.tsx. Simulación: antes de iniciar
 * sesión no se muestra el stream real.
 *
 * Rendimiento (ver lienzo.ts, pintor.ts, motor.ts): React solo monta el display y se entera de los
 * cambios de fase del guion; el cuadro a cuadro va por fuera. La placa del estado es un mapa de bits
 * que se mueve con una matriz CSS 2D en su propia capa; las marcas son un SVG chico cuyos atributos se
 * escriben directamente. Se pausa con la pestaña oculta o el display sin tamaño.
 *
 * Ilusión de 3D sin `perspective` ni `rotate3d` (escena.ts). `?t=<s>` congela un instante;
 * `?muestra=nodos` muestra la lámina de marcas; con movimiento reducido queda el encuadre del resumen.
 */
import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import type { Area } from "./camara";
import { T_QUIETO } from "./guion";
import { LaminaNodos } from "./lamina";
import { crearMotor } from "./motor";
import { Pintor } from "./pintor";
import { ATRIBUCION } from "./queretaro";

/** `?t=<s>` congela la coreografía en ese segundo del ciclo (revisión: la captura no puede esperar) */
function useInstante() {
  const [t, setT] = useState<number | null>(null);
  useLayoutEffect(() => {
    const crudo = new URLSearchParams(window.location.search).get("t");
    const v = crudo === null ? NaN : Number(crudo);
    if (Number.isFinite(v) && v >= 0) setT(v);
  }, []);
  return t;
}

/** `?muestra=nodos` cambia el diorama por la lámina de marcas (revisión) */
function useMuestra() {
  const [m, setM] = useState(false);
  useLayoutEffect(() => {
    setM(new URLSearchParams(window.location.search).get("muestra") === "nodos");
  }, []);
  return m;
}

type Medidas = { __arcoReloj?: number; __arcoRenders?: number; __arcoRasters?: number };

export function MapaAcceso({ forzarQuieto = false, className }: { forzarQuieto?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const instante = useInstante();
  const muestra = useMuestra();
  const congelado = instante ?? (reduce || forzarQuieto ? T_QUIETO : null);
  const raiz = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const lienzoA = useRef<HTMLCanvasElement>(null);
  const lienzoB = useRef<HTMLCanvasElement>(null);
  const localA = useRef<HTMLCanvasElement>(null);
  const localB = useRef<HTMLCanvasElement>(null);
  const arriba = useRef<HTMLDivElement>(null);
  const abajo = useRef<HTMLParagraphElement>(null);
  // la única entrada de React: la fase del guion (cambia unas pocas veces por consulta)
  const [fase, setFase] = useState("");
  const [lamina, setLamina] = useState<{ w: number; h: number } | null>(null);
  if (typeof window !== "undefined") (window as Medidas).__arcoRenders = ((window as Medidas).__arcoRenders ?? 0) + 1;

  useEffect(() => {
    const r = raiz.current;
    if (!r || !svg.current || !lienzoA.current || !lienzoB.current || !localA.current || !localB.current) return;
    if (muestra) {
      const ro = new ResizeObserver(() => setLamina({ w: r.clientWidth, h: Math.round(r.clientHeight * 0.72) }));
      ro.observe(r);
      return () => ro.disconnect();
    }
    const pintor = new Pintor(svg.current, [lienzoA.current, lienzoB.current], [localA.current, localB.current], r);
    const canvasA = lienzoA.current;
    const motor = crearMotor({
      pintar: (t, rx, ry) => {
        (window as Medidas).__arcoReloj = t;
        pintor.pintar(t, rx, ry);
        (window as Medidas).__arcoRasters = pintor.lienzo.rasterizados;
      },
      onFase: setFase,
      raf: (cb) => requestAnimationFrame(cb),
      cancelar: (id) => cancelAnimationFrame(id),
      ahora: () => performance.now(),
    });

    const medir = () => {
      const w = r.clientWidth;
      const h = r.clientHeight;
      if (!w || !h || document.hidden) {
        motor.detener();
        return;
      }
      const caja = r.getBoundingClientRect();
      const ar = arriba.current?.getBoundingClientRect();
      const ab = abajo.current?.getBoundingClientRect();
      const lado = Math.max(24, Math.min(72, w * 0.036));
      const area: Area = {
        w,
        h,
        seguro: { x0: lado, x1: w - lado, y0: (ar ? ar.bottom - caja.top : 120) + 20, y1: (ab ? ab.top - caja.top : h - 48) - 16 },
      };
      pintor.tamano(area);
      if (congelado !== null) motor.fijo(congelado);
      else motor.iniciar();
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(r);
    let vivo = true;
    document.fonts?.ready.then(() => vivo && medir());
    const visible = () => (document.hidden ? motor.detener() : medir());
    document.addEventListener("visibilitychange", visible);
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const c = r.getBoundingClientRect();
      if (e.clientX < c.left || e.clientX > c.right || e.clientY < c.top || e.clientY > c.bottom) return;
      motor.puntero(Math.max(-1, Math.min(1, ((e.clientX - c.left) / c.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - c.top) / c.height) * 2 - 1)), performance.now());
    };
    if (congelado === null) window.addEventListener("pointermove", mover, { passive: true });
    // cambio de tema: los colores de la placa se leen al rasterizar
    const mo = new MutationObserver(() => {
      pintor.lienzo.invalidar();
      if (congelado !== null) motor.fijo(congelado);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      vivo = false;
      motor.detener();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pointermove", mover);
      // el worker de la placa se cierra solo si el display de verdad se desmontó
      queueMicrotask(() => {
        if (!canvasA.isConnected) pintor.lienzo.destruir();
      });
    };
  }, [congelado, muestra]);

  return (
    <div ref={raiz} className={cn("relative h-full min-h-0 overflow-hidden", className)} data-fase={fase}>
      {/* la placa: mapa de bits movido con una matriz CSS, en su propia capa (doble búfer en el worker) */}
      <canvas ref={lienzoA} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      <canvas ref={lienzoB} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      {/* respaldo en el hilo principal si el worker no se puede usar (los de arriba ya se transfirieron) */}
      <canvas ref={localA} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      <canvas ref={localB} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      {/* bruma hacia el horizonte y apoyo de contraste para el logo y el crédito (sin cajas) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-muted via-muted/60 to-transparent dark:from-card dark:via-card/60" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-muted/80 to-transparent dark:from-card/80" />
      <svg ref={svg} className={cn("pointer-events-none absolute inset-0 h-full w-full", muestra && "hidden")} aria-hidden="true" />
      {muestra && lamina && (
        <div className="absolute inset-x-0 top-[20%] bottom-[8%]">
          <LaminaNodos w={lamina.w} h={lamina.h} />
        </div>
      )}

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
    </div>
  );
}
