"use client";
/**
 * piloto-i · Cifra y cuenta (datos). La tipográfica.
 *
 * Parte 1: sin cifra (se quitó la de un caso extranjero el 28-nov; la escena está archivada).
 * Parte 2 · Modular: la cuenta de aquí: una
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
import { Conector, DEPENDENCIAS, SIGUIENTES, VOZ_1, VOZ_2 } from "./viabilidad";

const BEATS = [
  { dur: 1.6, hold: 4 }, // 0 · (sin cifra: archivada)
  { dur: 4.6, hold: 5 }, // 1 · la cifra a la esquina; la lista se conecta una por una
] as const;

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
      <motion.div className="absolute inset-0" style={{ opacity: lista }}>
        <Cuenta />
        {NOMBRES.map((n, i) => (
          <Fila key={n} nombre={n} i={i} />
        ))}
        <Rotulo texto="Ejemplo" />
      </motion.div>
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
