"use client";
/**
 * piloto-a · Conector, 90 días, 1 de 5 (datos). La recomendada.
 *
 * Tres pantallas que siguen la voz, una idea cada una:
 * 1. el conector ARCO baja y se asienta encima de la base que ya existe, con candado de solo lectura;
 * 2. «90 días» con las tres dependencias del piloto (Finanzas no aparece);
 * 3. cinco personas; se llenan desde abajo hasta el 21.3 % del total (la primera entera y un filo de la
 *    segunda), y debajo «más de 1 de cada 5», con su fuente.
 *
 * Honestidad: cinco figuras con una encendida dirían 20 % exacto; el filo de la segunda y el «más de»
 * dicen 21.3 %. No dice «Centro de Datos» ni «software libre» ni «cero nube».
 */
import { motion } from "motion/react";
import { Lock } from "lucide-react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Fuente } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_JOVENES, JOVENES, SEDES_PILOTO, Sede, SiluetaLlena } from "./comun";

const BEATS = [
  { dur: 1.4, hold: 1.5 }, // 0 · el conector se asienta sobre la base
  { dur: 1.2, hold: 1.5 }, // 1 · 90 días con tres dependencias
  { dur: 2.2 }, //            2 · cinco personas se llenan hasta el 21.3 % (encadena)
  { dur: 0.9, hold: 2.5 }, // 3 · más de 1 de cada 5
] as const;

/** sale una pantalla cuando entra la del beat `i` */
const sale = (c: Cuadro, i: number) => 1 - c.rampa(i, 0, 0.35, "lineal");

function Base() {
  // un cilindro de datos de tres discos (de abajo arriba, para que cada tapa quede encima): los sistemas
  // que el estado ya tiene
  return (
    <svg width="520" height="300" viewBox="0 0 520 300" aria-hidden="true" className="overflow-visible">
      {[2, 1, 0].map((k) => (
        <g key={k} transform={`translate(0 ${k * 80})`}>
          <path d="M20 50 V110 A240 46 0 0 0 500 110 V50" className="fill-muted stroke-muted-foreground/50" strokeWidth="4" />
          <ellipse cx="260" cy="50" rx="240" ry="46" className="fill-card stroke-muted-foreground/50" strokeWidth="4" />
        </g>
      ))}
    </svg>
  );
}

function Conector() {
  const o = useValor((c) => sale(c, 1));
  const baja = useValor((c) => mezcla(-160, 0, c.rampa(0, 0.1, 1.1, "out")));
  const arcoO = useValor((c) => c.rampa(0, 0.1, 0.6, "lineal"));
  const candado = useValor((c) => c.rampa(0, 0.9, 1.4));
  const candadoX = useValor((c) => mezcla(-20, 0, c.rampa(0, 0.9, 1.4)));
  return (
    <motion.div className="absolute inset-0" style={{ opacity: o }}>
      <div className="absolute flex flex-col items-center" style={{ left: ZONA.ancho / 2 - 260, top: 230, width: 520 }}>
        <motion.div
          className="grid h-[150px] w-[440px] place-items-center rounded-[28px] border-4 border-signal bg-card"
          style={{ y: baja, opacity: arcoO }}
        >
          <span className="text-[80px] leading-none font-semibold tracking-tight">ARCO</span>
        </motion.div>
        <div className="h-10 w-1 bg-signal/60" aria-hidden="true" />
        <Base />
        <p className="mt-10 text-[44px] leading-none text-muted-foreground">sistemas actuales</p>
      </div>
      <motion.div className="absolute flex items-center gap-5" style={{ left: ZONA.ancho / 2 + 280, top: 268, opacity: candado, x: candadoX }}>
        <Lock className="size-16 text-signal-ink" strokeWidth={2.2} aria-hidden="true" />
        <span className="text-[56px] leading-none font-medium">solo lectura</span>
      </motion.div>
    </motion.div>
  );
}

function NoventaDias() {
  const o = useValor((c) => c.rampa(1, 0.2, 0.8, "lineal") * sale(c, 2));
  const y = useValor((c) => mezcla(40, 0, c.rampa(1, 0.2, 0.9)));
  return (
    <motion.div className="absolute inset-x-0 top-[250px] flex flex-col items-center" style={{ opacity: o, y }}>
      <p className="text-[240px] leading-none font-semibold tracking-[-0.04em] tabular-nums">90 días</p>
      <div className="mt-20 flex gap-8">
        {SEDES_PILOTO.map((s, i) => (
          <SedeEntra key={s} nombre={s} i={i} />
        ))}
      </div>
    </motion.div>
  );
}

function SedeEntra({ nombre, i }: { nombre: string; i: number }) {
  const o = useValor((c) => c.rampa(1, 0.45 + i * 0.15, 0.95 + i * 0.15));
  const y = useValor((c) => mezcla(24, 0, c.rampa(1, 0.45 + i * 0.15, 1.05 + i * 0.15)));
  return (
    <motion.div style={{ opacity: o, y }}>
      <Sede nombre={nombre} />
    </motion.div>
  );
}

/** cuánto de las cinco figuras se llena (0..5) en este cuadro: hasta 5 × 21.3 % = 1.065 */
const llenado = (c: Cuadro) => c.rampa(2, 0.9, 2.2, "inOut") * (5 * JOVENES) / 100;

function Persona({ i }: { i: number }) {
  const o = useValor((c) => c.rampa(2, i * 0.1, 0.4 + i * 0.1, "lineal"));
  const y = useValor((c) => mezcla(40, 0, c.rampa(2, i * 0.1, 0.6 + i * 0.1)));
  const nivel = useValor((c) => Math.min(1, Math.max(0, llenado(c) - i)));
  return (
    <motion.div style={{ opacity: o, y }}>
      <SiluetaLlena alto={380} nivel={nivel} />
    </motion.div>
  );
}

function UnoDeCinco() {
  const frase = useValor((c) => c.rampa(3, 0, 0.8));
  const fraseY = useValor((c) => mezcla(24, 0, c.rampa(3, 0, 0.9)));
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-x-0 top-[150px] flex justify-center gap-16">
        {[0, 1, 2, 3, 4].map((i) => (
          <Persona key={i} i={i} />
        ))}
      </div>
      <motion.div className="absolute inset-x-0 top-[640px] text-center" style={{ opacity: frase, y: fraseY }}>
        <p className="text-[96px] leading-none font-semibold tracking-tight">
          Más de <span className="text-signal-ink">1 de cada 5</span> queretanos
        </p>
        <p className="mt-8 text-[52px] leading-none text-muted-foreground">tiene de 18 a 29 años</p>
      </motion.div>
      <motion.div style={{ opacity: frase }}>
        <Fuente>
          {FUENTE_JOVENES} · {JOVENES} %
        </Fuente>
      </motion.div>
    </div>
  );
}

function PilotoA() {
  return (
    <div className="absolute inset-0 bg-background">
      <Conector />
      <NoventaDias />
      <UnoDeCinco />
    </div>
  );
}

export const pilotoA: Escena = {
  id: "piloto-a",
  momento: "piloto",
  nombre: "Conector, 90 días, 1 de 5",
  tipo: "datos",
  beats: BEATS,
  Componente: PilotoA,
  notas: [
    "Corre en un conector ligero de solo lectura, encima de los sistemas que el estado ya tiene, sin reescribir nada.",
    "Proponemos un piloto de 90 días entre SEJUVE, Registro Civil y CEA, en un solo programa…",
    "…con alcance potencial a…",
    "…más de 1 de cada 5 queretanos.",
  ],
};
