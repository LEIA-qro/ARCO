"use client";
/**
 * valor-b · Tres tarjetas del guion (datos), en su versión honesta.
 *
 * El guion pedía tres tarjetas: USD 2.76 M, 258 días y 60 % factor humano. Las dos últimas no se dicen
 * en voz y son globales (junto a una cifra de Latinoamérica confunden), así que no salen. Quedan las
 * tarjetas de lo que la voz sí dice: «0 licencias» y «0 nube» (hechos del producto), que se van antes de
 * que entre la cifra, para que nadie lea «ahorramos 2.76 M». Luego el conteo a USD 2.76 M, sola.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Cifra, Fuente } from "../../piezas";
import type { Escena } from "../../tipos";
import { FUENTE_IBM } from "./paquete";

const BEATS = [
  { dur: 1.2, hold: 1 }, // 0 · 0 licencias · 0 nube
  { dur: 2.0, hold: 2 }, // 1 · se van; conteo a USD 2.76 M
] as const;

function Tarjeta({ cifra, texto, i }: { cifra: string; texto: string; i: number }) {
  const t0 = 0.1 + i * 0.25;
  const o = useValor((c) => c.rampa(0, t0, t0 + 0.7) * (1 - c.rampa(1, 0, 0.45, "lineal")));
  const y = useValor((c) => mezcla(40, 0, c.rampa(0, t0, t0 + 0.8)) - 60 * c.rampa(1, 0, 0.5, "in"));
  return (
    <motion.div className="flex w-[560px] flex-col items-center rounded-[36px] border-2 border-border bg-card py-16" style={{ opacity: o, y }}>
      <span className="text-[200px] leading-none font-semibold tracking-[-0.04em] tabular-nums">{cifra}</span>
      <span className="mt-8 text-[56px] leading-none text-muted-foreground">{texto}</span>
    </motion.div>
  );
}

function ValorB() {
  const cifra = useValor((c) => c.rampa(1, 0.45, 1.0));
  const cifraY = useValor((c) => mezcla(36, 0, c.rampa(1, 0.45, 1.2)));
  const sub = useValor((c) => c.rampa(1, 1.2, 1.8));
  return (
    <div className="absolute inset-0 bg-background">
      <div className="absolute inset-x-0 top-[300px] flex justify-center gap-16">
        <Tarjeta i={0} cifra="0" texto="licencias" />
        <Tarjeta i={1} cifra="0" texto="nube" />
      </div>

      <motion.div className="absolute inset-x-0 top-[330px] flex flex-col items-center" style={{ opacity: cifra, y: cifraY }}>
        <p className="text-[260px] leading-none font-semibold tracking-[-0.04em]">
          <Cifra valor={2.76} prefijo="USD " sufijo=" M" progreso={(c) => c.rampa(1, 0.45, 1.6)} />
        </p>
        <motion.p className="mt-10 text-[52px] text-muted-foreground" style={{ opacity: sub }}>
          por brecha de datos en Latinoamérica
        </motion.p>
      </motion.div>
      <motion.div style={{ opacity: sub }}>
        <Fuente>{FUENTE_IBM}</Fuente>
      </motion.div>
    </div>
  );
}

export const valorB: Escena = {
  id: "valor-b",
  momento: "valor",
  nombre: "Tres tarjetas del guion",
  tipo: "datos",
  beats: BEATS,
  Componente: ValorB,
  notas: [
    "Y en presupuesto, es contención pura de gasto: cero licencias, cero nube, menos almacenamiento duplicado…",
    "…y mitigación de riesgo frente a brechas que en Latinoamérica cuestan casi 3 millones de dólares.",
  ],
};
