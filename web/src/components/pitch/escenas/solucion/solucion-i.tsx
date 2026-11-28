"use client";
/**
 * solucion-i · Qué es ARCO · El conector (híbrida).
 *
 * Qué se instala y dónde. Un plano: la dependencia es un recinto, dentro está su sistema con los
 * expedientes, y el conector de ARCO se monta sobre su frontera. Lee el sistema (solo lectura) y es lo
 * único que da a la calle. Entra una pregunta, sale un sí; los expedientes no cruzan.
 *
 * En el código: un nodo por dependencia (`python -m node.main <id>`) que abre la base en `mode=ro`
 * (`node/predicates.py`) y solo ejecuta predicados con nombre.
 */
import { motion } from "motion/react";
import { ArcoGlyph } from "@/components/brand/logo";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro, Escena } from "../../tipos";
import { PREGUNTA_RC } from "./comun";
import { Si, Viajero } from "./que-es";

const BEATS = [
  { dur: 1.0, hold: 3 }, //   0 · la dependencia y su sistema
  { dur: 1.4, hold: 4 }, //   1 · el conector, sobre la frontera; lee
  { dur: 2.3 }, //            2 · entra la pregunta y el conector lee (encadena)
  { dur: 1.6, hold: 6 }, //   3 · sale el sí
] as const;

const Y = 540;
const RECINTO = { x: 1010, y: 150, w: 814, h: 780 };
const CONECTOR = { x: RECINTO.x - 100, w: 200, h: 240 };
const SISTEMA = { x: 1430, y: 300, w: 330, h: 480 };
const FILAS = [0.82, 0.6, 0.9, 0.7, 0.5, 0.76];
const FILA_LEIDA = 2;
const X_SEJUVE = 96;

const entraPregunta = (c: Cuadro) => c.rampa(2, 0.9, 1.6, "inOut");
const lee = (c: Cuadro) => c.rampa(2, 1.6, 2.1, "inOut");
const saleSi = (c: Cuadro) => c.rampa(3, 0.3, 1.2, "inOut");

function Sistema() {
  const marca = useValor((c) => c.rampa(2, 2.05, 2.3, "lineal"));
  const paso = (SISTEMA.h - 96) / (FILAS.length - 1);
  return (
    <div
      className="absolute rounded-[28px] border-[3px] border-border bg-card"
      style={{
        left: SISTEMA.x,
        top: SISTEMA.y,
        width: SISTEMA.w,
        height: SISTEMA.h,
      }}
    >
      {FILAS.map((f, i) => (
        <div
          key={i}
          className="absolute right-10 left-10 h-[40px]"
          style={{ top: 28 + i * paso }}
        >
          {i === FILA_LEIDA && (
            <motion.span
              className="absolute -inset-x-4 -inset-y-2 rounded-[10px] bg-signal/35"
              style={{ opacity: marca }}
            />
          )}
          <span
            className="absolute top-[14px] left-0 h-[12px] rounded-full bg-muted-foreground/55"
            style={{ width: `${f * 100}%` }}
          />
        </div>
      ))}
    </div>
  );
}

