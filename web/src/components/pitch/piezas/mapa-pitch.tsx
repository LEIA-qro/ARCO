"use client";
/**
 * MapaPitch: el `Diorama` compartido (`@/components/mapa`, el único dibujante de Querétaro) dentro del
 * lienzo y gobernado por el reloj del pitch. No copia nada del mapa.
 *
 * - `instante(cuadro)` dice qué segundo del guion del mapa se ve (cámara, consultas, sedes). Se arma con
 *   `MOMENTOS` y los tiempos de `@/components/mapa` (p. ej. `mezcla(14.8, 17.9, c.rampa(1, 0, 1.4))`).
 *   En vivo lo lee el conductor del mapa en cada cuadro (fuera de React); con la escena congelada o con
 *   movimiento reducido, el mapa se pinta una vez en ese instante (determinista).
 * - `zona(w, h)`: la zona segura en px de la caja del mapa: lo que no tapa el texto de la escena. La
 *   cámara encuadra dentro de ella; el plano sigue a sangre por fuera.
 * - La caja ocupa el lienzo completo por omisión (`x`, `y`, `ancho`, `alto` para otra).
 * - La fuente del mapa (INEGI) queda visible abajo a la derecha (`atribucion={false}` si la escena la
 *   pone en otro lado).
 */
import { useMemo, useRef, type ReactNode } from "react";
import { ATRIBUCION, Diorama, type Caja2, type ConductorScroll } from "@/components/mapa";
import { useDiscreto, useEscena } from "../motor/contexto";
import { ZONA } from "../lienzo";
import type { Cuadro } from "../tipos";

export interface PropsMapaPitch {
  instante: (c: Cuadro) => number;
  zona: (w: number, h: number) => Caja2;
  x?: number;
  y?: number;
  ancho?: number;
  alto?: number;
  /** capa entre la placa y las marcas (bruma, degradados de contraste) */
  fondo?: ReactNode;
  atribucion?: boolean;
  nombres?: boolean;
  className?: string;
  children?: ReactNode;
}

export function MapaPitch({ instante, zona, x = 0, y = 0, ancho = ZONA.ancho, alto = ZONA.alto, fondo, atribucion = true, nombres = false, className, children }: PropsMapaPitch) {
  const { reloj, congelado, reducido } = useEscena();
  const fn = useRef(instante);
  fn.current = instante;
  const zonaRef = useRef(zona);
  zonaRef.current = zona;
  const zonaSegura = useMemo(() => (_: HTMLElement, w: number, h: number) => zonaRef.current(w, h), []);

  // el conductor del mapa lee el instante del reloj del pitch en cada cuadro del mapa
  const conductor = useMemo<ConductorScroll>(
    () => ({
      anclas: [0],
      seccion: 0,
      progreso: () => {},
      alCambiarSeccion: () => () => {},
      inicio: () => fn.current(reloj.cuadro),
      paso: () => fn.current(reloj.cuadro),
    }),
    [reloj],
  );

  const fijar = congelado || reducido;
  // redondeo a 10 ms: con movimiento reducido el instante solo cambia al saltar de beat
  const fijo = useDiscreto((c) => (fijar ? Math.round(fn.current(c) * 100) / 100 : null));

  return (
    <div className={className} style={{ position: "absolute", left: x, top: y, width: ancho, height: alto }}>
      <Diorama zonaSegura={zonaSegura} conductor={conductor} instante={fijo} nombres={nombres} fondo={fondo}>
        {children}
        {atribucion && (
          <p className="pointer-events-none absolute max-w-[900px] text-right text-[20px] leading-snug text-muted-foreground/70" style={{ right: Math.min(ZONA.margen, ancho * 0.05), bottom: Math.min(ZONA.margen - 48, alto * 0.04) }}>
            {ATRIBUCION}
          </p>
        )}
      </Diorama>
    </div>
  );
}
