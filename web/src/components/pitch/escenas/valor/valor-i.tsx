"use client";
/**
 * valor-i · Hoy y con ARCO, lado a lado (datos).
 *
 * Las mismas cuatro dependencias al centro. A la izquierda, hoy: las cuatro guardan el expediente. A la
 * derecha, con ARCO: lo guarda solo su dueña y las otras tres tienen la respuesta firmada (la insignia
 * verde del producto), no una copia. Dos números grandes, 4 y 1. Arriba, la cifra de IBM: lo que cuesta
 * en promedio una brecha, la unidad de riesgo de cada lugar.
 *
 * La cifra sale una vez, sobre las dos mitades: no hay total por lado ni resta entre lados. El lado de
 * ARCO dice 1, no 0.
 */
import { BadgeCheck } from "lucide-react";
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Cifra, Fuente, Rotulo } from "../../piezas";
import type { Escena } from "../../tipos";
import { FUENTE_IBM } from "./paquete";
import { BRECHA, DEPENDENCIAS, EJEMPLO, Expediente } from "./riesgo";

const BEATS = [
  { dur: 1.9, hold: 4 }, // 0 · la cifra
  { dur: 3.0, hold: 5 }, // 1 · hoy: cuatro
  { dur: 2.4, hold: 8 }, // 2 · con ARCO: una
] as const;

const FILA0 = 512; // centro de la primera fila
const PASO = 112;
const HOJA = 68;
const ALTO_HOJA = Math.round(HOJA * 1.3);
const X_HOY = 630;
const X_ARCO = 1290;

/** la copia de hoy: sale de la fila de la dueña y baja a la suya */
function Copia({ i }: { i: number }) {
  const t0 = i === 0 ? 0.9 : 1.15 + i * 0.3;
  const o = useValor((c) => c.rampa(1, t0, t0 + 0.25) * mezcla(1, 0.5, c.rampa(2, 0, 0.8)));
  const y = useValor((c) => mezcla(-i * PASO, 0, c.rampa(1, t0, t0 + 0.7, "inOut")));
  return (
    <motion.div className="absolute" style={{ left: X_HOY - HOJA / 2, top: FILA0 + i * PASO - ALTO_HOJA / 2, opacity: o, y }}>
      <Expediente ancho={HOJA} />
    </motion.div>
  );
}

/** con ARCO: la dueña guarda el expediente; las demás, la respuesta firmada */
function ConArco({ i }: { i: number }) {
  const t0 = i === 0 ? 0.4 : 0.75 + i * 0.3;
  const o = useValor((c) => c.rampa(2, t0, t0 + 0.4));
  const s = useValor((c) => mezcla(0.6, 1, c.rampa(2, t0, t0 + 0.6)));
  return (
    <motion.div className="absolute grid place-items-center" style={{ left: X_ARCO - 50, width: 100, top: FILA0 + i * PASO - 50, height: 100, opacity: o, scale: s }}>
      {i === 0 ? <Expediente ancho={HOJA} /> : <BadgeCheck className="size-[72px] text-ok" strokeWidth={2} aria-hidden="true" />}
    </motion.div>
  );
}

function Lado({ x, titulo, numero, pie, beat, entra, atenua }: { x: number; titulo: string; numero: string; pie: string; beat: 1 | 2; entra: number; atenua?: boolean }) {
  const o = useValor((c) => c.rampa(beat, entra, entra + 0.6) * (atenua ? mezcla(1, 0.5, c.rampa(2, 0, 0.8)) : 1));
  const y = useValor((c) => mezcla(28, 0, c.rampa(beat, entra, entra + 0.8)));
  return (
    <motion.div className="absolute flex w-[420px] flex-col items-center text-center" style={{ left: x - 210, top: 416, opacity: o, y }}>
      <p className="text-[52px] leading-none text-muted-foreground">{titulo}</p>
      <p className="mt-3 text-[300px] leading-[0.95] font-semibold tracking-[-0.04em] tabular-nums">{numero}</p>
      <p className="mt-1 text-[36px] leading-none text-muted-foreground">{pie}</p>
    </motion.div>
  );
}

function ValorI() {
  const cifra = useValor((c) => c.rampa(0, 0.1, 0.7));
  // sola, la cifra va al centro y más grande; sube a su sitio cuando entra la comparación
  const cifraY = useValor((c) => mezcla(32, 0, c.rampa(0, 0.1, 0.9)) + mezcla(250, 0, c.rampa(1, 0, 0.9, "inOut")));
  const cifraS = useValor((c) => mezcla(1.4, 1, c.rampa(1, 0, 0.9, "inOut")));
  const leyenda = useValor((c) => c.rampa(0, 1.1, 1.7));
  const nombres = useValor((c) => c.rampa(1, 0.6, 1.2));

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[92px] flex origin-top flex-col items-center" style={{ opacity: cifra, y: cifraY, scale: cifraS }}>
        <p className="text-[176px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap">
          <Cifra valor={BRECHA.valor} prefijo={BRECHA.prefijo} sufijo={BRECHA.sufijo} progreso={(c) => c.rampa(0, 0.1, 1.4)} />
        </p>
        <motion.p className="mt-4 text-[44px] leading-none text-muted-foreground" style={{ opacity: leyenda }}>
          {BRECHA.leyenda}
        </motion.p>
      </motion.div>

      <motion.div style={{ opacity: nombres }}>
        {DEPENDENCIAS.map((d, i) => (
          <div key={d} className="absolute flex items-center justify-center border-border text-[38px] leading-none font-semibold whitespace-nowrap" style={{ left: 560, width: 800, top: FILA0 + i * PASO - PASO / 2, height: PASO, borderTopWidth: i === 0 ? 0 : 2 }}>
            {d}
          </div>
        ))}
      </motion.div>

      <Lado x={300} titulo="Hoy" numero="4" pie="guardan el expediente" beat={1} entra={0.7} atenua />
      {DEPENDENCIAS.map((d, i) => (
        <Copia key={d} i={i} />
      ))}

      <Lado x={1620} titulo="Con ARCO" numero="1" pie="guarda el expediente" beat={2} entra={0.1} />
      {DEPENDENCIAS.map((d, i) => (
        <ConArco key={d} i={i} />
      ))}

      <Rotulo texto={EJEMPLO} />
      <motion.div style={{ opacity: leyenda }}>
        <Fuente esquina="abajo-derecha">{FUENTE_IBM}</Fuente>
      </motion.div>
    </div>
  );
}

export const valorI: Escena = {
  id: "valor-i",
  momento: "valor",
  nombre: "Hoy y con ARCO",
  tipo: "datos",
  beats: BEATS,
  Componente: ValorI,
  notas: [
    "En presupuesto: en Latinoamérica una brecha cuesta en promedio casi 3 millones de dólares por cada incidente de filtración.",
    "Hoy ese riesgo está en cada dependencia que guarda una copia: almacenamiento duplicado.",
    "ARCO es contención pura de gasto y mitigación de riesgo: menos copias guardadas, menos lugares donde puede ocurrir.",
  ],
};
