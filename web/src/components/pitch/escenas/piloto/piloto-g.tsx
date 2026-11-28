"use client";
/**
 * piloto-g · Años y calle (híbrida).
 *
 * Parte 1 · Probado: «>1,345» y, al lado, 1,345 marcas (una por año laboral) que se encienden con la
 * cuenta.
 * Parte 2 · Modular: una calle y seis lugares, cada dependencia con su sistema dentro. Los conectores
 * bajan uno por uno y se asientan ENCIMA de cada recinto (el sistema de abajo no cambia); mientras se
 * monta el siguiente, las que ya están siguen preguntando y recibiendo su sí. Quedan lugares: una
 * dependencia que todavía no se suma y un hueco.
 *
 * Lenguaje de `que-es-c` (recinto, expedientes, conector azul, la calle), con el conector arriba:
 * «encima» se lee literal.
 */
import { useId } from "react";
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Fuente, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CifraEstonia, Conector, DEPENDENCIAS, ESTONIA, FUENTE_ESTONIA, Punto, Renglones, SIGUIENTES, VOZ_1, VOZ_2, enCamino } from "./viabilidad";

const BEATS = [
  { dur: 1.8, hold: 4 }, // 0 · Estonia: la cifra y sus 1,345 marcas
  { dur: 4.8, hold: 5 }, // 1 · la calle: se suman una por una, encima de su sistema
] as const;

const sale = (c: Cuadro) => 1 - c.rampa(1, 0, 0.3, "lineal");

/* ---------- 1 · Probado ---------- */

const MARCA = { cols: 36, paso: 22, lado: 12, x: 1032, y: 122 };
const FILAS_LLENAS = Math.floor(ESTONIA.valor / MARCA.cols);
const RESTO = ESTONIA.valor - FILAS_LLENAS * MARCA.cols;
const ALTO_MARCAS = (FILAS_LLENAS + 1) * MARCA.paso;
const cuenta = (c: Cuadro) => c.rampa(0, 0.2, 1.8, "inOut");

function Probado() {
  const id = useId();
  const o = useValor((c) => c.rampa(0, 0, 0.5, "lineal") * sale(c));
  // las marcas se descubren de arriba abajo con la cuenta: la máscara sube lo que falta y el dibujo baja lo mismo
  const sube = useValor((c) => -(1 - cuenta(c)) * ALTO_MARCAS);
  const baja = useValor((c) => (1 - cuenta(c)) * ALTO_MARCAS);
  const pie = useValor((c) => c.rampa(0, 0.9, 1.5));
  return (
    <motion.div className="absolute inset-0" style={{ opacity: o }}>
      <p className="absolute text-[260px] leading-none font-semibold tracking-[-0.04em]" style={{ left: 96, top: 262 }}>
        <CifraEstonia progreso={cuenta} />
      </p>
      <p className="absolute text-[64px] leading-[1.08] font-medium tracking-tight" style={{ left: 104, top: 548 }}>
        años laborales
        <br />
        ahorrados al año
      </p>
      <motion.p className="absolute text-[40px] leading-none text-muted-foreground" style={{ left: 104, top: 738, opacity: pie }}>
        {ESTONIA.donde}
      </motion.p>
      <motion.div className="absolute overflow-hidden" style={{ left: MARCA.x, top: MARCA.y, width: MARCA.cols * MARCA.paso, height: ALTO_MARCAS, y: sube }}>
        <motion.svg width={MARCA.cols * MARCA.paso} height={ALTO_MARCAS} aria-hidden="true" style={{ y: baja }}>
          <defs>
            <pattern id={id} width={MARCA.paso} height={MARCA.paso} patternUnits="userSpaceOnUse">
              <rect x={(MARCA.paso - MARCA.lado) / 2} y={(MARCA.paso - MARCA.lado) / 2} width={MARCA.lado} height={MARCA.lado} rx={3} className="fill-signal" />
            </pattern>
          </defs>
          <rect width={MARCA.cols * MARCA.paso} height={FILAS_LLENAS * MARCA.paso} fill={`url(#${id})`} />
          <rect y={FILAS_LLENAS * MARCA.paso} width={RESTO * MARCA.paso} height={MARCA.paso} fill={`url(#${id})`} />
        </motion.svg>
      </motion.div>
      <Fuente esquina="abajo-derecha">{FUENTE_ESTONIA}</Fuente>
    </motion.div>
  );
}

/* ---------- 2 · Modular ---------- */

const CALLE_Y = 250;
const LUGAR = { x0: 96, paso: 293, w: 263, y: 352, h: 372 };
const CON = { w: 132, h: 116, tallo: 44 };
/** segundo del beat 1 en que baja cada conector: el primero, despacio (ahí se ve el «encima») */
const MONTA = [1.0, 2.0, 2.7, 3.4];
const BAJA = [0.8, 0.5, 0.5, 0.5];
const cx = (i: number) => LUGAR.x0 + i * LUGAR.paso + LUGAR.w / 2;
/** idas y vueltas sobre la calle mientras se monta la siguiente */
const VIAJES = [
  { de: 0, a: 1, t: 2.55 },
  { de: 0, a: 2, t: 3.25 },
] as const;

