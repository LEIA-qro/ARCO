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
 * Luego se aleja solo lo necesario y recorre la cuadra: acompaña a SEJUVE, a CEA y a la Secretaría de
 * Finanzas mientras cada una se suma (el glifo de ARCO se asienta sobre su muro y baja a un riel común),
 * y termina en el plano de las cuatro conectadas; DIF y las filas vecinas asoman en gris.
 *
 * Todo el plano es un SVG con trazo que no escala: se ve nítido a cualquier distancia. Las letras van
 * encima, en px del lienzo, y solo cuando la cámara está quieta.
 */
import { useId, useRef } from "react";
import { motion, type MotionValue } from "motion/react";
import { useCuadro, useValor } from "../../motor/contexto";
import { clamp01, mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Fuente, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { MarcaConector } from "../conector";
import { CifraEstonia, DEPENDENCIAS, ESTONIA, FUENTE_ESTONIA, SIGUIENTES, VOZ_1, enCamino } from "./viabilidad";

const BEATS = [
  { dur: 1.8, hold: 4 }, // 0 · lejos: el país conectado y la cifra
  { dur: 4.2 }, //          1 · baja a un edificio; el conector se monta encima (encadena)
  { dur: 5.0, hold: 5 }, // 2 · recorre la cuadra: se suman una por una; plano final de las cuatro
] as const;

/* ---------- el plano (unidades del mundo) ---------- */

const ED = { w: 760, h: 640, px: 880, py: 1100 };
const COLS = 8;
const FILAS = 7;
const FILA = 3; // la cuadra de Querétaro
const Y0 = FILA * ED.py;
/** el riel corre bajo cada fila; el conector (`MarcaConector`, el mismo de `que-es-c`) va montado en el muro de abajo */
const CON = { r: 120 };
const MURO = ED.h / 2;
const CALLE = MURO + CON.r + 90;
/** radio de la esquina con que cada bajada entra al riel */
const CODO = 60;
const SIS = { w: 600, h: 240, y: -150 };
const RENGLONES = [0.82, 0.6, 0.9, 0.7];
/** orden en la cuadra: el edificio al que baja la cámara es el primero */
const CUADRA = [DEPENDENCIAS[1], DEPENDENCIAS[0], DEPENDENCIAS[2], DEPENDENCIAS[3], SIGUIENTES[0]] as const;
const CONECTADAS = 4;

/* ---------- cámara: dónde cae en pantalla el edificio (0, FILA) y a qué escala ---------- */

type Toma = { x: number; y: number; s: number };
const LEJOS: Toma = { x: 957, y: 532, s: 0.15 };
const CERCA: Toma = { x: 1180, y: 425, s: 1 };
/** la cuadra de cerca: una toma por dependencia que se suma, centrada entre ella y la anterior */
const S_PASO = 0.62;
const paso = (centro: number): Toma => ({ x: 960 - centro * S_PASO, y: 517, s: S_PASO });
const PASOS = [paso(0.5 * ED.px), paso(1.5 * ED.px), paso(2.75 * ED.px)];
/** plano final: las cuatro conectadas y el asomo de la siguiente */
const FINAL: Toma = { x: 271, y: 532, s: 0.46 };

const baja = (c: Cuadro) => c.rampa(1, 0.3, 2.0, "inOut");
/** tramos de la cámara en el beat 2: [inicio, fin] hacia cada toma */
const TRAMOS = [
  [0, 1.0],
  [1.6, 2.3],
  [2.7, 3.4],
  [3.9, 4.9],
] as const;
const tramo = (c: Cuadro, k: number) => c.rampa(2, TRAMOS[k][0], TRAMOS[k][1], "inOut");

/** mezcla dos tomas; la escala en logaritmo, para que el acercamiento se sienta parejo */
const entre = (a: Toma, b: Toma, k: number): Toma => ({ x: mezcla(a.x, b.x, k), y: mezcla(a.y, b.y, k), s: Math.exp(mezcla(Math.log(a.s), Math.log(b.s), k)) });

function camara(c: Cuadro) {
  const llega = c.rampa(0, 0, 1.8);
  let t = entre(entre({ ...LEJOS, s: LEJOS.s * 1.06 }, LEJOS, llega), CERCA, baja(c));
  PASOS.forEach((p, k) => (t = entre(t, p, tramo(c, k))));
  t = entre(t, FINAL, tramo(c, PASOS.length));
  return { s: t.s, tx: t.x, ty: t.y - Y0 * t.s };
}

/* ---------- tiempos de la parte 2 ---------- */

/** el país se apaga: aquí todavía no hay conectores */
const apaga = (c: Cuadro) => c.rampa(1, 0, 0.5, "lineal");
/** segundo del beat 2 en que se suma cada una (la primera se suma en el beat 1, de cerca) */
const MONTA_2 = [0, 1.0, 2.1, 3.2];
/** el glifo se asienta sobre el muro */
const asienta = (c: Cuadro, i: number) => (i === 0 ? c.rampa(1, 2.2, 2.9) : c.rampa(2, MONTA_2[i], MONTA_2[i] + 0.5));
/** lee hacia dentro: del conector al sistema */
const lee = (c: Cuadro, i: number) => (i === 0 ? c.rampa(1, 2.9, 3.4, "inOut") : c.rampa(2, MONTA_2[i] + 0.5, MONTA_2[i] + 0.85, "inOut"));
/** baja al riel */
const tiende = (c: Cuadro, i: number) => (i === 0 ? c.rampa(1, 2.9, 3.3, "inOut") : c.rampa(2, MONTA_2[i] + 0.5, MONTA_2[i] + 0.8, "inOut"));
/** hasta dónde llega el riel de la cuadra (x del mundo): sale del primer codo y alcanza el de cada una que se suma */
const rielHasta = (c: Cuadro) => {
  let x = mezcla(CODO, 780, c.rampa(1, 3.2, 3.8, "inOut"));
  for (let i = 1; i < CONECTADAS; i++) x = mezcla(x, i * ED.px - CODO, c.rampa(2, MONTA_2[i] + 0.4, MONTA_2[i] + 0.8, "inOut"));
  return x;
};
const VIAJES = [
  { de: 1, a: 0, t: 1.75 },
  { de: 1, a: 2, t: 2.85 },
] as const;

const TRAZO = { vectorEffect: "non-scaling-stroke" } as const;

function Edificio({ i, j, renglones }: { i: number; j: number; renglones?: MotionValue<number> }) {
  const x = i * ED.px;
  const y = j * ED.py;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-ED.w / 2} y={-ED.h / 2} width={ED.w} height={ED.h} rx={56} className="fill-muted/60 stroke-foreground/55" strokeWidth={3} style={TRAZO} />
      <rect x={-SIS.w / 2} y={SIS.y} width={SIS.w} height={SIS.h} rx={30} className="fill-card stroke-border" strokeWidth={2.5} style={TRAZO} />
      {renglones && (
        <motion.g style={{ opacity: renglones }}>
          {RENGLONES.map((f, k) => (
            <rect key={k} x={-SIS.w / 2 + 50} y={SIS.y + 38 + k * 50} width={(SIS.w - 100) * f} height={14} rx={7} className="fill-muted-foreground/55" />
          ))}
        </motion.g>
      )}
    </g>
  );
}

