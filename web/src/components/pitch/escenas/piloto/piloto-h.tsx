"use client";
/**
 * piloto-h · El mismo plano (híbrida).
 *
 * Un solo plano visto a tres distancias: manzanas de edificios (dependencias), cada una con su sistema
 * dentro, y calles por donde solo pasan preguntas y respuestas.
 *
 * Parte 1 · Probado (lejos): un país entero ya conectado: todos los edificios con su conector y todas
 * las calles tendidas. A la izquierda, la cifra de X-Road.
 * Parte 2 · Modular: el mismo plano, aquí, todavía sin conectar. La cámara baja a un edificio
 * (Registro Civil): el conector se monta sobre su muro, lee el sistema que ya estaba y abre la calle.
 * Luego se aleja a la cuadra: SEJUVE, CEA y la Secretaría de Finanzas se suman una por una mientras
 * las primeras ya se preguntan; el resto de los edificios espera su turno.
 *
 * Todo el plano es un SVG con trazo que no escala: se ve nítido a cualquier distancia. Las letras van
 * encima, en px del lienzo, y solo cuando la cámara está quieta.
 */
import { useRef } from "react";
import { motion, type MotionValue } from "motion/react";
import { ArcoGlyph } from "@/components/brand/logo";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Fuente, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CifraEstonia, DEPENDENCIAS, ESTONIA, FUENTE_ESTONIA, SIGUIENTES, VOZ_1, enCamino } from "./viabilidad";

const BEATS = [
  { dur: 1.8, hold: 4 }, // 0 · lejos: el país conectado y la cifra
  { dur: 4.2 }, //          1 · baja a un edificio; el conector se monta encima (encadena)
  { dur: 4.4, hold: 5 }, // 2 · se aleja a la cuadra: se suman una por una
] as const;

/* ---------- el plano (unidades del mundo) ---------- */

const ED = { w: 760, h: 640, px: 880, py: 1100 };
const COLS = 8;
const FILAS = 7;
const FILA = 3; // la cuadra de Querétaro
const Y0 = FILA * ED.py;
/** la calle corre bajo cada fila; el conector va montado en el muro de abajo */
const CALLE = ED.h / 2 + 110;
const CON = { w: 200, h: 170 };
const SIS = { w: 600, h: 300 };
/** orden en la cuadra: el edificio al que baja la cámara es el primero */
const CUADRA = [DEPENDENCIAS[1], DEPENDENCIAS[0], DEPENDENCIAS[2], DEPENDENCIAS[3], SIGUIENTES[0]] as const;
const CONECTADAS = 4;

/* ---------- cámara: dónde cae en pantalla el edificio (0, FILA) y a qué escala ---------- */

const LEJOS = { x: 957, y: 532, s: 0.15 };
const CERCA = { x: 1180, y: 500, s: 1 };
const CUADRA_CAM = { x: 291, y: 570, s: 0.38 };

const baja = (c: Cuadro) => c.rampa(1, 0.3, 2.0, "inOut");
const aleja = (c: Cuadro) => c.rampa(2, 0, 1.4, "inOut");

function camara(c: Cuadro) {
  const llega = c.rampa(0, 0, 1.8);
  const a = baja(c);
  const b = aleja(c);
  // la escala se mezcla en logaritmo: el acercamiento se siente parejo
  const ls = mezcla(mezcla(Math.log(LEJOS.s * 1.06), Math.log(LEJOS.s), llega), Math.log(CERCA.s), a);
  const s = Math.exp(mezcla(ls, Math.log(CUADRA_CAM.s), b));
  const x = mezcla(mezcla(LEJOS.x, CERCA.x, a), CUADRA_CAM.x, b);
  const y = mezcla(mezcla(LEJOS.y, CERCA.y, a), CUADRA_CAM.y, b);
  return { s, tx: x, ty: y - Y0 * s };
}

/* ---------- tiempos de la parte 2 ---------- */

