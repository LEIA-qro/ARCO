"use client";
/**
 * piloto-i · Cifra y cuenta (datos). La tipográfica.
 *
 * Parte 1 · Probado: la cifra sola, enorme; sus signos suben uno por uno. Debajo, qué mide y dónde.
 * Parte 2 · Modular: la cifra se encoge a la esquina y deja el lugar a otra cuenta, la de aquí: una
 * lista de dependencias, cada una sobre su renglón (el sistema que ya tiene). El conector cae encima
 * del renglón de una, luego de otra, y la cuenta de «dependencias conectadas» sube con cada una. Las
 * que siguen esperan en gris, con su renglón intacto.
 */
import { useRef } from "react";
import { motion } from "motion/react";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Fuente, Rotulo, formatoCifra } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Conector, DEPENDENCIAS, ESTONIA, FUENTE_ESTONIA, SIGUIENTES, VOZ_1, VOZ_2 } from "./viabilidad";

const BEATS = [
  { dur: 1.6, hold: 4 }, // 0 · la cifra, signo por signo
  { dur: 4.6, hold: 5 }, // 1 · la cifra a la esquina; la lista se conecta una por una
] as const;

/* ---------- la cifra ---------- */

const SIGNOS = [">", ...formatoCifra(ESTONIA.valor)];
const CIFRA = { x: 96, y: 150, px: 400, chica: 0.2, yChica: 62 };
const encoge = (c: Cuadro) => c.rampa(1, 0, 0.9, "inOut");

function Signo({ s, i }: { s: string; i: number }) {
  const y = useValor((c) => mezcla(CIFRA.px * 1.2, 0, c.rampa(0, 0.1 + i * 0.12, 0.8 + i * 0.12)));
  return (
    <span className="inline-block overflow-hidden align-top" aria-hidden="true">
      <motion.span className={i === 0 ? "mr-[0.06em] inline-block font-normal text-muted-foreground" : "inline-block"} style={{ y }}>
        {s}
      </motion.span>
    </span>
  );
}

function Cifra() {
  const escala = useValor((c) => mezcla(1, CIFRA.chica, encoge(c)));
  const y = useValor((c) => mezcla(0, CIFRA.yChica - CIFRA.y, encoge(c)));
  const grande = useValor((c) => c.rampa(0, 0.9, 1.4) * (1 - c.rampa(1, 0, 0.3, "lineal")));
  const grandeY = useValor((c) => mezcla(24, 0, c.rampa(0, 0.9, 1.4)));
  const donde = useValor((c) => c.rampa(0, 1.1, 1.6) * (1 - c.rampa(1, 0, 0.3, "lineal")));
  const chica = useValor((c) => c.rampa(1, 0.7, 1.2));
  return (
    <>
      <motion.p
        className="absolute origin-top-left leading-[1.12] font-semibold tracking-[-0.04em] whitespace-nowrap tabular-nums"
        style={{ left: CIFRA.x, top: CIFRA.y, fontSize: CIFRA.px, scale: escala, y }}
      >
        <span className="sr-only">más de {formatoCifra(ESTONIA.valor)}</span>
        {SIGNOS.map((s, i) => (
          <Signo key={i} s={s} i={i} />
        ))}
      </motion.p>
      <motion.p className="absolute text-[72px] leading-none font-medium tracking-tight whitespace-nowrap" style={{ left: 108, top: 640, opacity: grande, y: grandeY }}>
        {ESTONIA.unidad}
      </motion.p>
      <motion.p className="absolute text-[40px] leading-none text-muted-foreground" style={{ left: 108, top: 760, opacity: donde }}>
        {ESTONIA.donde}
      </motion.p>
      <motion.p className="absolute text-[30px] leading-none whitespace-nowrap text-muted-foreground" style={{ left: 392, top: 108, opacity: chica }}>
        {ESTONIA.unidad} · {ESTONIA.donde}
      </motion.p>
    </>
  );
}

/* ---------- la lista ---------- */

const LISTA = { x: 840, y: 236, w: 984, paso: 100 };
const NOMBRES = [...DEPENDENCIAS, SIGUIENTES[0], SIGUIENTES[1], SIGUIENTES[2]];
const MONTA = [1.5, 2.2, 2.9, 3.6];
const CAE = 0.45;
const CON = { w: 80, h: 66 };

function Fila({ nombre, i }: { nombre: string; i: number }) {
  const conecta = i < MONTA.length;
  const entra = useValor((c) => c.rampa(1, 0.5 + i * 0.07, 1.0 + i * 0.07));
  // el nombre espera en gris y se enciende cuando su conector se asienta
  const tinta = useValor((c) => (conecta ? mezcla(0.4, 1, c.rampa(1, MONTA[i] + CAE - 0.15, MONTA[i] + CAE + 0.15, "lineal")) : 0.4));
  const o = useValor((c) => (conecta ? c.rampa(1, MONTA[i], MONTA[i] + 0.2, "lineal") : 0));
  const cae = useValor((c) => (conecta ? mezcla(-64, 0, c.rampa(1, MONTA[i], MONTA[i] + CAE)) : 0));
  return (
    <motion.div className="absolute" style={{ left: LISTA.x, top: LISTA.y + i * LISTA.paso, width: LISTA.w, height: LISTA.paso, opacity: entra }}>
      <motion.p className="absolute top-[22px] left-0 text-[52px] leading-none font-semibold tracking-tight whitespace-nowrap" style={{ opacity: tinta }}>
        {nombre}
      </motion.p>
      <span className="absolute inset-x-0 bottom-0 h-[6px] rounded-full bg-muted-foreground/45" />
      {conecta && (
        <motion.div className="absolute right-6" style={{ bottom: 6, opacity: o, y: cae }}>
          <Conector ancho={CON.w} alto={CON.h} />
        </motion.div>
      )}
    </motion.div>
  );
}

function Cuenta() {
  const ref = useRef<HTMLSpanElement>(null);
  const ultimo = useRef("");
  useCuadro((c) => {
    const n = String(MONTA.filter((t) => c.rampa(1, t + CAE - 0.05, t + CAE, "lineal") >= 1).length);
    if (n !== ultimo.current && ref.current) {
      ultimo.current = n;
      ref.current.textContent = n;
    }
  });
  const o = useValor((c) => c.rampa(1, 0.7, 1.2));
  return (
    <motion.div className="absolute" style={{ left: 96, top: 300, opacity: o }}>
      <p className="text-[420px] leading-[0.9] font-semibold tracking-[-0.04em] tabular-nums">
        <span ref={ref}>0</span>
      </p>
      <p className="mt-8 ml-3 text-[56px] leading-[1.08] font-medium tracking-tight">
        dependencias
        <br />
        conectadas
      </p>
    </motion.div>
  );
}

function PilotoI() {
  const lista = useValor((c) => c.rampa(1, 0.4, 0.6, "lineal"));
  return (
    <div className="absolute inset-0 bg-background">
      <Cifra />
      <motion.div className="absolute inset-0" style={{ opacity: lista }}>
        <Cuenta />
        {NOMBRES.map((n, i) => (
          <Fila key={n} nombre={n} i={i} />
        ))}
        <Rotulo texto="Ejemplo" />
      </motion.div>
      <Fuente esquina="abajo-derecha">{FUENTE_ESTONIA}</Fuente>
    </div>
  );
}

export const pilotoI: Escena = {
  id: "piloto-i",
  momento: "piloto",
  nombre: "Cifra y cuenta",
  tipo: "datos",
  beats: BEATS,
  Componente: PilotoI,
  notas: [VOZ_1, VOZ_2],
};
