"use client";
/**
 * El QR de la web en el sello del cierre, dibujado con el lenguaje del lockup: blanco sobre marino,
 * módulos («cubos») de esquinas apenas redondeadas y los ojos como el sello del logo (marco redondeado
 * y centro redondeado). La matriz viene precalculada (`qr-matriz.ts`, la genera `scripts/pitch-qr.mjs`):
 * aquí no se codifica nada y no hay red.
 *
 * Para que se lea desde lejos: 12 px de lienzo por módulo (348 px de lado), zona de silencio de 4
 * módulos DENTRO de la caja (nada del sello se le acerca más) y sin logo al centro, para no gastar la
 * corrección de errores en adorno. El redondeo es corto a propósito: el lector muestrea el centro de
 * cada módulo, y ese centro queda lleno.
 */
import { motion } from "motion/react";
import { useId, useRef } from "react";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro } from "../../tipos";
import { MATRIZ_QR, URL_QR } from "./qr-matriz";

const N = MATRIZ_QR.length;
/** zona de silencio, en módulos (la norma pide 4) */
const SILENCIO = 4;
/** px del lienzo por módulo */
export const MODULO_QR = 12;
/** lado de la caja (QR + zona de silencio) y del QR solo, en px del lienzo */
export const CAJA_QR = (N + 2 * SILENCIO) * MODULO_QR;
export const LADO_QR = N * MODULO_QR;

/** esquina de cada ojo de posición (7×7) y centro del patrón de alineación (5×5; versión 2 o mayor) */
const OJOS = [
  [0, 0],
  [N - 7, 0],
  [0, N - 7],
] as const;
const ALINEA = N > 21 ? N - 7 : null;

const enOjo = (x: number, y: number) => OJOS.some(([ox, oy]) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7);
const enAlinea = (x: number, y: number) => ALINEA !== null && Math.abs(x - ALINEA) <= 2 && Math.abs(y - ALINEA) <= 2;

/** un cubo: casi todo el módulo, con las esquinas redondeadas un poco */
const CUBO = 0.94;
const RADIO = 0.24;
function cubo(x: number, y: number): string {
  const o = (1 - CUBO) / 2;
  const l = CUBO - 2 * RADIO;
  const a = `a${RADIO} ${RADIO} 0 0 1`;
  return `M${x + o + RADIO} ${y + o}h${l}${a} ${RADIO} ${RADIO}v${l}${a} ${-RADIO} ${RADIO}h${-l}${a} ${-RADIO} ${-RADIO}v${-l}${a} ${RADIO} ${-RADIO}z`;
}

/** todos los módulos de datos en un solo trazo (los ojos y la alineación se dibujan aparte) */
const CUBOS = MATRIZ_QR.flatMap((fila, y) => [...fila].map((v, x) => (v === "1" && !enOjo(x, y) && !enAlinea(x, y) ? cubo(x, y) : ""))).join("");

/** hasta dónde llega la onda: desde el ojo de arriba a la izquierda hasta cubrir la esquina opuesta con el borde suave ya fuera */
const ORIGEN = 3.5;
/** fracción del radio que va llena; de ahí al borde se desvanece */
const LLENO = 0.55;
const RADIO_ONDA = (Math.hypot(N - ORIGEN, N - ORIGEN) + 1) / LLENO;

export function QrSitio({
  entrada,
  onda,
  className,
  estilo,
}: {
  /** 0..1: entrada del bloque (opacidad, y un asentarse corto) */
  entrada: (c: Cuadro) => number;
  /** 0..1: la onda que enciende los módulos desde el ojo de arriba a la izquierda */
  onda: (c: Cuadro) => number;
  className?: string;
  /** posición de la caja en el lienzo */
  estilo?: { left: number; top: number };
}) {
  const id = useId();
  const circulo = useRef<SVGCircleElement>(null);
  const modulos = useRef<SVGGElement>(null);
  const opacidad = useValor(entrada);
  const x = useValor((c) => mezcla(36, 0, entrada(c)));
  const escala = useValor((c) => mezcla(0.97, 1, entrada(c)));
  const texto = useValor((c) => onda(c) ** 2);

  useCuadro((c) => {
    const p = onda(c);
    // quieto ya no hay máscara: los módulos se pintan tal cual, sin pasar por ella
    const mascara = p < 1 ? `url(#${id})` : null;
    const g = modulos.current;
    if (g && g.getAttribute("mask") !== mascara) {
      if (mascara) g.setAttribute("mask", mascara);
      else g.removeAttribute("mask");
    }
    circulo.current?.setAttribute("r", (p * RADIO_ONDA).toFixed(2));
  });

  return (
    <motion.div className={className} style={{ ...estilo, opacity: opacidad, x, scale: escala, width: CAJA_QR }}>
      <svg
        viewBox={`${-SILENCIO} ${-SILENCIO} ${N + 2 * SILENCIO} ${N + 2 * SILENCIO}`}
        width={CAJA_QR}
        height={CAJA_QR}
        role="img"
        aria-label={`Código QR de ${URL_QR}`}
        className="block text-white"
        shapeRendering="geometricPrecision"
      >
        <defs>
          <radialGradient id={`${id}g`}>
            <stop offset={LLENO} stopColor="#fff" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={id} maskUnits="userSpaceOnUse" x={-SILENCIO} y={-SILENCIO} width={N + 2 * SILENCIO} height={N + 2 * SILENCIO}>
            <circle ref={circulo} cx={ORIGEN} cy={ORIGEN} r={0} fill={`url(#${id}g)`} />
          </mask>
        </defs>
        <g ref={modulos} fill="currentColor">
          <path d={CUBOS} />
          {OJOS.map(([ox, oy]) => (
            <g key={`${ox}-${oy}`}>
              <rect x={ox + 0.5} y={oy + 0.5} width={6} height={6} rx={1.3} fill="none" stroke="currentColor" strokeWidth={1} />
              <rect x={ox + 2} y={oy + 2} width={3} height={3} rx={0.7} />
            </g>
          ))}
          {ALINEA !== null && (
            <>
              <rect x={ALINEA - 1.5} y={ALINEA - 1.5} width={4} height={4} rx={0.8} fill="none" stroke="currentColor" strokeWidth={1} />
              <path d={cubo(ALINEA, ALINEA)} />
            </>
          )}
        </g>
      </svg>
      <motion.p className="text-center text-[40px] leading-none font-medium tracking-[-0.01em] text-white" style={{ opacity: texto }}>
        {URL_QR.replace(/^https:\/\//, "")}
      </motion.p>
    </motion.div>
  );
}