/** el conector del país (parte 1): el círculo azul sobre el muro y su bajada al riel */
function ConectorPais({ i, j }: { i: number; j: number }) {
  return (
    <g transform={`translate(${i * ED.px} ${j * ED.py})`}>
      <path d={`M0 ${MURO + CON.r}V${CALLE}`} className="stroke-signal" strokeWidth={2.5} style={TRAZO} />
      <circle cy={MURO} r={CON.r} className="fill-signal" />
    </g>
  );
}

/**
 * Un conector de la cuadra: el glifo de ARCO en su círculo azul sube desde el riel y se asienta sobre
 * el muro; después lee hacia dentro (hasta el sistema, que no cambia) y baja al riel con su propio codo.
 */
function ConectorCuadra({ i }: { i: number }) {
  const id = useId();
  const pieza = useRef<SVGGElement>(null);
  const lectura = useRef<SVGPathElement>(null);
  const recorte = useRef<SVGRectElement>(null);
  const x = i * ED.px;
  // el primero dobla hacia las que vienen; las demás, hacia el riel que ya existe
  const lado = i === 0 ? 1 : -1;
  const yArriba = MURO - CON.r;
  const yAbajo = MURO + CON.r;
  useCuadro((c) => {
    const k = asienta(c, i);
    pieza.current?.setAttribute("transform", `translate(0 ${(mezcla(150, 0, k)).toFixed(1)}) scale(${mezcla(0.6, 1, k).toFixed(4)})`);
    lectura.current?.setAttribute("d", `M0 ${yArriba}V${mezcla(yArriba, SIS.y + SIS.h, lee(c, i)).toFixed(1)}`);
    recorte.current?.setAttribute("height", (tiende(c, i) * (CALLE - yAbajo + 12)).toFixed(1));
  });
  const o = useValor((c) => (i === 0 ? c.rampa(1, 2.2, 2.45, "lineal") : c.rampa(2, MONTA_2[i], MONTA_2[i] + 0.2, "lineal")));
  const lecturaO = useValor((c) => (lee(c, i) > 0 ? 1 : 0));
  return (
    <g transform={`translate(${x} ${Y0})`}>
      <defs>
        <clipPath id={id}>
          <rect ref={recorte} x={-CODO - 12} y={yAbajo - 6} width={2 * CODO + 24} height={0} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <path d={`M0 ${yAbajo - 6}V${CALLE - CODO}Q0 ${CALLE} ${lado * CODO} ${CALLE}`} className="fill-none stroke-signal" strokeWidth={4} strokeLinecap="round" style={TRAZO} />
      </g>
      <motion.path ref={lectura} className="stroke-signal" strokeWidth={4} strokeLinecap="round" style={{ ...TRAZO, opacity: lecturaO }} />
      <motion.g style={{ opacity: o }}>
        <g transform={`translate(0 ${MURO})`}>
          <g ref={pieza}>
            <MarcaConector r={CON.r} />
          </g>
        </g>
      </motion.g>
    </g>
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
      <motion.circle cy={Y0 + CALLE} r={26} className="fill-signal stroke-background" strokeWidth={4} style={{ ...TRAZO, x: xIda, opacity: vIda }} />
      <motion.circle cy={Y0 + CALLE} r={26} className="fill-ok stroke-background" strokeWidth={4} style={{ ...TRAZO, x: xVuelta, opacity: vVuelta }} />
    </>
  );
}

