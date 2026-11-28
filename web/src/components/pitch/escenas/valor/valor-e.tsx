"use client";
/**
 * valor-e · Acuse de papel (datos).
 *
 * Ilustración, no producto: un acuse sale de la ranura de Registro Civil y se le estampan dos sellos,
 * FINALIDAD y PROPORCIONALIDAD, cada uno con su prueba en una línea: el programa firmado en la política
 * (`purpose_code`) y «1 sí/no · 0 documentos». El fundamento es el que cita la política firmada
 * (LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II), no los arts. 19 y 33 del guion.
 * El acuse no dice si la respuesta fue sí o no: solo que salió firmada.
 */
import { motion } from "motion/react";
import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";
import { predicateLabel } from "@/lib/arco/labels";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro, Escena } from "../../tipos";
import { FUNDAMENTO } from "./paquete";

const BEATS = [
  { dur: 1.6, hold: 1 }, // 0 · sale el acuse
  { dur: 1.6, hold: 2 }, // 1 · se estampan los dos sellos
] as const;

const POLITICA = CONFIG_FIRMADA.policies[0];
const RANURA_Y = 940;

function Sello({ texto, prueba, t0, giro, x, y }: { texto: string; prueba: string; t0: number; giro: number; x: number; y: number }) {
  const golpe = (c: Cuadro) => c.rampa(1, t0, t0 + 0.32, "in");
  const o = useValor((c) => (c.p(1) > 0 && c.en(1) >= t0 ? 0.25 + 0.75 * golpe(c) : 0));
  const s = useValor((c) => mezcla(1.7, 1, golpe(c)));
  return (
    <motion.div
      className="absolute flex flex-col items-center rounded-2xl border-[6px] border-signal px-8 py-4 text-signal"
      style={{ left: x, top: y, rotate: giro, opacity: o, scale: s }}
    >
      <span className="text-[48px] leading-none font-bold tracking-[0.06em]">{texto}</span>
      <span className="mt-3 font-mono text-[28px] leading-none">{prueba}</span>
    </motion.div>
  );
}

function ValorE() {
  // el acuse sube desde la ranura (que lo recorta)
  const sube = useValor((c) => mezcla(720, 0, c.rampa(0, 0.2, 1.5, "out")));
  const ranura = useValor((c) => c.rampa(0, 0, 0.4));
  // el papel se hunde un poco con cada golpe
  const golpe = useValor((c) => 1 - 0.015 * (Math.sin(Math.PI * c.rampa(1, 0.32, 0.5, "lineal")) + Math.sin(Math.PI * c.rampa(1, 0.82, 1.0, "lineal"))));
  return (
    <div className="absolute inset-0 bg-background">
      <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: RANURA_Y }}>
        <motion.div className="absolute left-[510px] top-[110px] h-[860px] w-[900px] rounded-t-[20px] bg-foreground px-16 pt-14 text-background" style={{ y: sube, scale: golpe }}>
          <p className="text-[32px] leading-none opacity-60">Acuse · respuesta firmada</p>
          <p className="mt-4 text-[72px] leading-none font-semibold tracking-tight">Registro Civil</p>
          <dl className="mt-12 space-y-7 text-[34px] leading-tight">
            <div>
              <dt className="opacity-60">Consulta de SEJUVE</dt>
              <dd className="mt-1 font-medium">{predicateLabel(POLITICA.predicates[0].name)}</dd>
            </div>
            <div>
              <dt className="opacity-60">Fundamento</dt>
              <dd className="mt-1 font-mono text-[30px]">{FUNDAMENTO}</dd>
            </div>
            <div className="flex items-baseline gap-4">
              <dt className="opacity-60">Documentos entregados</dt>
              <dd className="text-[48px] leading-none font-semibold">0</dd>
            </div>
          </dl>
          <Sello texto="FINALIDAD" prueba={POLITICA.purpose_code} t0={0} giro={-6} x={40} y={520} />
          <Sello texto="PROPORCIONALIDAD" prueba="solo un sí/no" t0={0.5} giro={4} x={250} y={672} />
        </motion.div>
      </div>
      <motion.div className="absolute left-[440px] h-[14px] w-[1040px] rounded-full bg-border" style={{ top: RANURA_Y, opacity: ranura }} aria-hidden="true" />
    </div>
  );
}

export const valorE: Escena = {
  id: "valor-e",
  momento: "valor",
  nombre: "Acuse de papel",
  tipo: "datos",
  beats: BEATS,
  Componente: ValorE,
  notas: [
    "Cada consulta aplica por diseño la ley estatal: Registro Civil responde con un acuse firmado…",
    "…que solo sirve para una finalidad y no entrega un solo documento.",
  ],
};
