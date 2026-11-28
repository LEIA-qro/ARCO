"use client";
/**
 * valor-g · La superficie se encoge (datos).
 *
 * Una sola forma: una franja de tinta que cubre las cuatro dependencias que hoy guardan el expediente.
 * Es la superficie donde puede ocurrir una brecha. Con ARCO la franja se retira, una dependencia a la
 * vez, hasta quedar solo sobre la dueña. Al final entra la cifra: lo que cuesta, en promedio, una
 * brecha. Sigue el orden de la voz (gasto duplicado, luego riesgo y cifra).
 *
 * La cifra sale una vez, arriba, fuera de la franja: no hay un precio por dependencia ni una suma.
 * La franja nunca llega a cero: la dueña sigue encendida.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Cifra, Fuente, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_IBM } from "./paquete";
import { BRECHA, DEPENDENCIAS, EJEMPLO, Expediente } from "./riesgo";

const BEATS = [
  { dur: 1.9, hold: 4 }, // 0 · hoy: la franja cubre las cuatro
  { dur: 3.0, hold: 5 }, // 1 · con ARCO se retira hasta la dueña
  { dur: 1.9, hold: 8 }, // 2 · la cifra
] as const;

const ANCHO = ZONA.ancho - 2 * ZONA.margen; // 1728
const SEG = ANCHO / DEPENDENCIAS.length; // 432
const ALTO = 300;
const ARRIBA = 500; // posición final de la franja (con la cifra encima)
const CENTRADA = -110; // mientras no hay cifra, la franja va al centro

/** ancho encendido de la franja en px: crece de dependencia en dependencia y luego se retira igual */
function encendido(c: Cuadro): number {
  let n = 0;
  for (let k = 0; k < DEPENDENCIAS.length; k++) n += c.rampa(0, 0.3 + k * 0.32, 0.75 + k * 0.32, "inOut");
  for (let k = 0; k < DEPENDENCIAS.length - 1; k++) n -= c.rampa(1, 0.3 + k * 0.9, 1.0 + k * 0.9, "inOut");
  return n * SEG;
}

function Segmentos({ encendidos }: { encendidos: boolean }) {
  return (
    <div className="absolute inset-0 flex">
      {DEPENDENCIAS.map((d, i) => (
        <div
          key={d}
          className={
            "flex h-full flex-col justify-between p-9 " +
            (i > 0 ? (encendidos ? "border-l-2 border-background/25 " : "border-l-2 border-border ") : "") +
            (encendidos ? "text-background" : "text-muted-foreground")
          }
          style={{ width: SEG }}
        >
          <Expediente ancho={88} tono={encendidos ? "sobre-tinta" : "hueco"} />
          <p className="text-[38px] leading-[1.1] font-semibold tracking-[-0.01em] text-balance">{d}</p>
        </div>
      ))}
    </div>
  );
}

function ValorG() {
  const base = useValor((c) => c.rampa(0, 0, 0.5));
  const corte = useValor((c) => encendido(c) - ANCHO);
  const contra = useValor((c) => ANCHO - encendido(c));
  const pie = useValor((c) => c.rampa(0, 1.3, 1.8));
  const grupoY = useValor((c) => mezcla(CENTRADA, 0, c.rampa(2, 0, 1.0, "inOut")));
  const cifra = useValor((c) => c.rampa(2, 0.5, 1.1));
  const cifraY = useValor((c) => mezcla(32, 0, c.rampa(2, 0.5, 1.3)));
  const leyenda = useValor((c) => c.rampa(2, 1.2, 1.8));

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[112px] flex flex-col items-center" style={{ opacity: cifra, y: cifraY }}>
        <p className="text-[210px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap">
          <Cifra valor={BRECHA.valor} prefijo={BRECHA.prefijo} sufijo={BRECHA.sufijo} progreso={(c) => c.rampa(2, 0.5, 1.7)} />
        </p>
        <motion.p className="mt-5 text-[48px] leading-none text-muted-foreground" style={{ opacity: leyenda }}>
          {BRECHA.leyenda}
        </motion.p>
      </motion.div>

      <motion.div className="absolute" style={{ left: ZONA.margen, top: ARRIBA, width: ANCHO, y: grupoY }}>
        <motion.div className="relative overflow-hidden rounded-[28px]" style={{ height: ALTO, opacity: base }}>
          <div className="absolute inset-0 rounded-[28px] border-2 border-border" />
          <Segmentos encendidos={false} />
          {/* la franja: una caja que se corre a la izquierda y su contenido a la derecha; solo transform */}
          <motion.div className="absolute inset-0 overflow-hidden rounded-[28px] bg-foreground" style={{ x: corte }}>
            <motion.div className="absolute inset-0" style={{ x: contra }}>
              <Segmentos encendidos />
            </motion.div>
          </motion.div>
        </motion.div>
        <motion.p className="mt-8 text-[44px] leading-none text-muted-foreground" style={{ opacity: pie }}>
          Donde puede ocurrir una brecha
        </motion.p>
      </motion.div>

      <Rotulo texto={EJEMPLO} />
      <motion.div style={{ opacity: leyenda }}>
        <Fuente esquina="abajo-derecha">{FUENTE_IBM}</Fuente>
      </motion.div>
    </div>
  );
}

export const valorG: Escena = {
  id: "valor-g",
  momento: "valor",
  nombre: "La superficie se encoge",
  tipo: "datos",
  beats: BEATS,
  Componente: ValorG,
  notas: [
    "Y en presupuesto, es contención pura de gasto…",
    "…menos almacenamiento duplicado…",
    "…y mitigación de riesgo frente a brechas que en Latinoamérica cuestan en promedio casi 3 millones de dólares por cada incidente de filtración.",
  ],
};
