"use client";
/**
 * solucion-g · Qué es ARCO · Copiar o verificar (híbrida).
 *
 * Dos dependencias y un expediente. Primero lo de hoy: el expediente se copia y las copias se juntan en
 * quien preguntó. Luego ARCO: las copias se van, el expediente no se mueve, sale una pregunta y vuelve
 * un sí firmado. Arriba, dos palabras: «Copiar» se tacha y queda «Verificar».
 *
 * La idea viene del contraste de la landing 5 (`cs/landing-5`, inicio/contraste.tsx), sin su retícula
 * ni sus cantidades: aquí no hay cifras.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro, Escena } from "../../tipos";
import { Hoja, Si, Viajero } from "./que-es";

const BEATS = [
  { dur: 1.0, hold: 2.5 }, // 0 · dos dependencias y un expediente
  { dur: 3.0, hold: 2.5 }, // 1 · copiar: las copias viajan y se juntan
  { dur: 1.2, hold: 1.5 }, // 2 · las copias se van; «Verificar»
  { dur: 1.4 }, //            3 · sale la pregunta (encadena)
  { dur: 1.4, hold: 5 }, //   4 · vuelve el sí
] as const;

const X_A = 440; // SEJUVE
const X_B = 1500; // Registro Civil
const Y = 500;
const ANCHO = 220;
const ALTO = Math.round(ANCHO * 1.3);
const N = 5;
const TRAMO = { x0: 790, x1: X_B - ANCHO / 2 - 40 };

const seVan = (c: Cuadro) => c.rampa(2, 0, 0.8, "in");
const ida = (c: Cuadro) => c.rampa(3, 0.3, 1.3, "inOut");
const vuelta = (c: Cuadro) => c.rampa(4, 0, 0.9, "inOut");

function Copia({ i }: { i: number }) {
  const t0 = 0.1 + i * 0.5;
  const viaje = (c: Cuadro) => c.rampa(1, t0, t0 + 0.9, "inOut");
  // se apilan en abanico, cada una un poco más a la derecha y abajo
  const dx = (i - (N - 1) / 2) * 46;
  const dy = (i - (N - 1) / 2) * 18;
  const x = useValor((c) => mezcla(X_B, X_A + dx, viaje(c)));
  const y = useValor((c) => mezcla(Y, Y + dy, viaje(c)) - 90 * Math.sin(Math.PI * viaje(c)) + 50 * seVan(c));
  const o = useValor((c) => c.rampa(1, t0, t0 + 0.15, "lineal") * (1 - seVan(c)));
  const giro = useValor((c) => (i - (N - 1) / 2) * 3 * viaje(c));
  return (
    <motion.div className="absolute" style={{ left: -ANCHO / 2, top: -ALTO / 2, x, y, opacity: o, rotate: giro }}>
      <Hoja ancho={ANCHO} tono="copia" />
    </motion.div>
  );
}

function Palabras() {
  const entra = useValor((c) => c.rampa(0, 0, 0.7));
  const copiar = useValor((c) => mezcla(1, 0.35, c.rampa(2, 0, 0.6, "inOut")));
  const tacha = useValor((c) => c.rampa(2, 0, 0.6, "inOut"));
  const verificar = useValor((c) => c.rampa(2, 0.4, 1.1));
  const verificarX = useValor((c) => mezcla(-24, 0, c.rampa(2, 0.4, 1.1)));
  return (
    <motion.p className="absolute flex items-baseline gap-12 text-[104px] leading-none font-semibold tracking-[-0.03em]" style={{ left: 96, top: 104, opacity: entra }}>
      <motion.span className="relative" style={{ opacity: copiar }}>
        Copiar
        <motion.span className="absolute top-[56%] right-0 left-0 h-[8px] origin-left rounded-full bg-foreground" style={{ scaleX: tacha }} />
      </motion.span>
      <motion.span style={{ opacity: verificar, x: verificarX }}>Verificar</motion.span>
    </motion.p>
  );
}

function SolucionG() {
  const entra = useValor((c) => c.rampa(0, 0.2, 1.0));
  const entraY = useValor((c) => mezcla(24, 0, c.rampa(0, 0.2, 1.0)));
  const pregunta = useValor((c) => c.rampa(3, 0, 0.5));
  const preguntaY = useValor((c) => mezcla(20, 0, c.rampa(3, 0, 0.5)));
  const tramo = useValor((c) => c.rampa(3, 0.1, 0.7, "inOut"));
  const marca = useValor((c) => c.rampa(3, 1.2, 1.4, "lineal"));
  const si = useValor((c) => c.rampa(4, 0.8, 1.1, "lineal"));
  const siEscala = useValor((c) => mezcla(0.7, 1, c.rampa(4, 0.8, 1.4)));
  return (
    <div className="absolute inset-0 bg-background">
      <Palabras />

      <motion.div className="absolute inset-0" style={{ opacity: entra, y: entraY }}>
        {[
          { x: X_A, nombre: "SEJUVE" },
          { x: X_B, nombre: "Registro Civil" },
        ].map((d) => (
          <p key={d.nombre} className="absolute w-[640px] text-center text-[56px] leading-none font-semibold tracking-tight" style={{ left: d.x - 320, top: 860 }}>
            {d.nombre}
          </p>
        ))}
        {/* el expediente: no se mueve en toda la escena */}
        <div className="absolute" style={{ left: X_B - ANCHO / 2, top: Y - ALTO / 2 }}>
          <Hoja ancho={ANCHO} />
          <motion.span className="absolute rounded-[6px] bg-signal/45" style={{ left: 24, top: 114, width: 172, height: 30, opacity: marca }} />
        </div>
      </motion.div>

      {Array.from({ length: N }, (_, i) => (
        <Copia key={i} i={i} />
      ))}

      {/* con ARCO: la pregunta sale y el sí vuelve por el mismo tramo */}
      <motion.p className="absolute w-[560px] text-center text-[60px] leading-[1.08] font-semibold tracking-tight" style={{ left: X_A - 280, top: 330, opacity: pregunta, y: preguntaY }}>
        ¿Tiene entre
        <br />
        18 y 29 años?
      </motion.p>
      <motion.div className="absolute h-[4px] origin-left rounded-full bg-muted-foreground/40" style={{ left: TRAMO.x0, top: Y - 2, width: TRAMO.x1 - TRAMO.x0, scaleX: tramo }} />
      <Viajero x0={TRAMO.x0} x1={TRAMO.x1} y={Y} prog={ida} />
      <Viajero x0={TRAMO.x1} x1={TRAMO.x0} y={Y} prog={vuelta} tono="si" />
      <motion.div className="absolute flex w-[560px] justify-center" style={{ left: X_A - 280, top: 540, opacity: si, scale: siEscala }}>
        <Si px={200} />
      </motion.div>
    </div>
  );
}

export const solucionG: Escena = {
  id: "solucion-g",
  momento: "solucion",
  nombre: "Qué es ARCO · Copiar o verificar",
  tipo: "hibrida",
  beats: BEATS,
  Componente: SolucionG,
  notas: [
    "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial.",
    "Hoy, para verificar un dato, una dependencia le pide el documento a la otra y se queda con la copia. Una por trámite.",
    "(clic) Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años, no pide documentos:",
    "consulta a la dependencia dueña del dato…",
    "…y recibe solo un sí firmado. El expediente nunca sale de su dueño. Es lo que hace una terminal bancaria: el comercio no se queda con tu cuenta, solo recibe un aprobado.",
  ],
};
