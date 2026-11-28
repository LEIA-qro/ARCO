"use client";
/**
 * valor-f · 2.76 M frente a 0 copias (datos), en su versión honesta.
 *
 * La idea original era una balanza: «USD 2.76 M» de un lado y un cero del otro, y que se inclinara.
 * Una balanza pone las dos cifras en la misma unidad y se lee «ahorramos 2.76 M», que la regla de
 * higiene prohíbe. Aquí son dos columnas con dos verbos distintos, los mismos de la voz: lo que ARCO
 * CONTIENE (gasto: 0 copias que almacenar; «0 licencias» y «0 nube» salieron el 2026-11-28) y lo que MITIGA (riesgo: USD 2.76 M por brecha). Nada se resta ni
 * se inclina; la raya del centro las separa.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Cifra, Fuente } from "../../piezas";
import type { Escena } from "../../tipos";
import { FUENTE_IBM } from "./paquete";

const BEATS = [
  { dur: 1.1, hold: 1 }, // 0 · contención de gasto
  { dur: 1.8, hold: 2 }, // 1 · mitigación de riesgo
] as const;

const COL = 760;

function ValorF() {
  const raya = useValor((c) => c.rampa(0, 0, 0.9, "inOut"));
  const izq = useValor((c) => c.rampa(0, 0.2, 1.0));
  const izqY = useValor((c) => mezcla(30, 0, c.rampa(0, 0.2, 1.0)));
  const der = useValor((c) => c.rampa(1, 0, 0.6));
  const derY = useValor((c) => mezcla(30, 0, c.rampa(1, 0, 0.8)));
  const fuente = useValor((c) => c.rampa(1, 1.0, 1.6));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute top-[250px] left-[959px] h-[560px] w-[2px] origin-top bg-border" style={{ scaleY: raya }} aria-hidden="true" />

      <motion.div className="absolute top-[300px] flex flex-col" style={{ left: 960 - 80 - COL, width: COL, opacity: izq, y: izqY }}>
        <p className="text-[52px] leading-none text-muted-foreground">Contiene gasto</p>
        <p className="mt-14 text-[150px] leading-none font-semibold tracking-[-0.04em]">0 copias</p>
        <p className="mt-10 text-[44px] leading-tight text-muted-foreground">que almacenar y resguardar</p>
      </motion.div>

      <motion.div className="absolute top-[300px] flex flex-col" style={{ left: 960 + 80, width: COL, opacity: der, y: derY }}>
        <p className="text-[52px] leading-none text-muted-foreground">Mitiga riesgo</p>
        <p className="mt-14 text-[150px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap">
          <Cifra valor={2.76} prefijo="USD " sufijo=" M" progreso={(c) => c.rampa(1, 0.1, 1.3)} />
        </p>
        <p className="mt-10 text-[44px] leading-tight text-muted-foreground">por brecha de datos en Latinoamérica</p>
      </motion.div>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE_IBM}</Fuente>
      </motion.div>
    </div>
  );
}

export const valorF: Escena = {
  id: "valor-f",
  momento: "valor",
  nombre: "2.76 M frente a 0 copias",
  tipo: "datos",
  beats: BEATS,
  Componente: ValorF,
  notas: [
    "En presupuesto, es contención de gasto: menos almacenamiento duplicado…",
    "…y mitigación de riesgo frente a brechas que en Latinoamérica cuestan casi 3 millones de dólares.",
  ],
};
