"use client";
/**
 * bloqueo-b · Solo la cerca en el mapa (mundo).
 *
 * El mapa compartido a sangre, encuadrado en SEJUVE–Finanzas. La consulta sale de SEJUVE, LLEGA a
 * Finanzas, Finanzas levanta su cerca y la consulta cae. A la izquierda, una sola idea por beat:
 * primero la pregunta, al final el veredicto con su código real.
 *
 * Todo el mapa sale de `instanteMapa(c)`: segundos del guion del mapa (web/src/components/mapa/guion.ts)
 * en función del progreso de cada beat.
 */
import { motion } from "motion/react";
import { reasonLabel } from "@/lib/arco/labels";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { MapaPitch, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";

const BEATS = [
  { dur: 1.6, hold: 0.8 }, // 0 · la cámara va al par SEJUVE–Finanzas
  { dur: 1.3 }, //            1 · sale la consulta y llega a la frontera de Finanzas (encadena)
  { dur: 1.5, hold: 0.6 }, // 2 · sube la cerca, la consulta choca y cae
  { dur: 1.2, hold: 2.5 }, // 3 · el veredicto
] as const;

// guion del mapa: la cámara llega al par de Finanzas en 15.8 s; la consulta sale en 15.8, llega en
// ~16.8 y en 17.8 ya cayó con la cerca arriba (MOMENTOS.bloqueo)
const M = { desde: 14.9, sale: 15.82, llega: 16.81, cae: 17.9, queda: 18.3 } as const;

function instanteMapa(c: Cuadro): number {
  if (c.p(3) > 0) return mezcla(M.cae, M.queda, c.rampa(3, 0, 1.2, "lineal"));
  if (c.p(2) > 0) return mezcla(M.llega, M.cae, c.rampa(2, 0, 1.5, "lineal"));
  if (c.p(1) > 0) return mezcla(M.sale, M.llega, c.rampa(1, 0, 1.3, "lineal"));
  return mezcla(M.desde, M.sale, c.rampa(0, 0, 1.6, "inOut"));
}

const COL = { x: ZONA.margen, w: 700 } as const;

function BloqueoB() {
  const pregunta = useValor((c) => c.rampa(0, 0.3, 1.1) * (1 - c.rampa(3, 0, 0.4, "lineal")));
  const preguntaY = useValor((c) => mezcla(24, 0, c.rampa(0, 0.3, 1.1)));
  const veredicto = useValor((c) => c.rampa(3, 0.15, 1.0));
  const veredictoY = useValor((c) => mezcla(28, 0, c.rampa(3, 0.15, 1.0)));
  const codigo = useValor((c) => c.rampa(3, 0.5, 1.2));
  return (
    <div className="absolute inset-0 bg-background">
      <MapaPitch
        instante={instanteMapa}
        zona={(w, h) => ({ x0: COL.x + COL.w + 40, x1: w - ZONA.margen, y0: ZONA.margen, y1: h - ZONA.margen - 40 })}
        fondo={<div className="pointer-events-none absolute inset-y-0 left-0 w-[52%] bg-gradient-to-r from-background via-background/80 to-transparent" />}
      />

      <div className="absolute" style={{ left: COL.x, top: 360, width: COL.w }}>
        <motion.div style={{ opacity: pregunta, y: preguntaY }}>
          <p className="text-[40px] leading-tight text-muted-foreground">SEJUVE pregunta a Finanzas</p>
          <p className="mt-4 text-[72px] leading-[1.05] font-semibold tracking-tight text-balance">¿Tiene adeudos con el estado?</p>
        </motion.div>
      </div>

      <div className="absolute" style={{ left: COL.x, top: 360, width: COL.w }}>
        <motion.div style={{ opacity: veredicto, y: veredictoY }}>
          <p className="text-[40px] leading-tight text-muted-foreground">La consulta llegó.</p>
          <p className="mt-4 text-[96px] leading-none font-semibold tracking-tight text-blocked">
            Finanzas
            <br />
            la rechaza.
          </p>
        </motion.div>
        <motion.p className="mt-10 text-[32px] leading-snug text-foreground" style={{ opacity: codigo }}>
          {reasonLabel("POLICY_NO_PURPOSE")}
          <span className="mt-2 block font-mono text-[28px] text-muted-foreground">POLICY_NO_PURPOSE</span>
        </motion.p>
      </div>

      <Rotulo />
    </div>
  );
}

export const bloqueoB: Escena = {
  id: "bloqueo-b",
  momento: "bloqueo",
  nombre: "Solo la cerca en el mapa",
  tipo: "mundo",
  beats: BEATS,
  Componente: BloqueoB,
  notas: [
    "Ahora, un funcionario curioso intenta preguntarle a Finanzas si esta persona tiene adeudos con el estado…",
    "(clic) …la consulta llega a Finanzas…",
    "…y Finanzas la rechaza: SEJUVE no tiene fundamento legal para esa pregunta.",
    "Ningún dato salió de Finanzas y el intento quedó registrado en ambas bitácoras.",
  ],
};