/** el país se apaga: aquí todavía no hay conectores */
const apaga = (c: Cuadro) => c.rampa(1, 0, 0.5, "lineal");
/** conector i de la cuadra: el primero en el beat 1 (de cerca), los demás en el 2 */
const MONTA_2 = [0, 1.6, 2.4, 3.2];
const monta = (c: Cuadro, i: number, d = 0.5) => (i === 0 ? c.rampa(1, 2.2, 2.2 + d + 0.2) : c.rampa(2, MONTA_2[i], MONTA_2[i] + d));
const lee = (c: Cuadro) => c.rampa(1, 2.9, 3.4, "inOut");
/** hasta dónde llega la calle de la cuadra (x del mundo) */
const calleHasta = (c: Cuadro) => {
  let x = mezcla(0, 780, c.rampa(1, 3.0, 3.7, "inOut"));
  for (let i = 1; i < CONECTADAS; i++) x = mezcla(x, i * ED.px, c.rampa(2, MONTA_2[i] + 0.2, MONTA_2[i] + 0.6, "inOut"));
  return x;
};
const VIAJES = [
  { de: 1, a: 0, t: 2.2 },
  { de: 1, a: 2, t: 3.1 },
] as const;

const TRAZO = { vectorEffect: "non-scaling-stroke" } as const;

function Edificio({ i, j, renglones }: { i: number; j: number; renglones?: MotionValue<number> }) {
  const x = i * ED.px;
  const y = j * ED.py;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-ED.w / 2} y={-ED.h / 2} width={ED.w} height={ED.h} rx={56} className="fill-muted/60 stroke-foreground/55" strokeWidth={3} style={TRAZO} />
      <rect x={-SIS.w / 2} y={-SIS.h / 2} width={SIS.w} height={SIS.h} rx={30} className="fill-card stroke-border" strokeWidth={2.5} style={TRAZO} />
      {renglones && (
        <motion.g style={{ opacity: renglones }}>
          {[0.82, 0.6, 0.9, 0.7].map((f, k) => (
            <rect key={k} x={-SIS.w / 2 + 50} y={-103 + k * 64} width={(SIS.w - 100) * f} height={14} rx={7} className="fill-muted-foreground/55" />
          ))}
        </motion.g>
      )}
    </g>
  );
}

/** el conector del país (parte 1): la pieza azul y su tallo a la calle */
function ConectorPais({ i, j }: { i: number; j: number }) {
  return (
    <g transform={`translate(${i * ED.px} ${j * ED.py})`}>
      <path d={`M0 ${ED.h / 2 + CON.h / 2}V${CALLE}`} className="stroke-signal/70" strokeWidth={3} style={TRAZO} />
      <rect x={-CON.w / 2} y={ED.h / 2 - CON.h / 2} width={CON.w} height={CON.h} rx={34} className="fill-signal" />
    </g>
  );
}

/** un conector de la cuadra: entra desde la calle y se asienta sobre el muro */
function ConectorCuadra({ i }: { i: number }) {
  const o = useValor((c) => (i === 0 ? c.rampa(1, 2.2, 2.45, "lineal") : c.rampa(2, MONTA_2[i], MONTA_2[i] + 0.2, "lineal")));
  const y = useValor((c) => mezcla(150, 0, monta(c, i)));
  const lado = 100;
  return (
    <motion.g style={{ opacity: o, y }}>
      <g transform={`translate(${i * ED.px} ${Y0})`}>
        <path d={`M0 ${ED.h / 2 + CON.h / 2}V${CALLE}`} className="stroke-signal/70" strokeWidth={3} style={TRAZO} />
        {i > 0 && <path d={`M0 ${ED.h / 2 - CON.h / 2}V${SIS.h / 2}`} className="stroke-signal/80" strokeWidth={4} strokeLinecap="round" style={TRAZO} />}
        <rect x={-CON.w / 2} y={ED.h / 2 - CON.h / 2} width={CON.w} height={CON.h} rx={34} className="fill-signal" />
        <ArcoGlyph x={-lado / 2} y={ED.h / 2 - lado / 2} width={lado} height={lado} className="text-signal-foreground" aria-hidden="true" />
      </g>
    </motion.g>
  );
}

function Viaje({ de, a, t }: { de: number; a: number; t: number }) {
  const ida = (c: Cuadro) => c.rampa(2, t, t + 0.45, "inOut");
  const vuelta = (c: Cuadro) => c.rampa(2, t + 0.5, t + 0.95, "inOut");
  const xIda = useValor((c) => mezcla(de, a, ida(c)) * ED.px);
  const xVuelta = useValor((c) => mezcla(a, de, vuelta(c)) * ED.px);
  const vIda = useValor((c) => enCamino(ida(c)));
  const vVuelta = useValor((c) => enCamino(vuelta(c)));
  return (
    <>
      <motion.circle cy={Y0 + CALLE} r={30} className="fill-signal" style={{ x: xIda, opacity: vIda }} />
      <motion.circle cy={Y0 + CALLE} r={30} className="fill-ok" style={{ x: xVuelta, opacity: vVuelta }} />
    </>
  );
}

