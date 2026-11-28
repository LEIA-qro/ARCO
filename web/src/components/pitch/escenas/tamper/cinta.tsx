"use client";
/**
 * Cinta de eslabones del momento «tamper»: el mismo dibujo que `ChainRibbon`
 * (panel/integridad/integrity.tsx: carril, eslabón con ojo, hueco punteado de la borrada, eslabón que se
 * parte en dos mitades a ±8°, los posteriores apagados al 35 %), a tamaño de lienzo y gobernada por el
 * reloj del pitch.
 *
 * Por qué es una copia local y no el componente: `ChainRibbon` lee `ledgerEntries()` del almacén global
 * del panel (tráfico de fondo aleatorio en mock), no acepta entradas por props y sus animaciones (spring,
 * barrido de 1.5 s) corren con el tiempo real. Propuesta para el dueño: una prop `entries` en ChainRibbon.
 *
 * Diferencias a propósito (reglas del pitch): la ruptura NO va en rojo (el rojo es solo bloqueo): se
 * parte en blanco; el eslabón del rechazo sí va en rojo porque ES el registro del bloqueo.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro } from "../../tipos";

type Fn = (c: Cuadro) => number;

export interface PropsCinta {
  /** seq visibles, en orden */
  seqs: readonly number[];
  x: number;
  y: number;
  /** ancho de cada eslabón con su separación (px del lienzo) */
  paso: number;
  /** columna de cada seq (por omisión, su índice) y cuántas columnas mide el carril */
  columnas?: readonly number[];
  totalColumnas?: number;
  /** seq que se pintan como bloqueo */
  bloqueo?: readonly number[];
  /** seq con número debajo */
  etiquetas?: readonly number[];
  /** 0..1 de aparición por seq (consultas que llegan durante la escena) */
  aparece?: (seq: number, c: Cuadro) => number;
  /** la entrada que se borra y su progreso 0..1 */
  borrada?: number;
  borra?: Fn;
  /** la que se parte y su progreso 0..1 */
  rota?: number;
  rompe?: Fn;
  /** posición 0..1 del barrido del verificador (fuera de 0..1 no se ve) */
  barrido?: Fn;
  /** tamaño del número debajo del eslabón (px del sistema de coordenadas de la cinta) */
  letra?: number;
  /** texto bajo la borrada, además del número */
  textoBorrada?: string;
  /** nombre para `data-cinta` (anclas del cursor: `[data-cinta="sejuve"] [data-eslabon="22"]`) */
  nombre?: string;
  className?: string;
}

/** centro x (px del lienzo) del eslabón en la columna `col` de una cinta en `x` con `paso` */
export const centroX = (x: number, paso: number, col: number) => x + col * paso + paso / 2;
/** y (px del lienzo) del eje del carril de una cinta en `y` con `paso`, y medio alto del eslabón */
export const ejeY = (y: number, paso: number) => y + (30 * paso) / 56;
export const medioAlto = (paso: number) => (14 * paso) / 56;

const cero: Fn = () => 0;
const uno = () => 1;

export function Cinta({ seqs, x, y, paso, columnas, totalColumnas, bloqueo = [], etiquetas = [], aparece, borrada, borra = cero, rota, rompe = cero, barrido, letra = 28, textoBorrada = "borrada", nombre, className }: PropsCinta) {
  const k = paso / 56;
  const W = paso * (totalColumnas ?? seqs.length);
  const H = 44 * k + letra * 1.6;
  const cy = 30 * k;
  const iRota = rota === undefined ? -1 : seqs.indexOf(rota);
  const bx = useValor((c) => {
    const b = barrido?.(c) ?? -1;
    return mezcla(-paso * 2, W, b);
  });
  const bo = useValor((c) => {
    const b = barrido?.(c) ?? -1;
    return b <= 0 || b >= 1 ? 0 : 1;
  });
  return (
    <svg className={className} width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: x, top: y, overflow: "visible" }} aria-hidden="true" data-cinta={nombre}>
      <line x1={0} x2={W} y1={cy} y2={cy} stroke="var(--border)" strokeWidth={2 * k} />
      {seqs.map((seq, i) => (
        <Eslabon
          key={seq}
          seq={seq}
          lx={(columnas?.[i] ?? i) * paso + 4 * k}
          w={paso - 8 * k}
          cy={cy}
          k={k}
          bloqueo={bloqueo.includes(seq)}
          etiqueta={etiquetas.includes(seq)}
          aparece={aparece ? (c) => aparece(seq, c) : uno}
          borra={seq === borrada ? borra : null}
          rompe={seq === rota ? rompe : null}
          apaga={iRota >= 0 && i > iRota ? rompe : null}
          letra={letra}
          textoBorrada={textoBorrada}
        />
      ))}
      {barrido && <motion.rect y={cy - 26 * k} width={paso * 2} height={52 * k} rx={8 * k} fill="var(--signal)" style={{ x: bx, opacity: bo }} fillOpacity={0.28} />}
    </svg>
  );
}

