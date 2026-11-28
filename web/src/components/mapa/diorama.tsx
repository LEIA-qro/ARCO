"use client";
/**
 * El diorama de Querétaro: el único dibujante del estado en la web. Lo usan el acceso (medio panel,
 * ciclo por tiempo) y el inicio (página completa, reloj guiado por el scroll).
 *
 * El estado como diorama con una cámara que se acerca y sigue cada consulta. Empieza en el estado
 * completo (un marcador con ondas señala la capital); la cámara entra hasta la zona de las sedes, donde
 * las dependencias aparecen como marcadores clavados en su ubicación real; cada consulta sale de SEJUVE
 * como un rombo sellado que vuela en arco al custodio con la cámara siguiéndola, y la respuesta firmada
 * vuelve como un sello redondo. La de Finanzas choca con la frontera de Finanzas (una cerca que se
 * levanta) y cae. Guion y tiempos: guion.ts; familia de marcas: marcas.tsx. Simulación: no se muestra
 * el stream real.
 *
 * Rendimiento (ver lienzo.ts, pintor.ts, motor.ts): React solo monta el display y se entera de los
 * cambios de fase del guion; el cuadro a cuadro va por fuera. La placa del estado es un mapa de bits
 * que se mueve con una matriz CSS 2D en su propia capa; las marcas son un SVG chico cuyos atributos se
 * escriben directamente. Se pausa con la pestaña oculta o el display sin tamaño.
 *
 * Ilusión de 3D sin `perspective` ni `rotate3d` (escena.ts). Parámetros de revisión: `?t=<s>` congela
 * un instante; `?muestra=nodos` muestra la lámina de marcas; `?placa=local` fuerza la placa en el hilo
 * principal (lienzo.ts).
 */
import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "cn";
import type { Caja2 } from "./camara";
import type { ConductorScroll } from "./conductor";
import { T_QUIETO } from "./guion";
import { LaminaNodos } from "./lamina";
import { crearMotor } from "./motor";
import { Pintor } from "./pintor";

/** `?t=<s>` congela la coreografía en ese segundo del guion (revisión: la captura no puede esperar) */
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

export interface PropsDiorama {
  /**
   * Zona segura en px del display: lo que queda libre de texto encima. Los encuadres de la cámara y
   * los rótulos se calculan dentro de ella; el plano sigue a sangre por fuera.
   */
  zonaSegura: (raiz: HTMLElement, w: number, h: number) => Caja2;
  /** sin animación (además de `prefers-reduced-motion`): un encuadre fijo */
  quieto?: boolean;
  /**
   * Reloj guiado (inicio): el scroll gobierna el guion en lugar del tiempo real. Quieto, el encuadre
   * fijo es el ancla de la sección más cercana. Sin conductor: el ciclo del acceso, y quieto, el resumen.
   */
  conductor?: ConductorScroll;
  /** capa de nombres de municipios (apagada por omisión) */
  nombres?: boolean;
  /**
   * Instante del guion fijado desde fuera (el pitch lo usa al congelar o con movimiento reducido).
   * Un número congela ahí y gana sobre `?t=`; `null` = no leer `?t=` (el pitch usa `?t=` para sus
   * propios segundos). Sin la prop, manda `?t=` como siempre.
   */
  instante?: number | null;
  /** entre la placa y las marcas (bruma, degradados de contraste) */
  fondo?: ReactNode;
  /** encima de todo (logo, créditos) */
  children?: ReactNode;
  className?: string;
}