const CELDAS = Array.from({ length: COLS * FILAS }, (_, k) => ({ i: k % COLS, j: Math.floor(k / COLS) }));
const esCuadra = (i: number, j: number) => j === FILA && i < CONECTADAS;
const X_FIN = (COLS + 2) * ED.px;

function Plano() {
  const capa = useRef<SVGGElement>(null);
  const riel = useRef<SVGPathElement>(null);
  const ultimo = useRef("");
  useCuadro((c) => {
    const { s, tx, ty } = camara(c);
    const tr = `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(5)})`;
    if (tr !== ultimo.current) {
      ultimo.current = tr;
      capa.current?.setAttribute("transform", tr);
    }
    riel.current?.setAttribute("d", `M${CODO} ${Y0 + CALLE}H${rielHasta(c).toFixed(1)}`);
  });
  const entra = useValor((c) => c.rampa(0, 0, 0.8, "lineal"));
  const pais = useValor((c) => 1 - apaga(c));
  // los que todavía no se suman quedan en segundo plano
  const resto = useValor((c) => mezcla(1, 0.42, apaga(c)));
  // de lejos todos los edificios son iguales; los expedientes se distinguen al acercarse
  const detalle = useValor(apaga);
  const rielO = useValor((c) => (tiende(c, 0) >= 1 ? 1 : 0));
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
        <motion.path ref={riel} className="stroke-signal" strokeWidth={4} strokeLinecap="round" style={{ ...TRAZO, opacity: rielO }} />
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
/** de cerca el edificio ocupa 800–1560 × 105–745; el conector, 625–865; el riel, 955 */
const cercaO = (c: Cuadro) => c.rampa(1, 1.9, 2.4, "lineal") * (1 - c.rampa(2, 0, 0.25, "lineal"));
const NOMBRE = { ancho: 380, alto: 100, aire: 22 };

/** el nombre de cada edificio, encima de él; sigue a la cámara y se apaga si el edificio se sale del cuadro */
function Nombre({ i }: { i: number }) {
  const x = useValor((c) => {
    const { s, tx } = camara(c);
    return tx + i * ED.px * s - NOMBRE.ancho / 2;
  });
  const y = useValor((c) => {
    const { s, ty } = camara(c);
    return ty + (Y0 - MURO) * s - NOMBRE.alto - NOMBRE.aire;
  });
  const o = useValor((c) => {
    const { s, tx } = camara(c);
    const centro = tx + i * ED.px * s;
    const dentro = clamp01((ZONA.ancho - ZONA.margen - 60 - centro) / 120) * clamp01((centro - ZONA.margen - 60) / 120);
    return c.rampa(2, 0.6, 1.0) * dentro * (i < CONECTADAS ? 1 : 0.5);
  });
  return (
    <motion.p
      className="absolute top-0 left-0 flex items-end justify-center text-center text-[42px] leading-[1.1] font-semibold tracking-tight text-balance"
      style={{ width: NOMBRE.ancho, height: NOMBRE.alto, x, y, opacity: o }}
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
  const borde = useValor((c) => Math.max(1 - baja(c), tramo(c, 0)));
  return (
    <div className="absolute inset-0 bg-background">
      <Plano />
      {/* el plano sigue más allá del cuadro: se pierde arriba y abajo */}
      <motion.div className="absolute inset-x-0 top-0 h-[150px] bg-gradient-to-b from-background to-transparent" aria-hidden="true" style={{ opacity: borde }} />
      <motion.div className="absolute inset-x-0 bottom-0 h-[150px] bg-gradient-to-t from-background via-background/70 to-transparent" aria-hidden="true" style={{ opacity: borde }} />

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
      <motion.p className="absolute text-[56px] leading-none font-semibold tracking-tight" style={{ left: 880, top: 157, opacity: cerca }}>
        {CUADRA[0]}
      </motion.p>
      <motion.p className="absolute text-[30px] leading-none whitespace-nowrap text-muted-foreground" style={{ left: 1208, top: 555, opacity: soloLectura }}>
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
