"use client";
/**
 * Pieza local del momento «bloqueo»: el `MapaPitch` compartido dentro de una caja, con sus marcas y
 * rótulos más grandes.
 *
 * Por qué: dentro de una caja de ~880 px, la cámara del mapa no acerca más que la zona ×2.4
 * (`mapa/camara.ts`), así que SEJUVE y Finanzas quedan chicos y sus nombres en ~20 px, ilegibles desde
 * el fondo de la sala. Aquí el mapa se dibuja en una caja `escala` veces más chica y se agranda con un
 * solo `transform`: la geometría del encuadre queda igual y las marcas y nombres (de tamaño fijo en
 * px) crecen `escala` veces. La placa raster se ablanda un poco; las marcas son SVG y quedan nítidas.
 *
 * Propuesta para `piezas/mapa-pitch.tsx`: una prop `escala` que haga esto mismo.
 */
import type { ReactNode } from "react";
import type { Caja2 } from "@/components/mapa";
import { CREDITO_MAPA, Fuente, MapaPitch } from "../../piezas";
import type { Cuadro } from "../../tipos";

export function MapaGrande({
  instante,
  x,
  y,
  ancho,
  alto,
  escala = 1.4,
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
  /** zona segura en px de la caja YA agrandada (la del lienzo) */
  zona?: (w: number, h: number) => Caja2;
  fondo?: ReactNode;
  marco?: boolean;
}) {
  const w = ancho / escala;
  const h = alto / escala;
  const z = zona ?? ((W: number, H: number) => ({ x0: 40, x1: W - 40, y0: 60, y1: H - 90 }));
  return (
    <>
      <div className="absolute overflow-hidden rounded-[28px]" style={{ left: x, top: y, width: ancho, height: alto }}>
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: w, height: h, transform: `scale(${escala})` }}>
          <MapaPitch
            instante={instante}
            ancho={w}
            alto={h}
            atribucion={false}
            fondo={fondo}
            zona={(cw, ch) => {
              const r = z(cw * escala, ch * escala);
              return { x0: r.x0 / escala, x1: r.x1 / escala, y0: r.y0 / escala, y1: r.y1 / escala };
            }}
          />
        </div>
        {marco && <div className="pointer-events-none absolute inset-0 rounded-[28px] border-2 border-border" aria-hidden="true" />}
      </div>
      {/* el crédito del mapa, en la esquina del lienzo como todas las referencias (el rótulo va a la izquierda) */}
      <Fuente esquina="abajo-derecha">{CREDITO_MAPA}</Fuente>
    </>
  );
}
