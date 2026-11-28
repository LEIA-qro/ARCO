"use client";
/**
 * El lienzo del pitch: 1920×1080 lógicos, escalado para caber en la ventana con barras (letterbox)
 * sobre negro. Todo lo de una escena se posiciona en px de ESTE lienzo, nunca de la ventana.
 *
 * Zonas (constante `ZONA`):
 * - Nada crítico (texto, cifras, el objeto de la idea) fuera del margen seguro de 96 px.
 * - Texto mínimo 28 px en el lienzo: a 1366×768 queda en ~20 px reales, lo que se lee desde el fondo
 *   de una sala. Titulares 72–120 px; cifras gigantes 200+ px. Excepción: las referencias
 *   (`piezas/fuente.tsx`), notas al pie de 18 px.
 * - `?zonas=1` dibuja el margen encima para revisar.
 *
 * La escala se escribe directo en el estilo (ResizeObserver), sin re-render.
 */
import { createContext, useContext, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { cn } from "cn";

export const ZONA = { ancho: 1920, alto: 1080, margen: 96, textoMin: 28 } as const;

/** Una región del lienzo en px lógicos */
export interface Region {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** el lienzo completo y la caja segura */
export const LIENZO: Region = { x: 0, y: 0, w: ZONA.ancho, h: ZONA.alto };
export const SEGURA: Region = { x: ZONA.margen, y: ZONA.margen, w: ZONA.ancho - 2 * ZONA.margen, h: ZONA.alto - 2 * ZONA.margen };

interface ContextoLienzo {
  /** región de un elemento del DOM en px del lienzo (para apuntar el cursor a un botón real) */
  aLienzo(el: Element): Region | null;
  raiz(): HTMLElement | null;
}

const Ctx = createContext<ContextoLienzo | null>(null);

export function useLienzo(): ContextoLienzo {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLienzo va dentro de <Lienzo>");
  return c;
}

export function Lienzo({ children, zonas = false, className }: { children: ReactNode; zonas?: boolean; className?: string }) {
  const marco = useRef<HTMLDivElement>(null);
  const hoja = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const m = marco.current;
    const h = hoja.current;
    if (!m || !h) return;
    const medir = () => {
      const s = Math.min(m.clientWidth / ZONA.ancho, m.clientHeight / ZONA.alto);
      const x = (m.clientWidth - ZONA.ancho * s) / 2;
      const y = (m.clientHeight - ZONA.alto * s) / 2;
      h.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
      h.style.visibility = "visible";
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(m);
    return () => ro.disconnect();
  }, []);

  const ctx = useMemo<ContextoLienzo>(
    () => ({
      raiz: () => hoja.current,
      aLienzo(el) {
        const h = hoja.current;
        if (!h) return null;
        const a = h.getBoundingClientRect();
        const s = a.width / ZONA.ancho || 1;
        const r = el.getBoundingClientRect();
        return { x: (r.left - a.left) / s, y: (r.top - a.top) / s, w: r.width / s, h: r.height / s };
      },
    }),
    [],
  );

  return (
    <div ref={marco} className="fixed inset-0 overflow-hidden bg-black" data-pitch-marco>
      <div
        ref={hoja}
        data-pitch-lienzo
        // los cortes sm…2xl valen siempre aquí dentro (globals.css): las pantallas reales se ven como en
        // la ventana de 1920 px para la que se diseñó el lienzo, aunque la de verdad sea más angosta
        data-escritorio=""
        className={cn("invisible absolute top-0 left-0 origin-top-left overflow-hidden bg-background text-foreground", className)}
        style={{ width: ZONA.ancho, height: ZONA.alto, contain: "layout paint" }}
      >
        <Ctx.Provider value={ctx}>{children}</Ctx.Provider>
        {zonas && (
          <div aria-hidden="true" className="pointer-events-none absolute border-2 border-dashed border-signal/70" style={{ left: SEGURA.x, top: SEGURA.y, width: SEGURA.w, height: SEGURA.h }} />
        )}
      </div>
    </div>
  );
}
