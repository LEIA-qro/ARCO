"use client";
/**
 * piloto-j · La retícula (híbrida).
 *
 * Parte 1 · Probado: la cifra de X-Road y, al lado, una retícula de casillas: cada una es una
 * institución con su sistema y su conector puesto. Un país con todas encendidas.
 * Parte 2 · Modular: la misma retícula, aquí: los conectores se apagan y la vista se acerca a doce
 * casillas, que ahora llevan nombre. Los conectores caen sobre el borde de arriba de cada casilla, una
 * por una (SEJUVE, Registro Civil, CEA, Secretaría de Finanzas); el sistema de dentro no cambia. Las
 * demás esperan en gris.
 *
 * Las casillas se dibujan a su tamaño grande y la parte 1 las muestra a un cuarto: al acercarse
 * quedan nítidas.
 */
import { motion } from "motion/react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Fuente, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CifraEstonia, Conector, DEPENDENCIAS, ESTONIA, FUENTE_ESTONIA, Renglones, SIGUIENTES, VOZ_1, VOZ_2 } from "./viabilidad";

const BEATS = [
  { dur: 1.8, hold: 4 }, // 0 · la cifra y el país encendido
  { dur: 5.0, hold: 5 }, // 1 · se apaga, se acerca a doce casillas y se encienden una por una
] as const;

const CASILLA = { w: 408, h: 230, px: 440, py: 280, x0: 96, y0: 150 };
const COLS = 8;
const FILAS = 10;
const BLOQUE = { cols: 4, filas: 3 };
const CON = { w: 104, h: 80, derecha: 36 };
/** parte 1: la retícula a un cuarto, a la derecha de la cifra */
const LEJOS = { s: 0.25, x: 944, y: 212 };

const NOMBRES = [...DEPENDENCIAS, ...SIGUIENTES, "La siguiente"];
const MONTA = [2.2, 2.9, 3.6, 4.3];

const cuenta = (c: Cuadro) => c.rampa(0, 0.2, 1.8, "inOut");
const apaga = (c: Cuadro) => c.rampa(1, 0, 0.5, "lineal");
const acerca = (c: Cuadro) => c.rampa(1, 0.3, 1.7, "inOut");

const ALTO = FILAS * CASILLA.py;
const ANCHO = COLS * CASILLA.px;
const CELDAS = Array.from({ length: COLS * FILAS }, (_, k) => ({ i: k % COLS, j: Math.floor(k / COLS) }));
const enBloque = (i: number, j: number) => i < BLOQUE.cols && j < BLOQUE.filas;

function Casilla({ i, j, children }: { i: number; j: number; children?: React.ReactNode }) {
  return (
    <div className="absolute rounded-[28px] border-[4px] border-foreground/45 bg-muted/60" style={{ left: i * CASILLA.px, top: j * CASILLA.py, width: CASILLA.w, height: CASILLA.h }}>
      {children}
      <div className="absolute inset-x-8 bottom-7 h-[58px]">
        <Renglones filas={[0.8, 0.5, 0.9]} alto={9} />
      </div>
    </div>
  );
}

function Nombrada({ k }: { k: number }) {
  const conecta = k < MONTA.length;
  const nombre = useValor((c) => c.rampa(1, 1.6 + k * 0.03, 2.1 + k * 0.03));
  // las que todavía no se suman pasan a segundo plano
  const tinta = useValor((c) => (conecta ? 1 : mezcla(1, 0.4, apaga(c))));
  return (
    <motion.div className="absolute inset-0" style={{ opacity: tinta }}>
      <Casilla i={k % BLOQUE.cols} j={Math.floor(k / BLOQUE.cols)}>
        <motion.p className={cn("absolute top-7 left-8 text-[40px] leading-[1.1] font-semibold tracking-tight", conecta ? "right-[150px]" : "right-8")} style={{ opacity: nombre }}>
          {NOMBRES[k]}
        </motion.p>
      </Casilla>
    </motion.div>
  );
}

function Monta({ k }: { k: number }) {
  const o = useValor((c) => c.rampa(1, MONTA[k], MONTA[k] + 0.2, "lineal"));
  const cae = useValor((c) => mezcla(-90, 0, c.rampa(1, MONTA[k], MONTA[k] + 0.5)));
  return (
    <motion.div className="absolute" style={{ left: k * CASILLA.px + CASILLA.w - CON.w - CON.derecha, top: -CON.h / 2, opacity: o, y: cae }}>
      <Conector ancho={CON.w} alto={CON.h} />
    </motion.div>
  );
}

function Reticula() {
  const escala = useValor((c) => Math.exp(mezcla(Math.log(LEJOS.s), 0, acerca(c))));
  const x = useValor((c) => mezcla(LEJOS.x, CASILLA.x0, acerca(c)));
  const y = useValor((c) => mezcla(LEJOS.y, CASILLA.y0, acerca(c)));
  const entra = useValor((c) => c.rampa(0, 0, 0.6, "lineal"));
  const fuera = useValor((c) => 1 - c.rampa(1, 0.3, 1.1, "lineal"));
  const pais = useValor((c) => 1 - apaga(c));
  // los conectores del país se encienden de arriba abajo con la cuenta
  const sube = useValor((c) => -(1 - cuenta(c)) * ALTO);
  const baja = useValor((c) => (1 - cuenta(c)) * ALTO);
  return (
    <motion.div className="absolute top-0 left-0 origin-top-left" style={{ x, y, scale: escala, opacity: entra }}>
      <motion.div style={{ opacity: fuera }}>{CELDAS.map(({ i, j }) => !enBloque(i, j) && <Casilla key={`${i}-${j}`} i={i} j={j} />)}</motion.div>
      {NOMBRES.map((_, k) => (
        <Nombrada key={k} k={k} />
      ))}
      <motion.div className="absolute overflow-hidden" style={{ left: 0, top: -CON.h, width: ANCHO, height: ALTO, opacity: pais, y: sube }}>
        <motion.div className="absolute inset-0" style={{ y: baja }}>
          {CELDAS.map(({ i, j }) => (
            <span
              key={`${i}-${j}`}
              className="absolute rounded-[16px] bg-signal"
              style={{ left: i * CASILLA.px + CASILLA.w - CON.w - CON.derecha, top: j * CASILLA.py + CON.h / 2, width: CON.w, height: CON.h }}
            />
          ))}
        </motion.div>
      </motion.div>
      {MONTA.map((_, k) => (
        <Monta key={k} k={k} />
      ))}
    </motion.div>
  );
}

function PilotoJ() {
  const cifra = useValor((c) => c.rampa(0, 0, 0.5, "lineal") * (1 - c.rampa(1, 0, 0.35, "lineal")));
  const pie = useValor((c) => c.rampa(0, 0.9, 1.5));
  const esquema = useValor((c) => c.rampa(1, 1.5, 2.0, "lineal"));
  return (
    <div className="absolute inset-0 bg-background">
      <Reticula />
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
        <Fuente esquina="abajo-derecha">{FUENTE_ESTONIA}</Fuente>
      </motion.div>
      <motion.div className="absolute inset-0" style={{ opacity: esquema }}>
        <Rotulo texto="Esquema" />
      </motion.div>
    </div>
  );
}

export const pilotoJ: Escena = {
  id: "piloto-j",
  momento: "piloto",
  nombre: "La retícula",
  tipo: "hibrida",
  beats: BEATS,
  Componente: PilotoJ,
  notas: [VOZ_1, VOZ_2],
};
