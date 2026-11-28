"use client";
/**
 * gancho-e · Contador como renglón de bitácora (datos).
 *
 * El número en mono, como un renglón del producto: «INTENTOS  51,370». Debajo, la bitácora escribe un
 * renglón por cada segundo real desde el clic (1 s · 10,274; 2 s · 20,548…). El quinto renglón queda
 * marcado: es el que sostiene «en los cinco segundos… más de 50 mil». El renglón de arriba sigue vivo.
 *
 * Mono grande (renglón vivo a 120 px, bitácora a 52 px) para que se lea desde el fondo.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Contador, Fuente, formatoCifra } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_CORTA, MARCA_S, TASA, desdeClic } from "./comun";

const BEATS = [
  { dur: 0.8, hold: 0.6 }, // 0 · el renglón en 0
  { dur: MARCA_S }, //        1 · corre; un renglón por segundo (encadena a los 5 s)
  { dur: 0.7, hold: 14 }, //  2 · se marca el renglón de los 5 s
] as const;

const X = ZONA.margen + 64;
const ANCHO = ZONA.ancho - 2 * X;
const RENGLON = { y: 430, paso: 84 };

const segundos = (c: Cuadro) => desdeClic(c) ?? 0;

/** el renglón del segundo k (1..5): entra cuando se cumple ese segundo */
function Renglon({ k }: { k: number }) {
  const entra = (c: Cuadro) => Math.min(1, Math.max(0, (segundos(c) - k) / 0.25));
  const o = useValor((c) => entra(c) * (k === MARCA_S ? 1 : mezcla(1, 0.55, c.rampa(2, 0, 0.5))));
  const y = useValor((c) => mezcla(-18, 0, entra(c)));
  const marca = useValor((c) => (k === MARCA_S ? c.rampa(2, 0, 0.5) : 0));
  return (
    <motion.div className="absolute flex items-center font-mono text-[52px] leading-none tabular-nums" style={{ left: X, width: ANCHO, top: RENGLON.y + (k - 1) * RENGLON.paso, opacity: o, y }}>
      {/* el renglón de los 5 s se marca con una franja, no con una raya de color */}
      <motion.span className="absolute -inset-x-8 -inset-y-4 rounded-xl bg-signal/15" style={{ opacity: marca }} aria-hidden="true" />
      <span className="relative flex-1 text-muted-foreground">{k} s</span>
      <span className="relative text-foreground">{formatoCifra(TASA * k)}</span>
    </motion.div>
  );
}

function GanchoE() {
  const o = useValor((c) => c.rampa(0, 0, 0.8));
  const y = useValor((c) => mezcla(20, 0, c.rampa(0, 0, 0.8)));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute flex items-baseline justify-between border-b-2 border-border pb-8 font-mono" style={{ left: X, width: ANCHO, top: 170, opacity: o, y }}>
        <span className="text-[52px] tracking-[0.06em] text-muted-foreground">INTENTOS · MÉXICO</span>
        <Contador tasa={TASA} desde={desdeClic} className="text-[140px] leading-none font-medium tracking-tight" />
      </motion.div>
      {Array.from({ length: MARCA_S }, (_, i) => (
        <Renglon key={i} k={i + 1} />
      ))}
      <motion.div style={{ opacity: o }}>
        <Fuente>{FUENTE_CORTA}</Fuente>
      </motion.div>
    </div>
  );
}

export const ganchoE: Escena = {
  id: "gancho-e",
  momento: "gancho",
  nombre: "Contador como renglón de bitácora",
  tipo: "datos",
  beats: BEATS,
  Componente: GanchoE,
  notas: [
    "(en silencio; clic para arrancar el contador)",
    "(2 s de silencio; la bitácora escribe un renglón por segundo)",
    "En los cinco segundos que llevo aquí parado, en México ocurrieron más de 50 mil intentos de ciberataque. Y aun así… ¿cuántas copias de sus documentos tiene hoy el gobierno del estado? Nadie lo sabe.",
  ],
};
