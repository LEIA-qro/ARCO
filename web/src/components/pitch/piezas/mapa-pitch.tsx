"use client";
/**
 * MapaPitch: el `Diorama` compartido (`@/components/mapa`, el único dibujante de Querétaro: la maqueta
 * neon de Acceso gobernada por el guion de consultas) dentro del lienzo y gobernado por el reloj del
 * pitch. No copia nada del mapa.
 *
 * - `instante(cuadro)` dice qué segundo del guion del mapa se ve (cámara, consultas, sedes). Se arma con
 *   `MOMENTOS` y los tiempos de `@/components/mapa` (p. ej. `mezcla(14.8, 17.9, c.rampa(1, 0, 1.4))`).
 *   En vivo lo lee el conductor del mapa en cada cuadro (fuera de React); con la escena congelada o con
 *   movimiento reducido, el mapa se pinta una vez en ese instante (determinista).
 * - `zona(w, h)`: la zona segura en px del lienzo dentro de la caja del mapa: lo que no tapa el texto de
 *   la escena. La cámara encuadra dentro de ella; la maqueta sigue a sangre por fuera.
 * - La caja ocupa el lienzo completo por omisión (`x`, `y`, `ancho`, `alto` para otra).
 * - `escala` (por omisión `ESCALA_MAPA`): los pines y rótulos de la maqueta miden 12–20 px fijos, pensados
 *   para una pantalla, no para el fondo de una sala. El mapa se pinta en una caja `escala` veces más chica
 *   y se agranda con un `transform`: el encuadre (en px del lienzo) queda igual y pines, rótulos y arcos
 *   crecen `escala` veces. El lienzo pinta menos píxeles (más barato) a cambio de un poco de suavidad.
 * - `fondo` va dentro del mapa (entre la maqueta y los pines): se agranda con él, así que use medidas en %.
 *   `children` van encima, en px del lienzo, sin agrandar.
 * - La fuente del mapa (INEGI) es una referencia más (`Fuente`, mismo tamaño y tono que las de las
 *   cifras), en una esquina de abajo del LIENZO, no de la caja: `atribucion="abajo-izquierda"` o
 *   `"abajo-derecha"` (por omisión), `false` si la escena la pone ella misma con `<Fuente>`. Solo cambia
 *   el pitch: el crédito del mapa en `/` y `/acceso/` lo pinta su propia página.
 */
import { useMemo, useRef, type ReactNode } from "react";
import { ATRIBUCION, Diorama, type Caja2, type ConductorScroll } from "@/components/mapa";
import { useDiscreto, useEscena } from "../motor/contexto";
import { ZONA } from "../lienzo";
import { Fuente, type Esquina } from "./fuente";
import type { Cuadro } from "../tipos";

/** el crédito del mapa sin su «Fuente:» (la pieza `Fuente` ya lo pone) */
export const CREDITO_MAPA = ATRIBUCION.replace(/^Fuente:\s*/, "");

/** cuánto se agranda el mapa por omisión: rótulos de la maqueta de ~12 px a ~19 px del lienzo */
export const ESCALA_MAPA = 1.6;

export interface PropsMapaPitch {
  instante: (c: Cuadro) => number;
  zona: (w: number, h: number) => Caja2;
  x?: number;
  y?: number;
  ancho?: number;
  alto?: number;
  /** cuánto se agrandan pines, rótulos y arcos (1 = tamaño de pantalla; ver arriba) */
  escala?: number;
  /** capa entre la maqueta y los pines (bruma, degradados de contraste); medidas en % */
  fondo?: ReactNode;
  /** esquina del crédito del mapa en el lienzo; `false` = lo pone la escena */
  atribucion?: Esquina | false;
  nombres?: boolean;
  className?: string;
  children?: ReactNode;
}

export function MapaPitch({ instante, zona, x = 0, y = 0, ancho = ZONA.ancho, alto = ZONA.alto, escala = ESCALA_MAPA, fondo, atribucion = "abajo-derecha", nombres = false, className, children }: PropsMapaPitch) {
  const { reloj, congelado, reducido, pausada } = useEscena();
  const fn = useRef(instante);
  fn.current = instante;
  const zonaRef = useRef(zona);
  zonaRef.current = zona;
  const escalaRef = useRef(escala);
  escalaRef.current = escala;
  // la escena da la zona en px del lienzo; el mapa la recibe en px de su caja chica
  const zonaSegura = useMemo(
    () => (_: HTMLElement, w: number, h: number) => {
      const s = escalaRef.current;
      const r = zonaRef.current(w * s, h * s);
      return { x0: r.x0 / s, x1: r.x1 / s, y0: r.y0 / s, y1: r.y1 / s };
    },
    [],
  );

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

  // pre-cargada (invisible, reloj en pausa): un solo cuadro fijo, sin el bucle propio del mapa
  const fijar = congelado || reducido || pausada;
  // redondeo a 10 ms: con movimiento reducido el instante solo cambia al saltar de beat
  const fijo = useDiscreto((c) => (fijar ? Math.round(fn.current(c) * 100) / 100 : null));

  return (
    <>
      <div className={className} style={{ position: "absolute", left: x, top: y, width: ancho, height: alto, overflow: "hidden" }}>
        <div className="absolute top-0 left-0 origin-top-left" style={{ width: ancho / escala, height: alto / escala, transform: escala === 1 ? undefined : `scale(${escala})` }}>
          <Diorama zonaSegura={zonaSegura} conductor={conductor} instante={fijo} nombres={nombres} fondo={fondo} />
        </div>
        {children}
      </div>
      {atribucion && <Fuente esquina={atribucion}>{CREDITO_MAPA}</Fuente>}
    </>
  );
}