function Eslabon({ seq, lx, w, cy, k, bloqueo, etiqueta, aparece, borra, rompe, apaga, letra, textoBorrada }: { seq: number; lx: number; w: number; cy: number; k: number; bloqueo: boolean; etiqueta: boolean; aparece: Fn; borra: Fn | null; rompe: Fn | null; apaga: Fn | null; letra: number; textoBorrada: string }) {
  const h = 28 * k;
  // los eslabones después de la ruptura se apagan al 35 %, como en ChainRibbon
  const ap = useValor((c) => aparece(c) * (apaga ? 1 - 0.65 * apaga(c) : 1));
  const apY = useValor((c) => mezcla(-18 * k, 0, aparece(c)));
  const lleno = useValor((c) => (borra ? 1 - borra(c) : 1));
  const llenoS = useValor((c) => (borra ? mezcla(1, 0.6, borra(c)) : 1));
  const hueco = useValor((c) => (borra ? borra(c) : 0));
  const r = (c: Cuadro) => (rompe ? rompe(c) : 0);
  const izX = useValor((c) => -5 * k * r(c));
  const deX = useValor((c) => 5 * k * r(c));
  const izR = useValor((c) => -8 * r(c));
  const deR = useValor((c) => 8 * r(c));
  const entero = useValor((c) => (r(c) > 0 ? 0 : 1));
  const partes = useValor((c) => (r(c) > 0 ? 1 : 0));
  const color = bloqueo ? "var(--blocked)" : "var(--foreground)";
  const media = w / 2 - 3 * k;
  return (
    <motion.g style={{ opacity: ap, y: apY }} data-seq={seq}>
      {/* el eslabón entero */}
      <motion.g style={{ opacity: lleno, scale: llenoS, transformBox: "fill-box", originX: 0.5, originY: 0.5 }}>
        <motion.g style={{ opacity: entero }} data-eslabon={seq}>
          <rect x={lx} y={cy - h / 2} width={w} height={h} rx={6 * k} fill={color} />
          <rect x={lx + w * 0.3} y={cy - 4 * k} width={w * 0.4} height={8 * k} rx={4 * k} fill="var(--background)" />
        </motion.g>
      </motion.g>
      {/* hueco de la borrada */}
      {borra && <motion.rect x={lx} y={cy - h / 2} width={w} height={h} rx={6 * k} fill="none" stroke="var(--muted-foreground)" strokeWidth={2.5 * k} strokeDasharray={`${5 * k} ${5 * k}`} style={{ opacity: hueco }} />}
      {/* las dos mitades de la rota */}
      {rompe && (
        <motion.g style={{ opacity: partes }}>
          <motion.rect x={lx} y={cy - h / 2} width={media} height={h} rx={6 * k} fill={color} style={{ x: izX, rotate: izR, transformBox: "fill-box", originX: 0.5, originY: 0.5 }} />
          <motion.rect x={lx + w / 2 + 3 * k} y={cy - h / 2} width={media} height={h} rx={6 * k} fill={color} style={{ x: deX, rotate: deR, transformBox: "fill-box", originX: 0.5, originY: 0.5 }} />
        </motion.g>
      )}
      {etiqueta && (
        <text x={lx + w / 2} y={cy + h / 2 + letra * 1.25} fontSize={letra} textAnchor="middle" fill={bloqueo ? "var(--blocked)" : "var(--muted-foreground)"} className="font-mono tabular-nums" fontWeight={bloqueo || rompe ? 600 : 400}>
          {seq}
          {borra && <motion.tspan style={{ opacity: hueco }}> {textoBorrada}</motion.tspan>}
        </text>
      )}
    </motion.g>
  );
}