const CELDAS = Array.from({ length: COLS * FILAS }, (_, k) => ({ i: k % COLS, j: Math.floor(k / COLS) }));
const esCuadra = (i: number, j: number) => j === FILA && i < CONECTADAS;
const X_FIN = (COLS + 2) * ED.px;

function Plano() {
  const capa = useRef<SVGGElement>(null);
  const calle = useRef<SVGPathElement>(null);
  const lectura = useRef<SVGPathElement>(null);
  const ultimo = useRef("");
  useCuadro((c) => {
    const { s, tx, ty } = camara(c);
    const tr = `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)})`;
    if (tr !== ultimo.current) {
      ultimo.current = tr;
      capa.current?.setAttribute("transform", tr);
    }
    calle.current?.setAttribute("d", `M0 ${Y0 + CALLE}H${calleHasta(c).toFixed(1)}`);
    lectura.current?.setAttribute("d", `M0 ${Y0 + ED.h / 2 - CON.h / 2}V${mezcla(Y0 + ED.h / 2 - CON.h / 2, Y0 + SIS.h / 2, lee(c)).toFixed(1)}`);
  });
  const entra = useValor((c) => c.rampa(0, 0, 0.8, "lineal"));
  const pais = useValor((c) => 1 - apaga(c));
  // los que todavía no se suman quedan en segundo plano
  const resto = useValor((c) => mezcla(1, 0.42, apaga(c)));
  // de lejos todos los edificios son iguales; los expedientes se distinguen al acercarse
  const detalle = useValor(apaga);
  const calleO = useValor((c) => (c.rampa(1, 3.0, 3.05, "lineal") > 0 ? 1 : 0));
  const lecturaO = useValor((c) => (lee(c) > 0 ? 1 : 0));
  return (
    <motion.svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080" aria-hidden="true" style={{ opacity: entra }}>
      <g ref={capa}>
        <motion.g style={{ opacity: pais }}>
          {Array.from({ length: FILAS }, (_, j) => (
            <path key={j} d={`M${-ED.w / 2} ${j * ED.py + CALLE}H${X_FIN}`} className="stroke-muted-foreground/45" strokeWidth={3} strokeLinecap="round" style={TRAZO} />
          ))}
        </motion.g>
        <motion.g style={{ opacity: resto }}>{CELDAS.map(({ i, j }) => !esCuadra(i, j) && <Edificio key={`${i}-${j}`} i={i} j={j} />)}</motion.g>
        {CELDAS.map(({ i, j }) => esCuadra(i, j) && <Edificio key={`${i}-${j}`} i={i} j={j} renglones={detalle} />)}
        <motion.g style={{ opacity: pais }}>
          {CELDAS.map(({ i, j }) => (
            <ConectorPais key={`${i}-${j}`} i={i} j={j} />
          ))}
        </motion.g>
        <motion.path ref={calle} className="stroke-muted-foreground/60" strokeWidth={4} strokeLinecap="round" style={{ ...TRAZO, opacity: calleO }} />
        <motion.path ref={lectura} className="stroke-signal/80" strokeWidth={4} strokeLinecap="round" style={{ ...TRAZO, opacity: lecturaO }} />
        {VIAJES.map((v) => (
          <Viaje key={v.t} {...v} />
        ))}
        {Array.from({ length: CONECTADAS }, (_, i) => (
          <ConectorCuadra key={i} i={i} />
        ))}
      </g>
    </motion.svg>
  );
}

/* ---------- letras, en px del lienzo ---------- */

const cuenta = (c: Cuadro) => c.rampa(0, 0.2, 1.8, "inOut");
/** de cerca: el edificio ocupa 800–1560 × 180–820 */
const cercaO = (c: Cuadro) => c.rampa(1, 1.9, 2.4, "lineal") * (1 - c.rampa(2, 0, 0.25, "lineal"));
const xCuadra = (i: number) => CUADRA_CAM.x + i * ED.px * CUADRA_CAM.s;