function SolucionI() {
  const recinto = useValor((c) => c.rampa(0, 0, 0.8));
  const recintoY = useValor((c) => mezcla(24, 0, c.rampa(0, 0, 0.8)));
  const conector = useValor((c) => c.rampa(1, 0, 0.5));
  const conectorY = useValor((c) => mezcla(-60, 0, c.rampa(1, 0, 0.7)));
  const lectura = useValor((c) => c.rampa(1, 0.6, 1.2, "inOut"));
  const lecturaO = useValor((c) => c.rampa(1, 0.9, 1.4));
  const sejuve = useValor((c) => c.rampa(2, 0.4, 0.9));
  const calle = useValor((c) => c.rampa(2, 0.5, 1.0, "inOut"));
  const si = useValor((c) => c.rampa(3, 1.1, 1.3, "lineal"));
  const siEscala = useValor((c) => mezcla(0.7, 1, c.rampa(3, 1.1, 1.6)));
  // hasta que llega SEJUVE, el recinto ocupa el centro; luego se hace a un lado
  const corre = useValor((c) => mezcla(-400, 0, c.rampa(2, 0, 0.8, "inOut")));
  const x0 = X_SEJUVE + 20;
  const x1 = CONECTOR.x - 30;
  const xL0 = CONECTOR.x + CONECTOR.w + 24;
  const xL1 = SISTEMA.x - 24;
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ x: corre }}>
        {/* la dependencia: un recinto con su sistema dentro */}
        <motion.div
          className="absolute inset-0"
          style={{ opacity: recinto, y: recintoY }}
        >
          <div
            className="absolute rounded-[48px] border-[3px] border-foreground/55 bg-muted/60"
            style={{
              left: RECINTO.x,
              top: RECINTO.y,
              width: RECINTO.w,
              height: RECINTO.h,
            }}
          />
          <p
            className="absolute text-[56px] leading-none font-semibold tracking-tight"
            style={{ left: RECINTO.x + 64, top: RECINTO.y + 56 }}
          >
            Registro Civil
          </p>
          <Sistema />
          <p
            className="absolute text-center text-[34px] leading-none text-muted-foreground"
            style={{
              left: SISTEMA.x,
              width: SISTEMA.w,
              top: SISTEMA.y + SISTEMA.h + 30,
            }}
          >
            Expedientes
          </p>
        </motion.div>

        {/* la lectura: del conector al sistema, hacia dentro */}
        <motion.div
          className="absolute h-[4px] origin-left rounded-full bg-signal/70"
          style={{ left: xL0, top: Y - 2, width: xL1 - xL0, scaleX: lectura }}
        />
        <Viajero x0={xL0} x1={xL1} y={Y} prog={lee} r={12} />
        <motion.p
          className="absolute text-center text-[30px] leading-none text-muted-foreground"
          style={{
            left: xL0 - 20,
            width: xL1 - xL0 + 40,
            top: Y - 58,
            opacity: lecturaO,
          }}
        >
          solo lectura
        </motion.p>
      </motion.div>

      {/* la calle: por aquí solo pasan la pregunta y el sí */}
      <motion.div
        className="absolute h-[4px] origin-right rounded-full bg-muted-foreground/40"
        style={{ left: x0, top: Y - 2, width: x1 - x0, scaleX: calle }}
      />
      <motion.div
        className="absolute"
        style={{ left: X_SEJUVE, top: 300, opacity: sejuve }}
      >
        <p className="text-[56px] leading-none font-semibold tracking-tight">
          SEJUVE
        </p>
        <p className="mt-7 w-[640px] text-[48px] leading-[1.1] font-medium tracking-tight text-muted-foreground">
          {PREGUNTA_RC}
        </p>
      </motion.div>
      <Viajero x0={x0} x1={x1} y={Y} prog={entraPregunta} />
      <Viajero x0={x1} x1={x0} y={Y} prog={saleSi} tono="si" />
      <motion.div
        className="absolute origin-left"
        style={{ left: X_SEJUVE, top: 620, opacity: si, scale: siEscala }}
      >
        <Si px={190} />
      </motion.div>

      {/* el conector, montado sobre la frontera */}
      <motion.div
        className="absolute"
        style={{
          left: CONECTOR.x,
          top: Y - CONECTOR.h / 2,
          opacity: conector,
          x: corre,
          y: conectorY,
        }}
      >
        <div
          className="grid place-items-center rounded-[36px] bg-signal text-signal-foreground shadow-2xl shadow-black/40"
          style={{ width: CONECTOR.w, height: CONECTOR.h }}
        >
          <ArcoGlyph className="size-[124px]" aria-hidden="true" />
        </div>
        <p
          className="absolute text-[40px] leading-none font-semibold tracking-tight whitespace-nowrap"
          style={{ left: CONECTOR.w / 2 + 30, top: CONECTOR.h + 30 }}
        >
          Conector ARCO
        </p>
      </motion.div>
    </div>
  );
}

export const solucionI: Escena = {
  id: "solucion-i",
  momento: "solucion",
  nombre: "Qué es ARCO · El conector",
  tipo: "hibrida",
  beats: BEATS,
  Componente: SolucionI,
  notas: [
    "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial. Cada dependencia tiene su sistema y sus expedientes, y ahí se quedan.",
    "(clic) ARCO es un conector que se instala en cada dependencia, encima de su sistema. Solo lo lee: no copia nada ni lo cambia.",
    "(clic) Cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años, no pide documentos: le pregunta al conector de la dependencia dueña del dato…",
    "…y recibe solo un sí firmado. Como una terminal bancaria: el comercio no se queda con tu cuenta, recibe un aprobado. El expediente nunca sale de su dueño.",
  ],
};
