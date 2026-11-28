"use client";
/**
 * piloto-b · Piloto en el mapa (mundo).
 *
 * El mapa compartido a sangre. La cámara entra del estado a la capital y recorre las dos consultas del
 * piloto: SEJUVE → Registro Civil y SEJUVE → CEA, las dos vuelven firmadas. Se detiene antes de que la
 * consulta a Finanzas empiece: Finanzas queda en reposo, sin consulta. A la izquierda, una idea por
 * beat: «Piloto · 90 días», y al final «más de 1 de cada 5 queretanos» con su fuente.
 *
 * Versión honesta de la idea: el mapa no puede dejar los dos arcos dibujados a la vez ni bajar a
 * Finanzas al 30 % (muestra una consulta a la vez y no expone la opacidad de cada sede), así que las
 * dos consultas pasan una tras otra y el cuadro final queda con las dos sedes en verde y Finanzas sin
 * tocar. Todo el mapa sale de `instanteMapa(c)` (segundos de components/mapa/guion.ts).
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CREDITO_MAPA, Fuente, MapaPitch, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_JOVENES, JOVENES } from "./comun";

const BEATS = [
  { dur: 2.4, hold: 1 }, //  0 · del estado a la capital; «Piloto · 90 días»
  { dur: 3.0 }, //           1 · SEJUVE → Registro Civil, vuelve firmada (encadena)
  { dur: 3.0 }, //           2 · SEJUVE → CEA, vuelve firmada (encadena)
  { dur: 1.2, hold: 1 }, //  3 · se asienta: las dos sedes en verde, Finanzas sin consulta
  { dur: 1.0, hold: 2.5 }, // 4 · más de 1 de cada 5
] as const;

// guion del mapa: zoom a la zona 1.4→3.8 s; Registro Civil sale 5.4 y su sello vuelve ~8.0; CEA sale
// 10.6 y vuelve ~13.2; la ruta de CEA se retira hasta 14.8 y en 14.8 la cámara empieza a ir a Finanzas
const M = { estado: 1.0, zona: 4.6, rc: 8.6, cea: 13.6, fin: 14.75 } as const;

function instanteMapa(c: Cuadro): number {
  if (c.p(3) > 0) return mezcla(M.cea, M.fin, c.rampa(3, 0, 1.2, "lineal"));
  if (c.p(2) > 0) return mezcla(M.rc, M.cea, c.rampa(2, 0, 3.0, "lineal"));
  if (c.p(1) > 0) return mezcla(M.zona, M.rc, c.rampa(1, 0, 3.0, "lineal"));
  return mezcla(M.estado, M.zona, c.rampa(0, 0, 2.4, "inOut"));
}

const COL = { x: ZONA.margen, w: 640 } as const;

function PilotoB() {
  const titulo = useValor((c) => c.rampa(0, 1.2, 2.0) * (1 - c.rampa(4, 0, 0.4, "lineal")));
  const tituloY = useValor((c) => mezcla(24, 0, c.rampa(0, 1.2, 2.1)));
  const cifra = useValor((c) => c.rampa(4, 0.2, 1.0));
  const cifraY = useValor((c) => mezcla(28, 0, c.rampa(4, 0.2, 1.0)));
  const rotulo = useValor((c) => 1 - c.rampa(4, 0, 0.4, "lineal"));
  return (
    <div className="absolute inset-0 bg-background">
      <MapaPitch
        instante={instanteMapa}
        zona={(w, h) => ({ x0: COL.x + COL.w + 60, x1: w - ZONA.margen, y0: ZONA.margen, y1: h - ZONA.margen - 40 })}
        fondo={<div className="pointer-events-none absolute inset-y-0 left-0 w-[50%] bg-gradient-to-r from-background via-background/85 to-transparent" />}
        atribucion={false}
      />

      <motion.div className="absolute" style={{ left: COL.x, top: 380, width: COL.w, opacity: titulo, y: tituloY }}>
        <p className="text-[48px] leading-none text-muted-foreground">Piloto</p>
        <p className="mt-5 text-[150px] leading-none font-semibold tracking-[-0.04em]">90 días</p>
      </motion.div>

      <motion.div className="absolute" style={{ left: COL.x, top: 330, width: 820, opacity: cifra, y: cifraY }}>
        <p className="text-[84px] leading-[1.05] font-semibold tracking-tight">
          Más de <span className="text-signal-ink">1 de cada 5</span>
          <br />
          queretanos
        </p>
        <p className="mt-8 text-[44px] leading-tight text-muted-foreground">tiene de 18 a 29 años</p>
      </motion.div>
      {/* el rótulo va a la izquierda: la cifra y el mapa, juntos a la derecha */}
      <Fuente esquina="abajo-derecha" lineas={[{ texto: `${FUENTE_JOVENES} · ${JOVENES} %`, opacidad: cifra }, CREDITO_MAPA]} />

      <motion.div style={{ opacity: rotulo }}>
        <Rotulo />
      </motion.div>
    </div>
  );
}

export const pilotoB: Escena = {
  id: "piloto-b",
  momento: "piloto",
  nombre: "Piloto en el mapa",
  tipo: "mundo",
  beats: BEATS,
  Componente: PilotoB,
  notas: [
    "Proponemos un piloto de 90 días…",
    "…entre SEJUVE, Registro Civil…",
    "…y CEA…",
    "…en un solo programa.",
    "Con alcance potencial a más de 1 de cada 5 queretanos.",
  ],
};
