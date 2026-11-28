"use client";
/**
 * solucion-f · Saltarse la analogía (datos).
 *
 * Recorte de emergencia (−10 a −14 s): solo el lockup ARCO (el componente de marca, sin redibujar) y la
 * promesa que la demo va a probar, con el número honesto: 0 documentos copiados (nunca «0 datos»: el
 * sí/no también es dato personal). La analogía bancaria se pierde; si se usa, se dice en una frase.
 */
import { motion } from "motion/react";
import { ArcoLockup } from "@/components/brand/logo";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Escena } from "../../tipos";
import { MARINO } from "./comun";

const BEATS = [
  { dur: 1.2, hold: 1.5 }, // 0 · lockup
  { dur: 1.1, hold: 2.5 }, // 1 · sube y aparece la promesa; corte a la demo
] as const;

function SolucionF() {
  const o = useValor((c) => c.rampa(0, 0, 1.0));
  const s = useValor((c) => mezcla(0.94, 1, c.rampa(0, 0, 1.2)) * mezcla(1, 0.62, c.rampa(1, 0, 0.9, "inOut")));
  const y = useValor((c) => mezcla(0, -170, c.rampa(1, 0, 0.9, "inOut")));
  const frase = useValor((c) => c.rampa(1, 0.4, 1.1));
  const fraseY = useValor((c) => mezcla(24, 0, c.rampa(1, 0.4, 1.1)));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute top-[350px] left-[580px] h-[380px] w-[760px]" style={{ opacity: o, scale: s, y }}>
        <ArcoLockup className={`h-full w-full ${MARINO}`} />
      </motion.div>
      <motion.p className="absolute inset-x-0 top-[600px] text-center text-[96px] leading-none font-semibold tracking-tight" style={{ opacity: frase, y: fraseY }}>
        0 documentos copiados
      </motion.p>
    </div>
  );
}

export const solucionF: Escena = {
  id: "solucion-f",
  momento: "solucion",
  nombre: "Saltarse la analogía",
  tipo: "datos",
  beats: BEATS,
  Componente: SolucionF,
  notas: [
    "Les presentamos ARCO.",
    "SEJUVE no pide documentos: le pregunta a la dependencia dueña del dato y recibe solo un «sí» firmado. Véanlo.",
  ],
};
