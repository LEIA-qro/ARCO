"use client";
/**
 * Pieza local del momento «bloqueo»: el `MapaPitch` compartido dentro de una caja con marco redondeado,
 * con sus pines y rótulos agrandados (`escala`, ver `piezas/mapa-pitch.tsx`). El crédito del mapa va
 * en la esquina del lienzo como todas las referencias (el rótulo va a la izquierda).
 */
import type { ReactNode } from "react";
import type { Caja2 } from "@/components/mapa";
import { MapaPitch } from "../../piezas";
import type { Cuadro } from "../../tipos";

export function MapaGrande({
  instante,
  x,
  y,
  ancho,
  alto,
  escala,
  zona,
  fondo,
  marco = true,
}: {
  instante: (c: Cuadro) => number;
  x: number;
  y: number;
  ancho: number;
  alto: number;
  escala?: number;
  /** zona segura en px de la caja (la del lienzo) */
  zona?: (w: number, h: number) => Caja2;
  fondo?: ReactNode;
  marco?: boolean;
}) {
  const z = zona ?? ((W: number, H: number) => ({ x0: 40, x1: W - 40, y0: 60, y1: H - 90 }));
  return (
    <MapaPitch instante={instante} x={x} y={y} ancho={ancho} alto={alto} escala={escala} atribucion="abajo-derecha" fondo={fondo} zona={z} className="rounded-[28px]">
      {marco && <div className="pointer-events-none absolute inset-0 rounded-[28px] border-2 border-border" aria-hidden="true" />}
    </MapaPitch>
  );
}
