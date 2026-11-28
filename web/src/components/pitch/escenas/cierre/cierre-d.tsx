"use client";
/**
 * cierre-d · Meta congelada (datos).
 *
 * La idea original (el contador salta a 1,849,320 y se queda) mostraría un número que todavía no
 * ocurre. Versión honesta: el contador corre con su valor REAL junto al reloj del pitch y se detiene
 * solo cuando el reloj llega a las 3:00, exactamente en 10,274 × 180 = 1,849,320. Si el presentador
 * llega antes, el número sigue subiendo hasta esa marca; si llega después, ya está quieto. Así el
 * estado final del Q&A es quieto y cierto: «1,849,320 intentos en 3:00».
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Contador, Fuente } from "../../piezas";
import type { Escena } from "../../tipos";
import { FIN_PITCH, FUENTE_FORTINET, FuenteMarino, RelojPitch, SelloFinal, TASA, segundosPitch } from "./comun";

const BEATS = [
  { dur: 1.0, hold: 1.5 }, // 0 · el contador y el reloj del pitch
  { dur: 1.0, hold: 1.5 }, // 1 · 0 documentos que robar
  { dur: 1.6, hold: 4 }, //   2 · sello; el contador se queda en las 3:00
] as const;

function CierreD() {
  const o = useValor((c) => c.rampa(0, 0, 0.8));
  const s = useValor((c) => mezcla(0.94, 1, c.rampa(0, 0, 0.9)));
  const cero = useValor((c) => c.rampa(1, 0, 0.8));
  const ceroY = useValor((c) => mezcla(24, 0, c.rampa(1, 0, 0.8)));
  const fuente = useValor((c) => c.rampa(0, 0.3, 0.9) * (1 - c.rampa(2, 0, 0.3, "lineal")));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[190px] flex flex-col items-center" style={{ opacity: o, scale: s }}>
        <RelojPitch tope={FIN_PITCH} className="text-[80px] leading-none font-medium text-muted-foreground" />
        <Contador tasa={TASA} desde={segundosPitch} tope={FIN_PITCH} className="mt-10 text-[240px] leading-none font-semibold tracking-[-0.04em]" />
        <p className="mt-8 text-[48px] text-muted-foreground">intentos de ciberataque en México</p>
      </motion.div>
      <motion.p className="absolute inset-x-0 top-[800px] text-center text-[72px] leading-none font-semibold tracking-tight" style={{ opacity: cero, y: ceroY }}>
        0 <span className="font-normal text-muted-foreground">documentos que robar</span>
      </motion.p>
      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE_FORTINET}</Fuente>
      </motion.div>

      <SelloFinal
        beat={2}
        desde={{ x: 960, y: 830 }}
        pie={
          <p className="flex items-baseline gap-4 text-[36px] leading-none text-white/75">
            <Contador tasa={TASA} desde={segundosPitch} tope={FIN_PITCH} className="text-[52px] font-semibold tracking-tight text-white" />
            intentos en
            <RelojPitch tope={FIN_PITCH} className="text-[52px] font-semibold tracking-tight text-white" />
          </p>
        }
        fuente={<FuenteMarino>{FUENTE_FORTINET}</FuenteMarino>}
      />
    </div>
  );
}

export const cierreD: Escena = {
  id: "cierre-d",
  momento: "cierre",
  nombre: "Meta congelada",
  tipo: "datos",
  beats: BEATS,
  Componente: CierreD,
  notas: [
    "En los tres minutos de este pitch ocurrieron más de un millón y medio de intentos de ciberataque en México.",
    "Con ARCO, si intentan robar las copias de los queretanos… no van a encontrar documentos que robar.",
    "ARCO: verificar sin copiar. Somos Overfitters.",
  ],
};