function Recinto({ i, nombre, apagado }: { i: number; nombre: string; apagado?: boolean }) {
  const entra = useValor((c) => c.rampa(1, 0.3 + i * 0.06, 0.8 + i * 0.06) * (apagado ? 0.45 : 1));
  return (
    <motion.div
      className="absolute rounded-[36px] border-[3px] border-foreground/55 bg-muted/60"
      style={{ left: LUGAR.x0 + i * LUGAR.paso, top: LUGAR.y, width: LUGAR.w, height: LUGAR.h, opacity: entra }}
    >
      <p className="absolute inset-x-4 top-[92px] flex h-[84px] items-center justify-center text-center text-[34px] leading-[1.15] font-semibold tracking-tight text-balance">{nombre}</p>
      <div className="absolute inset-x-7 bottom-7 h-[132px] rounded-[18px] border-2 border-border bg-card px-6 py-7">
        <Renglones filas={[0.8, 0.55, 0.9]} alto={10} />
      </div>
    </motion.div>
  );
}

function Monta({ i }: { i: number }) {
  const o = useValor((c) => c.rampa(1, MONTA[i], MONTA[i] + 0.25, "lineal"));
  const cae = useValor((c) => mezcla(i === 0 ? -150 : -80, 0, c.rampa(1, MONTA[i], MONTA[i] + BAJA[i])));
  return (
    <motion.div className="absolute" style={{ left: cx(i) - CON.w / 2, top: CALLE_Y, opacity: o, y: cae }}>
      <span className="absolute top-0 w-[4px] bg-signal/70" style={{ left: CON.w / 2 - 2, height: CON.tallo }} />
      <div className="absolute left-0" style={{ top: CON.tallo }}>
        <Conector ancho={CON.w} alto={CON.h} />
      </div>
    </motion.div>
  );
}

function Viaje({ de, a, t }: { de: number; a: number; t: number }) {
  const ida = (c: Cuadro) => c.rampa(1, t, t + 0.45, "inOut");
  const vuelta = (c: Cuadro) => c.rampa(1, t + 0.5, t + 0.95, "inOut");
  const xIda = useValor((c) => mezcla(cx(de), cx(a), ida(c)));
  const xVuelta = useValor((c) => mezcla(cx(a), cx(de), vuelta(c)));
  const vIda = useValor((c) => enCamino(ida(c)));
  const vVuelta = useValor((c) => enCamino(vuelta(c)));
  return (
    <>
      <Punto x={xIda} y={CALLE_Y} visible={vIda} />
      <Punto x={xVuelta} y={CALLE_Y} visible={vVuelta} tono="si" />
    </>
  );
}

function Modular() {
  const o = useValor((c) => c.rampa(1, 0.25, 0.7, "lineal"));
  const calle = useValor((c) => c.rampa(1, 0.25, 1.0, "inOut"));
  const hueco = useValor((c) => c.rampa(1, 0.6, 1.1));
  const frase = useValor((c) => c.rampa(1, 1.5, 2.1));
  const frase2 = useValor((c) => c.rampa(1, 3.9, 4.5));
  return (
    <motion.div className="absolute inset-0" style={{ opacity: o }}>
      <motion.div className="absolute h-[4px] origin-left rounded-full bg-muted-foreground/60" style={{ left: 0, top: CALLE_Y - 2, width: 1920, scaleX: calle }} />
      {DEPENDENCIAS.map((n, i) => (
        <Recinto key={n} i={i} nombre={n} />
      ))}
      <Recinto i={4} nombre={SIGUIENTES[0]} apagado />
      <motion.div
        className="absolute grid place-items-center rounded-[36px] border-[3px] border-dashed border-muted-foreground/45"
        style={{ left: LUGAR.x0 + 5 * LUGAR.paso, top: LUGAR.y, width: LUGAR.w, height: LUGAR.h, opacity: hueco }}
      >
        <span className="text-[88px] leading-none font-light text-muted-foreground/70" aria-hidden="true">
          +
        </span>
      </motion.div>
      {VIAJES.map((v) => (
        <Viaje key={v.t} {...v} />
      ))}
      {DEPENDENCIAS.map((n, i) => (
        <Monta key={n} i={i} />
      ))}
      <p className="absolute text-[76px] leading-none font-semibold tracking-[-0.03em] whitespace-nowrap" style={{ left: 96, top: 812 }}>
        <motion.span style={{ opacity: frase }}>Se conecta encima.</motion.span> <motion.span style={{ opacity: frase2 }}>Una por una.</motion.span>
      </p>
      <Rotulo texto="Esquema" />
    </motion.div>
  );
}

function PilotoG() {
  return (
    <div className="absolute inset-0 bg-background">
      <Probado />
      <Modular />
    </div>
  );
}

export const pilotoG: Escena = {
  id: "piloto-g",
  momento: "piloto",
  nombre: "Años y calle",
  tipo: "hibrida",
  beats: BEATS,
  Componente: PilotoG,
  notas: [VOZ_1, VOZ_2],
};
