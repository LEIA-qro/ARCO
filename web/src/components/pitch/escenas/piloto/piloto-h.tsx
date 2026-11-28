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
 * Luego un solo movimiento abre el plano a la fila y la cámara se queda quieta: SEJUVE, CEA y la
 * Secretaría de Finanzas se suman una tras otra (el glifo de ARCO se asienta sobre su muro y baja a un
 * riel común); DIF y las filas vecinas asoman en gris.
 *
 * Cada recinto de la fila lleva el glifo de su dependencia (lucide-react) y, detrás, un fondo de
 * renglones propio (`./dependencias`): tenue hasta que se conecta.
 *
 * Todo el plano es un SVG con trazo que no escala: se ve nítido a cualquier distancia. Las letras van
 * encima, en px del lienzo, y siguen a la cámara.
 */
import { useId, useRef } from "react";
import { motion, type MotionValue } from "motion/react";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Fuente, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { MarcaConector } from "../conector";
import { DEPENDENCIA, fondoDe } from "./dependencias";
import { CifraEstonia, DEPENDENCIAS, ESTONIA, FUENTE_ESTONIA, SIGUIENTES, enCamino } from "./viabilidad";

const BEATS = [
  { dur: 1.8, hold: 3 }, //   0 · lejos: el país conectado y la cifra
  { dur: 3.8 }, //            1 · baja a un edificio; el conector se monta encima (encadena)
  { dur: 2.8, hold: 3.6 }, // 2 · un solo movimiento a la fila; se suman una tras otra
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
/** el glifo de la dependencia, al centro del recinto; detrás, su fondo de renglones */
const GLIFO = { lado: 300, y: -40 };
const FONDO = { x: -300, y: -196, w: 600, h: 420 };
/** orden en la cuadra: el edificio al que baja la cámara es el primero */
const CUADRA = [DEPENDENCIAS[1], DEPENDENCIAS[0], DEPENDENCIAS[2], DEPENDENCIAS[3], SIGUIENTES[0], SIGUIENTES[1]] as const;
/** con nombre en pantalla: las cuatro que se suman y la siguiente, en gris */
const CON_NOMBRE = 5;
const CONECTADAS = 4;

/* ---------- cámara: dónde cae en pantalla el edificio (0, FILA) y a qué escala ---------- */

type Toma = { x: number; y: number; s: number };
const LEJOS: Toma = { x: 957, y: 532, s: 0.15 };
const CERCA: Toma = { x: 1180, y: 425, s: 1 };
/** el único plano de la fila: las cuatro que se suman, y DIF y el borde de la siguiente en gris */
const FILA_CAM: Toma = { x: 263, y: 540, s: 0.44 };

const baja = (c: Cuadro) => c.rampa(1, 0.2, 1.6, "inOut");
/** un solo movimiento, de Registro Civil a la fila; después la cámara no se mueve */
const abre = (c: Cuadro) => c.rampa(2, 0, 1.0, "inOut");

/** mezcla dos tomas; la escala en logaritmo, para que el acercamiento se sienta parejo */
const entre = (a: Toma, b: Toma, k: number): Toma => ({ x: mezcla(a.x, b.x, k), y: mezcla(a.y, b.y, k), s: Math.exp(mezcla(Math.log(a.s), Math.log(b.s), k)) });

function camara(c: Cuadro) {
  const llega = c.rampa(0, 0, 1.8);
  const t = entre(entre(entre({ ...LEJOS, s: LEJOS.s * 1.06 }, LEJOS, llega), CERCA, baja(c)), FILA_CAM, abre(c));
  return { s: t.s, tx: t.x, ty: t.y - Y0 * t.s };
}

/* ---------- tiempos de la parte 2 ---------- */

/** el país se apaga: aquí todavía no hay conectores */
const apaga = (c: Cuadro) => c.rampa(1, 0, 0.5, "lineal");
/** segundo del beat 2 en que se suma cada una (la primera se suma en el beat 1, de cerca): una cada medio segundo */
const MONTA_2 = [0, 0.9, 1.4, 1.9];
/** el glifo del conector se asienta sobre el muro */
const asienta = (c: Cuadro, i: number) => (i === 0 ? c.rampa(1, 1.7, 2.3) : c.rampa(2, MONTA_2[i], MONTA_2[i] + 0.4));
/** lee hacia dentro: del conector al sistema */
const lee = (c: Cuadro, i: number) => (i === 0 ? c.rampa(1, 2.3, 2.7, "inOut") : c.rampa(2, MONTA_2[i] + 0.35, MONTA_2[i] + 0.6, "inOut"));
/** baja al riel */
const tiende = (c: Cuadro, i: number) => (i === 0 ? c.rampa(1, 2.3, 2.7, "inOut") : c.rampa(2, MONTA_2[i] + 0.35, MONTA_2[i] + 0.6, "inOut"));
/** x del riel donde lo toca la bajada de cada una: las de los extremos entran con codo; las de en medio, a escuadra */
const toca = (i: number) => (i === 0 ? CODO : i === CONECTADAS - 1 ? i * ED.px - CODO : i * ED.px);
/** hasta dónde llega el riel de la cuadra (x del mundo): sale del primer codo y alcanza a cada una que se suma */
const rielHasta = (c: Cuadro) => {
  let x = mezcla(toca(0), 780, c.rampa(1, 2.6, 3.1, "inOut"));
  for (let i = 1; i < CONECTADAS; i++) x = mezcla(x, toca(i), c.rampa(2, MONTA_2[i] + 0.25, MONTA_2[i] + 0.6, "inOut"));
  return x;
};
/**
 * Puntos que viajan por el riel entre dependencias ya conectadas (pregunta y respuesta). Apagado el
 * 2026-11-28: la bolita se sentía rara. Para volver a verla: `[{ de: 1, a: 0, t: 1.5 }]`.
 */
const VIAJES: readonly { de: number; a: number; t: number }[] = [];

const TRAZO = { vectorEffect: "non-scaling-stroke" } as const;

const NADA: readonly never[] = [];

/**
 * Un recinto. Con `id` lleva su fondo de renglones (propio de ese id) y, si es una dependencia con
 * nombre, su glifo: tenue mientras no se conecta, claro cuando `encendido` sube.
 */
function Edificio({ i, j, id, velo, detalle, encendido }: { i: number; j: number; id?: string; velo?: string; detalle?: MotionValue<number>; encendido?: MotionValue<number> }) {
  const dep = id ? DEPENDENCIA[id] : undefined;
  const fondo = id ? fondoDe(id, FONDO, dep?.forma) : NADA;
  const glifo = { x: -GLIFO.lado / 2, y: GLIFO.y - GLIFO.lado / 2, width: GLIFO.lado, height: GLIFO.lado, strokeWidth: 1.6, "aria-hidden": true } as const;
  return (
    <g transform={`translate(${i * ED.px} ${j * ED.py})`}>
      <rect x={-ED.w / 2} y={-ED.h / 2} width={ED.w} height={ED.h} rx={56} className="fill-muted/60 stroke-foreground/55" strokeWidth={3} style={TRAZO} />
      {id && (
        <motion.g style={{ opacity: detalle }}>
          {/* el fondo se desvanece hacia el centro: el glifo queda limpio */}
          <g mask={dep && velo ? `url(#${velo})` : undefined}>
            {fondo.map((r, k) => (
              <rect key={k} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.h / 2} className="fill-muted-foreground/25" />
            ))}
          </g>
          {dep && <dep.Glifo {...glifo} className="text-muted-foreground/60" />}
          {dep && encendido && (
            <motion.g style={{ opacity: encendido }}>
              <dep.Glifo {...glifo} className="text-foreground" />
            </motion.g>
          )}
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
 * el muro; después lee hacia dentro (hacia el sistema, que no cambia) y baja al riel.
 */
function ConectorCuadra({ i }: { i: number }) {
  const id = useId();
  const pieza = useRef<SVGGElement>(null);
  const lectura = useRef<SVGPathElement>(null);
  const recorte = useRef<SVGRectElement>(null);
  const x = i * ED.px;
  const yArriba = MURO - CON.r;
  const yAbajo = MURO + CON.r;
  // las de los extremos entran al riel con un codo (la primera hacia las que vienen, la última hacia las que ya
  // están); las de en medio bajan a escuadra: una sola línea horizontal y una bajada por conector
  const bajada =
    i > 0 && i < CONECTADAS - 1 ? `M0 ${yAbajo - 6}V${CALLE}` : `M0 ${yAbajo - 6}V${CALLE - CODO}Q0 ${CALLE} ${(i === 0 ? 1 : -1) * CODO} ${CALLE}`;
  useCuadro((c) => {
    const k = asienta(c, i);
    pieza.current?.setAttribute("transform", `translate(0 ${(mezcla(150, 0, k)).toFixed(1)}) scale(${mezcla(0.6, 1, k).toFixed(4)})`);
    lectura.current?.setAttribute("d", `M0 ${yArriba}V${mezcla(yArriba, GLIFO.y + GLIFO.lado / 2 + 24, lee(c, i)).toFixed(1)}`);
    recorte.current?.setAttribute("height", (tiende(c, i) * (CALLE - yAbajo + 8)).toFixed(1));
  });
  const o = useValor((c) => (i === 0 ? c.rampa(1, 1.7, 1.95, "lineal") : c.rampa(2, MONTA_2[i], MONTA_2[i] + 0.15, "lineal")));
  const lecturaO = useValor((c) => (lee(c, i) > 0 ? 1 : 0));
  return (
    <g transform={`translate(${x} ${Y0})`}>
      <defs>
        <clipPath id={id}>
          <rect ref={recorte} x={-CODO - 12} y={yAbajo - 6} width={2 * CODO + 24} height={0} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id})`}>
        <path d={bajada} className="fill-none stroke-signal" strokeWidth={4} style={TRAZO} />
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
/** qué recintos llevan fondo: la fila (con nombre y glifo) y las dos vecinas que asoman */
const idDe = (i: number, j: number) => (j === FILA && i < CUADRA.length ? CUADRA[i] : Math.abs(j - FILA) === 1 && i < CUADRA.length ? `vecina-${i}-${j}` : undefined);
const X_FIN = (COLS + 2) * ED.px;

function Plano() {
  const velo = useId();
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
    riel.current?.setAttribute("d", `M${toca(0)} ${Y0 + CALLE}H${rielHasta(c).toFixed(1)}`);
  });
  const entra = useValor((c) => c.rampa(0, 0, 0.8, "lineal"));
  const pais = useValor((c) => 1 - apaga(c));
  // los que todavía no se suman quedan en segundo plano
  const resto = useValor((c) => mezcla(1, 0.42, apaga(c)));
  // de lejos todos los edificios son iguales; los expedientes se distinguen al acercarse
  const detalle = useValor(apaga);
  const rielO = useValor((c) => (tiende(c, 0) >= 1 ? 1 : 0));
  const e0 = useValor((c) => asienta(c, 0));
  const e1 = useValor((c) => asienta(c, 1));
  const e2 = useValor((c) => asienta(c, 2));
  const e3 = useValor((c) => asienta(c, 3));
  const encendidos = [e0, e1, e2, e3];
  return (
    <motion.svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080" aria-hidden="true" style={{ opacity: entra }}>
      <defs>
        {/* en coordenadas de cada recinto: transparente sobre el glifo, opaco hacia los muros */}
        <radialGradient id={`${velo}g`} gradientUnits="userSpaceOnUse" cx={0} cy={GLIFO.y} r={330}>
          <stop offset="0.42" stopColor="#000" />
          <stop offset="0.9" stopColor="#fff" />
        </radialGradient>
        <mask id={velo} maskUnits="userSpaceOnUse" x={-ED.w / 2} y={-ED.h / 2} width={ED.w} height={ED.h}>
          <rect x={-ED.w / 2} y={-ED.h / 2} width={ED.w} height={ED.h} fill={`url(#${velo}g)`} />
        </mask>
      </defs>
      <g ref={capa}>
        <motion.g style={{ opacity: pais }}>
          {Array.from({ length: FILAS }, (_, j) => (
            <path key={j} d={`M${-ED.w / 2} ${j * ED.py + CALLE}H${X_FIN}`} className="stroke-muted-foreground/45" strokeWidth={3} strokeLinecap="round" style={TRAZO} />
          ))}
        </motion.g>
        <motion.g style={{ opacity: resto }}>{CELDAS.map(({ i, j }) => !esCuadra(i, j) && <Edificio key={`${i}-${j}`} i={i} j={j} id={idDe(i, j)} velo={velo} detalle={detalle} />)}</motion.g>
        {encendidos.map((e, i) => (
          <Edificio key={i} i={i} j={FILA} id={CUADRA[i]} velo={velo} detalle={detalle} encendido={e} />
        ))}
        <motion.g style={{ opacity: pais }}>
          {CELDAS.map(({ i, j }) => (
            <ConectorPais key={`${i}-${j}`} i={i} j={j} />
          ))}
        </motion.g>
        <motion.path ref={riel} className="stroke-signal" strokeWidth={4} style={{ ...TRAZO, opacity: rielO }} />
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
const cercaO = (c: Cuadro) => c.rampa(1, 1.4, 1.9, "lineal") * (1 - c.rampa(2, 0, 0.25, "lineal"));
const NOMBRE = { ancho: 380, alto: 100, aire: 22 };

/** el nombre de cada edificio, encima de él; sigue a la cámara */
function Nombre({ i }: { i: number }) {
  const x = useValor((c) => {
    const { s, tx } = camara(c);
    return tx + i * ED.px * s - NOMBRE.ancho / 2;
  });
  const y = useValor((c) => {
    const { s, ty } = camara(c);
    return ty + (Y0 - MURO) * s - NOMBRE.alto - NOMBRE.aire;
  });
  const o = useValor((c) => c.rampa(2, 0.6, 1.0) * (i < CONECTADAS ? 1 : 0.5));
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
  const frase = useValor((c) => c.rampa(1, 1.9, 2.5) * (1 - c.rampa(2, 0, 0.25, "lineal")));
  const fraseY = useValor((c) => mezcla(28, 0, c.rampa(1, 1.9, 2.5)));
  const esquema = useValor((c) => c.rampa(1, 0.4, 0.9, "lineal"));
  // de cerca el edificio cabe entero: no hay borde que desvanecer
  const borde = useValor((c) => Math.max(1 - baja(c), abre(c)));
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
      <motion.p className="absolute text-[104px] leading-[1.02] font-semibold tracking-[-0.03em]" style={{ left: 96, top: 396, opacity: frase, y: fraseY }}>
        Se conecta
        <br />
        encima
      </motion.p>

      {/* parte 2, la cuadra */}
      {CUADRA.slice(0, CON_NOMBRE).map((n, i) => (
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
  notas: ["Y es viable: ya opera en Estonia…", "(clic) …corre sobre los sistemas actuales…", "…y es modular. (clic: vuelve el contador)"],
};
