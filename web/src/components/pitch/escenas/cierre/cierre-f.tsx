"use client";
/**
 * cierre-f · Logo como escudo (datos), en su versión honesta.
 *
 * La idea original (los dígitos rebotan en el logo) dice que ARCO detiene ataques, y es falso: ARCO no
 * baja los intentos, quita lo que se puede robar. Aquí los dígitos del contador SÍ llegan: caen sobre
 * el servidor de SEJUVE, entran y no encuentran nada. Adentro, quieto, «0 documentos». Luego el sello
 * crece desde ese 0 y la lluvia se detiene: el estado del Q&A es quieto.
 *
 * La lluvia es una función pura de `c.t` (fase y carril fijos por gota): mismo `?t=`, mismo cuadro.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Contador, Fuente } from "../../piezas";
import type { Escena } from "../../tipos";
import { FUENTE_FORTINET, FuenteMarino, PieContador, SelloFinal, TASA, segundosPitch } from "./comun";

const BEATS = [
  { dur: 1.0, hold: 1 }, //   0 · el contador arriba y el servidor de SEJUVE con 0 documentos
  { dur: 2.4, hold: 2 }, //   1 · los intentos llegan y no encuentran nada
  { dur: 1.6, hold: 4 }, //   2 · sello
] as const;

const CAJA = { x: 610, y: 540, w: 700, h: 380 } as const;
const CAE = { y0: 330, y1: CAJA.y + 60 } as const;
const GOTAS = 18;
const PERIODO = 1.3; // s que tarda una gota en caer

/** pseudoaleatorio fijo por índice */
const fija = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function Gota({ i }: { i: number }) {
  // carriles parejos en orden barajado, para que la lluvia no se amontone
  const carril = CAJA.x + 60 + (((i * 7) % GOTAS) * (CAJA.w - 140)) / (GOTAS - 1);
  const fase = fija(i, 2);
  const digito = String(Math.floor(fija(i, 3) * 10));
  const avance = (t: number) => {
    const u = t / PERIODO + fase;
    return u - Math.floor(u);
  };
  const y = useValor((c) => mezcla(CAE.y0, CAE.y1, avance(c.t)));
  const o = useValor((c) => {
    const lluvia = c.rampa(1, 0, 0.5, "lineal") * (1 - c.rampa(2, 0, 0.4, "lineal"));
    if (lluvia <= 0 || c.reducido) return 0;
    const a = avance(c.t);
    // aparece arriba y se apaga al entrar al servidor: no encuentra nada
    return lluvia * Math.min(1, a / 0.15) * (1 - Math.max(0, (a - 0.7) / 0.3));
  });
  return (
    <motion.span className="absolute top-0 text-[40px] leading-none font-medium text-muted-foreground tabular-nums" style={{ left: carril, y, opacity: o }} aria-hidden="true">
      {digito}
    </motion.span>
  );
}

function CierreF() {
  const o = useValor((c) => c.rampa(0, 0, 0.8));
  const caja = useValor((c) => c.rampa(0, 0.2, 1.0));
  const cajaY = useValor((c) => mezcla(30, 0, c.rampa(0, 0.2, 1.0)));
  const fuente = useValor((c) => c.rampa(0, 0.3, 0.9) * (1 - c.rampa(2, 0, 0.3, "lineal")));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[110px] flex flex-col items-center" style={{ opacity: o }}>
        <Contador tasa={TASA} desde={segundosPitch} className="text-[112px] leading-none font-semibold tracking-[-0.03em]" />
        <p className="mt-4 text-[40px] leading-none text-muted-foreground">intentos de ciberataque en México</p>
      </motion.div>

      {Array.from({ length: GOTAS }, (_, i) => (
        <Gota key={i} i={i} />
      ))}

      <motion.div
        className="absolute flex flex-col items-center justify-center rounded-[32px] border-[3px] border-border bg-card"
        style={{ left: CAJA.x, top: CAJA.y, width: CAJA.w, height: CAJA.h, opacity: caja, y: cajaY }}
      >
        <p className="absolute top-8 left-10 text-[36px] leading-none text-muted-foreground">Servidor de SEJUVE</p>
        <p className="mt-12 text-[180px] leading-none font-semibold tracking-[-0.04em]">0</p>
        <p className="mt-4 text-[44px] leading-none">documentos</p>
      </motion.div>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE_FORTINET}</Fuente>
      </motion.div>

      <SelloFinal beat={2} desde={{ x: CAJA.x + CAJA.w / 2, y: CAJA.y + CAJA.h / 2 }} pie={<PieContador />} fuente={<FuenteMarino>{FUENTE_FORTINET}</FuenteMarino>} />
    </div>
  );
}

export const cierreF: Escena = {
  id: "cierre-f",
  momento: "cierre",
  nombre: "Logo como escudo",
  tipo: "datos",
  beats: BEATS,
  Componente: CierreF,
  notas: [
    "En los tres minutos de este pitch ocurrieron más de un millón y medio de intentos de ciberataque en México.",
    "Con ARCO, si intentan robar las copias de los queretanos… no van a encontrar documentos que robar.",
    "ARCO: verificar sin copiar. Somos Overfitters.",
  ],
};
