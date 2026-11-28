"use client";
/**
 * problema-e · Ranking de estados (datos).
 *
 * Versión honesta: no tenemos los 32 valores verificados de la ENCIG (solo Querétaro 12.6, 1.er
 * lugar, y el promedio nacional 9.5), así que no se dibujan 31 barras inventadas. Las 32 entidades
 * son 32 puntos iguales en su base; solo la de Querétaro tiene barra (12.6, la primera del ranking)
 * y el promedio nacional es una línea a 9.5 que cruza a todas. Lo que sí es cierto se ve: Querétaro
 * es la más alta y está por encima del promedio. Al final, el giro: «Copiar para verificar.».
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Cifra, Fuente } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CIFRA, FUENTE_ENCIG } from "./comun";

const BEATS = [
  { dur: 1.3, hold: 0.6 }, // 0 · las 32 entidades
  { dur: 1.6, hold: 1.5 }, // 1 · crecen a la vez la barra de Querétaro y la línea del promedio
  { dur: 1.0, hold: 3 }, //   2 · se resalta Querétaro: 1.er lugar nacional
  { dur: 1.4, hold: 3 }, //   3 · copiar para verificar
] as const;

const ENTIDADES = 32;
const BASE_Y = 850;
const PASO = (ZONA.ancho - 2 * ZONA.margen - 260) / (ENTIDADES - 1);
const X0 = ZONA.margen + 40;
const POR_UNIDAD = 46; // px por trámite
const ALTO_QRO = CIFRA.qro * POR_UNIDAD;
const Y_NACIONAL = BASE_Y - CIFRA.nacional * POR_UNIDAD;

const crece = (c: Cuadro) => c.rampa(1, 0, 1.4, "out");
const sale = (c: Cuadro) => c.rampa(3, 0, 0.5, "lineal");

function Punto({ i }: { i: number }) {
  const t0 = (i / ENTIDADES) * 0.9;
  const o = useValor((c) => c.rampa(0, t0, t0 + 0.3) * mezcla(1, i === 0 ? 1 : 0.4, c.rampa(2, 0, 0.6, "lineal")) * (1 - sale(c)));
  const s = useValor((c) => mezcla(0.4, 1, c.rampa(0, t0, t0 + 0.4)));
  return (
    <motion.div
      className={i === 0 ? "absolute size-[30px] rounded-full bg-signal" : "absolute size-[22px] rounded-full bg-muted-foreground"}
      style={{ left: X0 + i * PASO - (i === 0 ? 15 : 11), top: BASE_Y - (i === 0 ? 15 : 11), opacity: o, scale: s }}
    />
  );
}

function ProblemaE() {
  const barra = useValor((c) => crece(c));
  const barraO = useValor((c) => (c.p(1) > 0 ? 1 : 0) * (1 - sale(c)));
  const linea = useValor((c) => crece(c));
  const lineaO = useValor((c) => (c.p(1) > 0 ? 1 : 0) * mezcla(1, 0.6, c.rampa(2, 0, 0.6, "lineal")) * (1 - sale(c)));
  const valor = useValor((c) => c.rampa(1, 0.6, 1.4) * (1 - sale(c)));
  const nacional = useValor((c) => c.rampa(1, 0.9, 1.6) * mezcla(1, 0.6, c.rampa(2, 0, 0.6, "lineal")) * (1 - sale(c)));
  const entidades = useValor((c) => c.rampa(0, 0.6, 1.3) * (1 - c.rampa(2, 0, 0.5, "lineal")));
  const primero = useValor((c) => c.rampa(2, 0.2, 1.0) * (1 - sale(c)));
  const primeroY = useValor((c) => mezcla(20, 0, c.rampa(2, 0.2, 1.0)));
  const lema = useValor((c) => c.rampa(3, 0.4, 1.4));
  const lemaS = useValor((c) => mezcla(0.94, 1, c.rampa(3, 0.4, 1.4)));
  const fuente = useValor((c) => c.rampa(1, 0.4, 1.0) * (1 - sale(c)));

  return (
    <div className="absolute inset-0 bg-background">
      {/* la línea del promedio nacional cruza a las 32 */}
      <motion.div
        className="absolute h-0 origin-left border-t-[4px] border-dashed border-muted-foreground"
        style={{ left: X0 - 30, top: Y_NACIONAL - 2, width: (ENTIDADES - 1) * PASO + 60, scaleX: linea, opacity: lineaO }}
      />
      <motion.p className="absolute text-right text-[40px] leading-tight text-muted-foreground" style={{ right: ZONA.margen, top: Y_NACIONAL - 112, opacity: nacional }}>
        Promedio nacional{" "}
        <span className="font-semibold text-foreground tabular-nums">
          <Cifra valor={CIFRA.nacional} progreso={(c) => c.rampa(1, 0, 1.4)} />
        </span>
      </motion.p>

      {/* Querétaro: la única barra */}
      <motion.div
        className="absolute w-[30px] origin-bottom rounded-t-[6px] bg-signal"
        style={{ left: X0 - 15, top: BASE_Y - ALTO_QRO, height: ALTO_QRO, scaleY: barra, opacity: barraO }}
      />
      <motion.p className="absolute text-[176px] leading-none font-semibold tracking-[-0.045em]" style={{ left: X0 + 50, top: BASE_Y - ALTO_QRO - 150, opacity: valor }}>
        <Cifra valor={CIFRA.qro} progreso={(c) => c.rampa(1, 0, 1.4)} />
      </motion.p>
      <motion.div className="absolute flex items-center gap-6" style={{ left: X0 + 60, top: BASE_Y - ALTO_QRO + 40, opacity: primero, y: primeroY }}>
        <span className="text-[52px] leading-none font-semibold">Querétaro</span>
        <span className="rounded-full bg-signal px-7 py-3 text-[44px] leading-none font-semibold text-signal-foreground">1.er lugar nacional</span>
      </motion.div>

      {Array.from({ length: ENTIDADES }, (_, i) => (
        <Punto key={i} i={i} />
      ))}
      <motion.p className="absolute text-right text-[36px] leading-none text-muted-foreground" style={{ right: ZONA.margen, top: BASE_Y + 50, opacity: entidades }}>
        32 entidades
      </motion.p>

      <motion.p className="absolute inset-x-0 top-[440px] text-center text-[136px] leading-none font-semibold tracking-[-0.03em]" style={{ opacity: lema, scale: lemaS }}>
        Copiar para verificar.
      </motion.p>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE_ENCIG}</Fuente>
      </motion.div>
    </div>
  );
}

export const problemaE: Escena = {
  id: "problema-e",
  momento: "problema",
  nombre: "Ranking de estados",
  tipo: "datos",
  beats: BEATS,
  Componente: ProblemaE,
  notas: [
    "De las 32 entidades del país…",
    "…Querétaro es la que más trámites hace: 12.6 por persona al año, frente a 9.5 de promedio nacional.",
    "Primer lugar nacional. Y cada trámite pide los mismos documentos: viajan por correo y se quedan en carpetas de cuatro dependencias. Copias vulnerables, trámites lentos y miedo legal a compartir datos.",
    "No son tres problemas: es un solo fallo de arquitectura. Copiar para verificar.",
  ],
};
