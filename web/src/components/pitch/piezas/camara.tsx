"use client";
/**
 * Cámara: encuadra una región `{x, y, w, h}` del lienzo (px lógicos) y la hace llenar el cuadro,
 * centrada y sin deformar. Un solo `transform` por cuadro sobre la capa: sin relayout, el contenido
 * real de adentro no se entera. La región la da la escena en cada cuadro, normalmente interpolando
 * encuadres con `entreRegiones(a, b, c.rampa(i, 0, dur, "inOut"))`.
 */
import { useRef, type ReactNode } from "react";
import { cn } from "cn";
import { mezcla } from "../motor/curvas";
import { useCuadro } from "../motor/contexto";
import { LIENZO, ZONA, type Region } from "../lienzo";
import type { Cuadro } from "../tipos";

export function entreRegiones(a: Region, b: Region, s: number): Region {
  return { x: mezcla(a.x, b.x, s), y: mezcla(a.y, b.y, s), w: mezcla(a.w, b.w, s), h: mezcla(a.h, b.h, s) };
}

/** transform CSS que lleva la región `r` a llenar el lienzo */
export function transformDe(r: Region): string {
  const s = Math.min(ZONA.ancho / r.w, ZONA.alto / r.h);
  const tx = (ZONA.ancho - r.w * s) / 2 - r.x * s;
  const ty = (ZONA.alto - r.h * s) / 2 - r.y * s;
  return `translate(${tx}px, ${ty}px) scale(${s})`;
}

/** cuadros quieta tras los que la cámara suelta su capa promovida (y el texto se vuelve a rasterizar nítido) */
const QUIETA = 6;

export function Camara({ region, children, className }: { region: (c: Cuadro) => Region; children: ReactNode; className?: string }) {
  const capa = useRef<HTMLDivElement>(null);
  const ultimo = useRef("");
  const quieta = useRef(0);
  useCuadro((c) => {
    const el = capa.current;
    if (!el) return;
    const tr = transformDe(region(c));
    if (tr !== ultimo.current) {
      ultimo.current = tr;
      el.style.transform = tr;
      // en movimiento, capa propia (barata: se mueve sin volver a pintar)
      if (quieta.current >= QUIETA) el.style.willChange = "transform";
      quieta.current = 0;
    } else if (quieta.current < QUIETA && ++quieta.current === QUIETA) {
      // quieta: sin la promoción, el navegador rasteriza el contenido a la escala final y el texto de
      // las páginas reales se lee nítido en las esperas (con will-change fijo se quedaba con el raster
      // del ×1 y al acercar se veía borroso)
      el.style.willChange = "auto";
    }
  });
  return (
    <div ref={capa} className={cn("absolute top-0 left-0 origin-top-left", className)} style={{ width: LIENZO.w, height: LIENZO.h, willChange: "transform" }}>
      {children}
    </div>
  );
}
