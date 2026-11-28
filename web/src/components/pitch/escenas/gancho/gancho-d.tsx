"use client";
/**
 * gancho-d · Tasa por segundo (datos).
 *
 * La tasa fija, «10,274 por segundo», y debajo cinco casillas: una por segundo real desde el clic.
 * Cada casilla se llena en su segundo; a los 5 s las cinco están llenas y aparece el total, 51,370,
 * que es lo que la voz dice («más de 50 mil»).
 *
 * Versión honesta de la idea: el bucle «se llena y se vacía cada segundo» no deja un total y no
 * aguanta el silencio; cinco casillas que se acumulan sí dejan el número de la frase en pantalla.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Fuente, formatoCifra } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { A_LOS_5, FUENTE_CORTA, MARCA_S, TASA, desdeClic } from "./comun";

const BEATS = [
  { dur: 0.8, hold: 0.6 }, // 0 · la tasa y las cinco casillas vacías
  { dur: MARCA_S }, //        1 · una casilla por segundo (encadena a los 5 s)
  { dur: 0.8, hold: 14 }, //  2 · el total de los 5 s
] as const;

const CASILLA = { w: 300, h: 88, hueco: 32 };
const FILA_W = MARCA_S * CASILLA.w + (MARCA_S - 1) * CASILLA.hueco;
const FILA_X = (ZONA.ancho - FILA_W) / 2;
const FILA_Y = 560;

const segundos = (c: Cuadro) => desdeClic(c) ?? 0;

function Casilla({ i }: { i: number }) {
  const lleno = useValor((c) => Math.min(1, Math.max(0, segundos(c) - i)));
  // el rótulo del segundo se enciende cuando su segundo se completa
  const listo = useValor((c) => (segundos(c) >= i + 1 ? 1 : 0.45));
  return (
    <div className="absolute" style={{ left: FILA_X + i * (CASILLA.w + CASILLA.hueco), top: FILA_Y, width: CASILLA.w }}>
      <div className="relative overflow-hidden rounded-xl border-2 border-border bg-muted/40" style={{ height: CASILLA.h }}>
        <motion.div className="absolute inset-0 origin-left bg-signal" style={{ scaleX: lleno }} />
      </div>
      <motion.p className="mt-4 text-center text-[32px] leading-none text-muted-foreground tabular-nums" style={{ opacity: listo }}>
        {i + 1} s
      </motion.p>
    </div>
  );
}

function GanchoD() {
  const tasa = useValor((c) => c.rampa(0, 0, 0.8));
  const tasaY = useValor((c) => mezcla(24, 0, c.rampa(0, 0, 0.8)));
  const fila = useValor((c) => c.rampa(0, 0.2, 0.8));
  const total = useValor((c) => c.rampa(2, 0, 0.6));
  const totalY = useValor((c) => mezcla(20, 0, c.rampa(2, 0, 0.6)));

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[150px] flex items-baseline justify-center gap-8" style={{ opacity: tasa, y: tasaY }}>
        <span className="text-[220px] leading-none font-semibold tracking-[-0.04em] tabular-nums">{formatoCifra(TASA)}</span>
        <span className="text-[56px] text-muted-foreground">por segundo</span>
      </motion.div>
      <motion.p className="absolute inset-x-0 top-[410px] text-center text-[44px] text-muted-foreground" style={{ opacity: tasa }}>
        intentos de ciberataque en México
      </motion.p>

      <motion.div className="absolute inset-0" style={{ opacity: fila }}>
        {Array.from({ length: MARCA_S }, (_, i) => (
          <Casilla key={i} i={i} />
        ))}
      </motion.div>

      <motion.p className="absolute inset-x-0 top-[760px] flex items-baseline justify-center gap-6" style={{ opacity: total, y: totalY }}>
        <span className="text-[44px] text-muted-foreground">en {MARCA_S} s</span>
        <span className="text-[120px] leading-none font-semibold tracking-[-0.03em] tabular-nums">{A_LOS_5}</span>
      </motion.p>

      <motion.div style={{ opacity: tasa }}>
        <Fuente>{FUENTE_CORTA}</Fuente>
      </motion.div>
    </div>
  );
}

export const ganchoD: Escena = {
  id: "gancho-d",
  momento: "gancho",
  nombre: "Tasa por segundo",
  tipo: "datos",
  beats: BEATS,
  Componente: GanchoD,
  notas: [
    "(en silencio; clic para que empiecen a llenarse los segundos)",
    "(2 s de silencio mirando las casillas)",
    "En los cinco segundos que llevo aquí parado, en México ocurrieron más de 50 mil intentos de ciberataque. Y aun así… ¿cuántas copias de sus documentos tiene hoy el gobierno del estado? Nadie lo sabe.",
  ],
};
