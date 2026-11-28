"use client";
/**
 * solucion-k · Qué es ARCO · Del expediente sale un sí (híbrida).
 *
 * Un acercamiento al dato. A la izquierda, el expediente completo en Registro Civil; a la derecha, lo
 * que SEJUVE necesita saber. Llega la pregunta, el conector lee un solo renglón (la fecha de
 * nacimiento) y lo único que cruza es una palabra: sí, firmada. Ni la fecha sale.
 *
 * Datos de prueba: la CURP sintética de las demás escenas (`DATOS_PRUEBA`, empieza con XX) y una fecha
 * que coincide con ella (12-mar-2004: 22 años, dentro de 18–29).
 */
import { motion } from "motion/react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { DATOS_PRUEBA, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Sello } from "./comun";
import { Si, Viajero } from "./que-es";

const BEATS = [
  { dur: 1.0, hold: 3 }, // 0 · el expediente, entero, en su dueño
  { dur: 2.0, hold: 4 }, // 1 · llega la pregunta; se lee un renglón
  { dur: 1.6, hold: 6 }, // 2 · sale una palabra
] as const;

const DOC = { x: 96, y: 196, w: 700, h: 740 };
const CAMPOS = [
  { nombre: "Nombre", valor: "Persona de Prueba Uno" },
  { nombre: "CURP", valor: DATOS_PRUEBA.curp, mono: true },
  { nombre: "Fecha de nacimiento", valor: "12 de marzo de 2004" },
  { nombre: "Lugar de nacimiento", valor: "Querétaro, Qro." },
  { nombre: "Madre", valor: "Persona de Prueba Dos" },
] as const;
const LEIDO = 2;
const PASO = 122;
const Y0 = 128; // primer campo, dentro del documento
const Y_LEIDO = DOC.y + Y0 + LEIDO * PASO + 44;
const X_DER = 1010;
const CRUCE = { x0: X_DER - 40, x1: DOC.x + DOC.w + 20 };

const llega = (c: Cuadro) => c.rampa(1, 1.0, 1.7, "inOut");
const leido = (c: Cuadro) => c.rampa(1, 1.6, 1.95, "lineal");
const sale = (c: Cuadro) => c.rampa(2, 0, 0.8, "inOut");

function Campo({ i }: { i: number }) {
  const campo = CAMPOS[i];
  const o = useValor((c) => (i === LEIDO ? 1 : mezcla(1, 0.38, leido(c))));
  const marca = useValor((c) => (i === LEIDO ? leido(c) : 0));
  return (
    <motion.div className="absolute right-12 left-12" style={{ top: Y0 + i * PASO, opacity: o }}>
      {i === LEIDO && <motion.span className="absolute -inset-x-5 -top-4 -bottom-4 rounded-[14px] bg-signal/30" style={{ opacity: marca }} />}
      <p className="relative text-[28px] leading-none text-muted-foreground">{campo.nombre}</p>
      <p className={cn("relative mt-3 text-[40px] leading-none font-medium tracking-tight", "mono" in campo && "font-mono text-[36px]")}>{campo.valor}</p>
    </motion.div>
  );
}

function SolucionK() {
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  const entraY = useValor((c) => mezcla(24, 0, c.rampa(0, 0, 0.8)));
  const titulo = useValor((c) => mezcla(1, 0.38, leido(c)));
  // el expediente empieza al centro y se hace a un lado cuando llega la pregunta
  const corre = useValor((c) => mezcla(514, 0, c.rampa(1, 0, 0.8, "inOut")));
  const pregunta = useValor((c) => c.rampa(1, 0.4, 1.0));
  const preguntaX = useValor((c) => mezcla(40, 0, c.rampa(1, 0.4, 1.0)));
  const cruce = useValor((c) => c.rampa(1, 0.8, 1.2, "inOut"));
  const si = useValor((c) => c.rampa(2, 0.7, 1.0, "lineal"));
  const siEscala = useValor((c) => mezcla(0.6, 1, c.rampa(2, 0.7, 1.4)));
  const sello = useValor((c) => c.rampa(2, 1.1, 1.6));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra, x: corre, y: entraY }}>
        <p className="absolute text-[56px] leading-none font-semibold tracking-tight" style={{ left: DOC.x, top: 104 }}>
          Registro Civil
        </p>
        <article className="absolute rounded-[28px] border-[3px] border-border bg-card" style={{ left: DOC.x, top: DOC.y, width: DOC.w, height: DOC.h }}>
          <motion.p className="absolute top-11 left-12 text-[34px] leading-none text-muted-foreground" style={{ opacity: titulo }}>
            Acta de nacimiento
          </motion.p>
          {CAMPOS.map((_, i) => (
            <Campo key={i} i={i} />
          ))}
        </article>
      </motion.div>

      <motion.div className="absolute" style={{ left: X_DER, top: 104, opacity: pregunta, x: preguntaX }}>
        <p className="text-[56px] leading-none font-semibold tracking-tight">SEJUVE</p>
        <p className="mt-9 w-[760px] text-[72px] leading-[1.05] font-semibold tracking-[-0.03em] text-muted-foreground">
          ¿Tiene entre
          <br />
          18 y 29 años?
        </p>
      </motion.div>

      {/* lo único que cruza: la pregunta hacia dentro, el sí hacia fuera */}
      <motion.div className="absolute h-[4px] origin-right rounded-full bg-muted-foreground/40" style={{ left: CRUCE.x1, top: Y_LEIDO - 2, width: CRUCE.x0 - CRUCE.x1, scaleX: cruce }} />
      <Viajero x0={CRUCE.x0} x1={CRUCE.x1} y={Y_LEIDO} prog={llega} />
      <Viajero x0={CRUCE.x1} x1={CRUCE.x0} y={Y_LEIDO} prog={sale} tono="si" />
      <motion.div className="absolute flex origin-left items-center" style={{ left: X_DER, top: Y_LEIDO - 140, height: 280, opacity: si, scale: siEscala }}>
        <Si px={300} insignia={false} />
      </motion.div>
      <motion.div className="absolute" style={{ left: X_DER, top: Y_LEIDO + 170, opacity: sello }}>
        <Sello />
      </motion.div>

      <Rotulo />
    </div>
  );
}

export const solucionK: Escena = {
  id: "solucion-k",
  momento: "solucion",
  nombre: "Qué es ARCO · Del expediente sale un sí",
  tipo: "hibrida",
  beats: BEATS,
  Componente: SolucionK,
  notas: [
    "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial. Este es un expediente: está en su dependencia y ahí se queda.",
    "(clic) Cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años, no pide el documento: le hace una pregunta a la dependencia dueña del dato. ARCO lee un solo renglón…",
    "(clic) …y lo único que sale es un sí firmado. Como una terminal bancaria: el comercio no se queda con tu cuenta, recibe un aprobado. El expediente nunca sale de su dueño.",
  ],
};