function Nombre({ i }: { i: number }) {
  const o = useValor((c) => c.rampa(2, 1.15 + i * 0.05, 1.6 + i * 0.05) * (i < CONECTADAS ? 1 : 0.5));
  const ancho = 320;
  return (
    <motion.p
      className="absolute flex h-[90px] items-end justify-center text-center text-[34px] leading-[1.12] font-semibold tracking-tight text-balance"
      style={{ left: xCuadra(i) - ancho / 2, width: ancho, top: CUADRA_CAM.y - (ED.h / 2) * CUADRA_CAM.s - 112, opacity: o }}
    >
      {CUADRA[i]}
    </motion.p>
  );
}

function PilotoH() {
  const cifra = useValor((c) => c.rampa(0, 0, 0.5, "lineal") * (1 - c.rampa(1, 0, 0.35, "lineal")));
  const pie = useValor((c) => c.rampa(0, 0.9, 1.5));
  const cerca = useValor(cercaO);
  const frase = useValor((c) => c.rampa(1, 2.5, 3.1) * (1 - c.rampa(2, 0, 0.25, "lineal")));
  const fraseY = useValor((c) => mezcla(28, 0, c.rampa(1, 2.5, 3.1)));
  const soloLectura = useValor((c) => c.rampa(1, 3.2, 3.7) * (1 - c.rampa(2, 0, 0.25, "lineal")));
  const esquema = useValor((c) => c.rampa(1, 0.4, 0.9, "lineal"));
  // de cerca el edificio cabe entero: no hay borde que desvanecer
  const borde = useValor((c) => Math.max(1 - baja(c), aleja(c)));
  return (
    <div className="absolute inset-0 bg-background">
      <Plano />
      {/* el plano sigue más allá del cuadro: se pierde arriba y abajo */}
      <motion.div className="absolute inset-x-0 top-0 h-[200px] bg-gradient-to-b from-background to-transparent" aria-hidden="true" style={{ opacity: borde }} />
      <motion.div className="absolute inset-x-0 bottom-0 h-[240px] bg-gradient-to-t from-background via-background/80 to-transparent" aria-hidden="true" style={{ opacity: borde }} />

      {/* parte 1: la cifra, a la izquierda del país */}
      <motion.div className="absolute inset-0" style={{ opacity: cifra }}>
        <p className="absolute text-[220px] leading-none font-semibold tracking-[-0.04em]" style={{ left: 96, top: 300 }}>
          <CifraEstonia progreso={cuenta} />
        </p>
        <p className="absolute text-[58px] leading-[1.08] font-medium tracking-tight" style={{ left: 102, top: 544 }}>
          años laborales
          <br />
          ahorrados al año
        </p>
        <motion.p className="absolute text-[40px] leading-none text-muted-foreground" style={{ left: 102, top: 716, opacity: pie }}>
          {ESTONIA.donde}
        </motion.p>
        <Fuente>{FUENTE_ESTONIA}</Fuente>
      </motion.div>

      {/* parte 2, de cerca */}
      <motion.p className="absolute text-[56px] leading-none font-semibold tracking-tight" style={{ left: 880, top: 232, opacity: cerca }}>
        {CUADRA[0]}
      </motion.p>
      <motion.p className="absolute text-[30px] leading-none whitespace-nowrap text-muted-foreground" style={{ left: 1206, top: 678, opacity: soloLectura }}>
        solo lectura
      </motion.p>
      <motion.p className="absolute text-[104px] leading-[1.02] font-semibold tracking-[-0.03em]" style={{ left: 96, top: 396, opacity: frase, y: fraseY }}>
        Se conecta
        <br />
        encima
      </motion.p>

      {/* parte 2, la cuadra */}
      {CUADRA.map((n, i) => (
        <Nombre key={n} i={i} />
      ))}

      <motion.div className="absolute inset-0" style={{ opacity: esquema }}>
        <Rotulo texto="Esquema" />
      </motion.div>
    </div>
  );
}

export const pilotoH: Escena = {
  id: "piloto-h",
  momento: "piloto",
  nombre: "El mismo plano",
  tipo: "hibrida",
  beats: BEATS,
  Componente: PilotoH,
  notas: [
    VOZ_1,
    "(clic) no reemplaza los sistemas que el estado ya usa, se conecta encima de ellos;",
    "…y es modular, permitiendo que cualquier institución se sume. (clic: vuelve el contador)",
  ],
};