export function Diorama({ zonaSegura, quieto = false, conductor, nombres = false, instante: fijo, fondo, children, className }: PropsDiorama) {
  const reduce = useReducedMotion();
  const deUrl = useInstante();
  const instante = fijo !== undefined ? fijo : deUrl;
  const muestra = useMuestra();
  const estatico = reduce || quieto;
  const congelado = instante ?? (estatico && !conductor ? T_QUIETO : null);
  const raiz = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const lienzoA = useRef<HTMLCanvasElement>(null);
  const lienzoB = useRef<HTMLCanvasElement>(null);
  const localA = useRef<HTMLCanvasElement>(null);
  const localB = useRef<HTMLCanvasElement>(null);
  // la zona segura se lee en cada medición, sin volver a montar el motor
  const zona = useRef(zonaSegura);
  zona.current = zonaSegura;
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
    const pintor = new Pintor(svg.current, [lienzoA.current, lienzoB.current], [localA.current, localB.current], r, { nombres });
    const canvasA = lienzoA.current;
    // guiado y estático: un encuadre fijo por sección, sin reloj
    const porSeccion = congelado === null && estatico && !!conductor;
    const motor = crearMotor({
      pintar: (t, rx, ry, vida) => {
        (window as Medidas).__arcoReloj = t;
        pintor.pintar(t, rx, ry, vida);
        (window as Medidas).__arcoRasters = pintor.lienzo.rasterizados;
      },
      onFase: setFase,
      raf: (cb) => requestAnimationFrame(cb),
      cancelar: (id) => cancelAnimationFrame(id),
      ahora: () => performance.now(),
      conductor: porSeccion ? undefined : conductor,
    });
    const fijoDeSeccion = () => motor.fijo(conductor!.anclas[conductor!.seccion] ?? T_QUIETO);
    const quieta = () => (congelado !== null ? motor.fijo(congelado) : porSeccion ? fijoDeSeccion() : motor.iniciar());

    const medir = () => {
      const w = r.clientWidth;
      const h = r.clientHeight;
      if (!w || !h || document.hidden) {
        motor.detener();
        return;
      }
      pintor.tamano({ w, h, seguro: zona.current(r, w, h) });
      quieta();
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(r);
    let vivo = true;
    document.fonts?.ready.then(() => vivo && medir());
    const visible = () => (document.hidden ? motor.detener() : medir());
    document.addEventListener("visibilitychange", visible);
    const quitarSeccion = porSeccion ? conductor!.alCambiarSeccion(fijoDeSeccion) : undefined;
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const c = r.getBoundingClientRect();
      if (e.clientX < c.left || e.clientX > c.right || e.clientY < c.top || e.clientY > c.bottom) return;
      motor.puntero(Math.max(-1, Math.min(1, ((e.clientX - c.left) / c.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - c.top) / c.height) * 2 - 1)), performance.now());
    };
    const animado = congelado === null && !porSeccion;
    if (animado) window.addEventListener("pointermove", mover, { passive: true });
    // cambio de tema: los colores de la placa se leen al rasterizar
    const mo = new MutationObserver(() => {
      pintor.lienzo.invalidar();
      if (!animado) quieta();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => {
      vivo = false;
      motor.detener();
      ro.disconnect();
      mo.disconnect();
      quitarSeccion?.();
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pointermove", mover);
      // el worker de la placa se cierra solo si el display de verdad se desmontó
      queueMicrotask(() => {
        if (!canvasA.isConnected) pintor.lienzo.destruir();
      });
    };
  }, [congelado, muestra, nombres, estatico, conductor]);

  return (
    <div ref={raiz} className={cn("relative h-full min-h-0 overflow-hidden", className)} data-fase={fase}>
      {/* la placa: mapa de bits movido con una matriz CSS, en su propia capa (doble búfer en el worker) */}
      <canvas ref={lienzoA} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      <canvas ref={lienzoB} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      {/* respaldo en el hilo principal si el worker no se puede usar (los de arriba ya se transfirieron) */}
      <canvas ref={localA} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      <canvas ref={localB} className="pointer-events-none absolute top-0 left-0 origin-top-left will-change-transform" aria-hidden="true" />
      {fondo}
      <svg ref={svg} className={cn("pointer-events-none absolute inset-0 h-full w-full", muestra && "hidden")} aria-hidden="true" />
      {muestra && lamina && (
        <div className="absolute inset-x-0 top-[20%] bottom-[8%]">
          <LaminaNodos w={lamina.w} h={lamina.h} />
        </div>
      )}
      {children}
    </div>
  );
}
