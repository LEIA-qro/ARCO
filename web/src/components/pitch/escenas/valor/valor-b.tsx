"use client";
/**
 * valor-b · La cifra sola (datos).
 *
 * El guion pedía tres tarjetas: USD 2.76 M, 258 días y 60 % factor humano. Las dos últimas no se dicen
 * en voz y son globales (junto a una cifra de Latinoamérica confunden), así que no salen. Las tarjetas
 * «0 licencias» y «0 nube» salieron el 2026-11-28: ya no se dicen (la demo pública corre en la nube).
 * Queda el conteo a USD 2.76 M, sola.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Cifra, Fuente } from "../../piezas";
import type { Escena } from "../../tipos";
import { FUENTE_IBM } from "./paquete";

const BEATS = [
  { dur: 2.0, hold: 3 }, // 0 · conteo a USD 2.76 M
] as const;

function ValorB() {
  const cifra = useValor((c) => c.rampa(0, 0.1, 0.7));
  const cifraY = useValor((c) => mezcla(36, 0, c.rampa(0, 0.1, 0.9)));
  const sub = useValor((c) => c.rampa(0, 1.0, 1.6));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[330px] flex flex-col items-center" style={{ opacity: cifra, y: cifraY }}>
        <p className="text-[260px] leading-none font-semibold tracking-[-0.04em]">
          <Cifra valor={2.76} prefijo="USD " sufijo=" M" progreso={(c) => c.rampa(0, 0.1, 1.4)} />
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
  nombre: "La cifra sola",
  tipo: "datos",
  beats: BEATS,
  Componente: ValorB,
  notas: [
    "Y en presupuesto, es contención de gasto: menos almacenamiento duplicado y mitigación de riesgo frente a brechas que en Latinoamérica cuestan casi 3 millones de dólares.",
  ],
};
