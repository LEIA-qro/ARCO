"use client";
/**
 * piloto-c · Rejilla de luces (mundo).
 *
 * 1. El mapa compartido en la capital: las sedes del piloto y, a la izquierda, «Piloto · 90 días» con
 *    una barra que se llena de 0 a 90.
 * 2. La cámara se abre de la capital al estado completo.
 * 3. A un lado del estado, una rejilla de 1,000 puntos (40 × 25): se encienden 213 en filas, y «más de 1
 *    de cada 5» con su fuente.
 *
 * Versión honesta de la idea: la rejilla NO va dentro de la silueta del estado. Recortarla con el
 * contorno exigiría dibujar el estado fuera del módulo del mapa (lo prohíbe frontera.test.ts) y, aunque
 * fuera regular, se leería como geografía (dónde viven los jóvenes). Al lado, se lee como lo que es:
 * una proporción. Los 213 de cada 1,000 son el 21.3 % de la fuente.
 */
import { motion } from "motion/react";
import { useRef } from "react";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Fuente, MapaPitch } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { DE_CADA_MIL, FUENTE_JOVENES, JOVENES } from "./comun";

const BEATS = [
  { dur: 2.0, hold: 1.5 }, // 0 · la capital con las sedes; 90 días se llenan
  { dur: 2.2 }, //            1 · la cámara se abre al estado (encadena)
  { dur: 2.6, hold: 2.5 }, // 2 · se encienden 213 de 1,000
] as const;

// guion del mapa: en 4.6 s la cámara ya está en la zona de las sedes (zoom 1.4→3.8); en 1.0, el estado
const M = { zona: 4.6, estado: 1.0 } as const;
const instanteMapa = (c: Cuadro) => mezcla(M.zona, M.estado, c.rampa(1, 0, 2.2, "inOut"));

// rejilla: 40 columnas × 25 filas = 1,000 puntos
const COLS = 40;
const FILAS = 25;
const PASO = 19;
const R = 6;
const REJ = { x: ZONA.margen, y: 170, w: COLS * PASO, h: FILAS * PASO } as const;

function Puntos({ className }: { className: string }) {
  const cs = [];
  for (let f = 0; f < FILAS; f++) for (let k = 0; k < COLS; k++) cs.push(<circle key={f * COLS + k} cx={k * PASO + PASO / 2} cy={f * PASO + PASO / 2} r={R} />);
  return (
    <svg width={REJ.w} height={REJ.h} viewBox={`0 0 ${REJ.w} ${REJ.h}`} className={className} aria-hidden="true">
      {cs}
    </svg>
  );
}

/** cuántos puntos van encendidos en este cuadro */
const encendidos = (c: Cuadro) => Math.round(DE_CADA_MIL * c.rampa(2, 0.5, 2.2, "inOut"));

/** recorte de los encendidos: filas completas más el pedazo de la fila en curso */
function recorte(n: number): string {
  if (n <= 0) return "inset(0 100% 100% 0)";
  const filas = Math.floor(n / COLS);
  const resto = n % COLS;
  const W = REJ.w;
  const y1 = filas * PASO;
  const y2 = y1 + (resto ? PASO : 0);
  const x = resto * PASO;
  return `polygon(0 0, ${W}px 0, ${W}px ${y1}px, ${x}px ${y1}px, ${x}px ${y2}px, 0 ${y2}px)`;
}

function Rejilla() {
  const luz = useRef<HTMLDivElement>(null);
  const ultimo = useRef(-1);
  useCuadro((c) => {
    const n = encendidos(c);
    if (n === ultimo.current || !luz.current) return;
    ultimo.current = n;
    luz.current.style.clipPath = recorte(n);
  });
  const o = useValor((c) => c.rampa(2, 0, 0.5, "lineal"));
  const frase = useValor((c) => c.rampa(2, 1.6, 2.4));
  const fraseY = useValor((c) => mezcla(20, 0, c.rampa(2, 1.6, 2.5)));
  return (
    <>
      <motion.div className="absolute" style={{ left: REJ.x, top: REJ.y, width: REJ.w, height: REJ.h, opacity: o }}>
        <Puntos className="absolute inset-0 fill-muted-foreground/25" />
        <div ref={luz} className="absolute inset-0" style={{ clipPath: recorte(0) }}>
          <Puntos className="absolute inset-0 fill-signal" />
        </div>
      </motion.div>
      <motion.div className="absolute" style={{ left: REJ.x, top: REJ.y + REJ.h + 64, width: 900, opacity: frase, y: fraseY }}>
        <p className="text-[72px] leading-none font-semibold tracking-tight">
          Más de <span className="text-signal-ink">1 de cada 5</span> queretanos
        </p>
        <p className="mt-5 text-[40px] leading-none text-muted-foreground">tiene de 18 a 29 años</p>
      </motion.div>
      <motion.div style={{ opacity: frase }}>
        <Fuente>
          {FUENTE_JOVENES} · {JOVENES} %
        </Fuente>
      </motion.div>
    </>
  );
}

function Noventa() {
  const o = useValor((c) => c.rampa(0, 0.3, 1.0) * (1 - c.rampa(1, 0, 0.5, "lineal")));
  const barra = useValor((c) => c.rampa(0, 0.6, 2.0, "inOut"));
  return (
    <motion.div className="absolute" style={{ left: ZONA.margen, top: 380, width: 640, opacity: o }}>
      <p className="text-[48px] leading-none text-muted-foreground">Piloto</p>
      <p className="mt-5 text-[150px] leading-none font-semibold tracking-[-0.04em]">90 días</p>
      <div className="mt-12 h-4 w-full overflow-hidden rounded-full bg-muted">
        <motion.div className="h-full w-full origin-left rounded-full bg-signal" style={{ scaleX: barra }} />
      </div>
    </motion.div>
  );
}

function PilotoC() {
  return (
    <div className="absolute inset-0 bg-background">
      <MapaPitch
        instante={instanteMapa}
        zona={(w, h) => ({ x0: REJ.x + REJ.w + 120, x1: w - ZONA.margen, y0: ZONA.margen, y1: h - ZONA.margen - 40 })}
        fondo={<div className="pointer-events-none absolute inset-y-0 left-0 w-[50%] bg-gradient-to-r from-background via-background/90 to-transparent" />}
      />
      <Noventa />
      <Rejilla />
    </div>
  );
}

export const pilotoC: Escena = {
  id: "piloto-c",
  momento: "piloto",
  nombre: "Rejilla de luces",
  tipo: "mundo",
  beats: BEATS,
  Componente: PilotoC,
  notas: [
    "Proponemos un piloto de 90 días entre SEJUVE, Registro Civil y CEA, en un solo programa…",
    "…con alcance potencial a…",
    "…más de 1 de cada 5 queretanos.",
  ],
};
