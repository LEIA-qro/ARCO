"use client";
/**
 * problema-a · 12.6 y tres que son uno (datos). La recomendada.
 *
 * Una idea por beat: el 12.6 con «1.er lugar nacional» (con un decimal fijo: nunca «13»); un sobre
 * pasa y deja la misma hoja en cuatro carpetas sin nombre; entran tres frases, una por una; con
 * «no son tres problemas» las tres se juntan en una sola: «Copiar para verificar.»
 *
 * Las carpetas no llevan nombre de dependencia a propósito: no sabemos quién guarda qué.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Cifra, Fuente } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CIFRA, Carpeta, FrenteCarpeta, FUENTE_ENCIG, Hoja, Sobre } from "./comun";

const BEATS = [
  { dur: 1.7, hold: 3 }, //   0 · 12.6 y 1.er lugar nacional
  { dur: 2.8, hold: 3 }, //   1 · el sobre deja la misma hoja en cuatro carpetas
  { dur: 2.6, hold: 1.5 }, // 2 · tres frases, una por una
  { dur: 1.6, hold: 3 }, //   3 · se juntan: copiar para verificar
] as const;

const FRASES = ["Copias vulnerables", "Trámites lentos", "Miedo legal"] as const;
/** las tres frases entran a estos segundos del beat 2 (al ritmo de la voz) */
const ENTRA = [0, 0.8, 1.6] as const;
const FRASE_Y = [330, 470, 610] as const;

const CX = ZONA.ancho / 2;
const CARPETAS = [-3, -1, 1, 3].map((k) => CX + k * 235);
const CARPETA_Y = 560; // borde de arriba de las carpetas
const SOBRE_Y = 300;
/** el sobre cruza de izquierda a derecha; deja una hoja al pasar sobre cada carpeta */
const SOBRE_X0 = ZONA.margen - 260;
const SOBRE_X1 = ZONA.ancho - ZONA.margen + 60;
const CRUCE: [number, number] = [0.1, 2.5];
const sobreX = (c: Cuadro) => mezcla(SOBRE_X0, SOBRE_X1, c.rampa(1, CRUCE[0], CRUCE[1], "lineal"));
/** segundo del beat 1 en que el sobre pasa sobre la carpeta i */
const pasoDe = (i: number) => CRUCE[0] + ((CARPETAS[i] - SOBRE_X0) / (SOBRE_X1 - SOBRE_X0)) * (CRUCE[1] - CRUCE[0]);

const fuera = (c: Cuadro) => c.rampa(2, 0, 0.5, "lineal");

function Copia({ i }: { i: number }) {
  const t0 = pasoDe(i) - 0.05;
  const cae = (c: Cuadro) => c.rampa(1, t0, t0 + 0.55, "in");
  const y = useValor((c) => mezcla(SOBRE_Y - 20, CARPETA_Y - 50, cae(c)));
  const o = useValor((c) => (c.en(1) >= t0 ? 1 : 0) * (1 - fuera(c)));
  return (
    <motion.div className="absolute" style={{ left: CARPETAS[i] - 48, top: 0, y, opacity: o }}>
      <Hoja ancho={96} />
    </motion.div>
  );
}

function ProblemaA() {
  // beat 0: la cifra; en el beat 1 sube y se achica para dejarle el cuadro al sobre
  const cifraO = useValor((c) => c.rampa(0, 0, 0.6) * (1 - c.rampa(1, 0, 0.45, "lineal")));
  const cifraY = useValor((c) => mezcla(40, 0, c.rampa(0, 0, 0.8)) - 40 * c.rampa(1, 0, 0.45));
  const etiquetaO = useValor((c) => c.rampa(0, 0.3, 0.9) * (1 - c.rampa(1, 0, 0.35, "lineal")));
  const lugarO = useValor((c) => c.rampa(0, 1.1, 1.7) * (1 - c.rampa(1, 0, 0.35, "lineal")));
  const lugarY = useValor((c) => mezcla(20, 0, c.rampa(0, 1.1, 1.7)));
  const fuenteO = useValor((c) => c.rampa(0, 0.6, 1.2) * (1 - c.rampa(1, 0, 0.45, "lineal")));

  // beat 1: carpetas y sobre
  const carpetasO = useValor((c) => c.rampa(1, 0.2, 0.7) * (1 - fuera(c)));
  const carpetasY = useValor((c) => mezcla(40, 0, c.rampa(1, 0.2, 0.8)));
  const sx = useValor(sobreX);
  const sobreO = useValor((c) => (c.p(1) > 0 && c.p(1) < 1 ? 1 : 0));

  // beat 3: la fusión
  const junta = (c: Cuadro) => c.rampa(3, 0, 0.9, "inOut");
  const finalO = useValor((c) => c.rampa(3, 0.6, 1.6));
  const finalS = useValor((c) => mezcla(0.9, 1, c.rampa(3, 0.6, 1.6)));

  return (
    <div className="absolute inset-0 bg-background">
      {/* 12.6 */}
      <motion.div className="absolute inset-x-0 top-[200px] flex justify-center" style={{ opacity: cifraO, y: cifraY }}>
        <p className="text-[360px] leading-none font-semibold tracking-[-0.045em]">
          <Cifra valor={CIFRA.qro} progreso={(c) => c.rampa(0, 0, 1.3)} />
        </p>
      </motion.div>
      <motion.p className="absolute inset-x-0 top-[600px] text-center text-[56px] text-muted-foreground" style={{ opacity: etiquetaO }}>
        trámites por persona al año
      </motion.p>
      <motion.div className="absolute inset-x-0 top-[720px] flex justify-center" style={{ opacity: lugarO, y: lugarY }}>
        <p className="rounded-full bg-signal px-10 py-4 text-[56px] leading-none font-semibold text-signal-foreground">1.er lugar nacional</p>
      </motion.div>

      {/* la misma hoja en cuatro carpetas */}
      <motion.div className="absolute inset-0" style={{ opacity: carpetasO, y: carpetasY }}>
        {CARPETAS.map((x) => (
          <div key={x} className="absolute" style={{ left: x - 120, top: CARPETA_Y - 40 }}>
            <Carpeta />
          </div>
        ))}
      </motion.div>
      {CARPETAS.map((_, i) => (
        <Copia key={i} i={i} />
      ))}
      <motion.div className="absolute inset-0" style={{ opacity: carpetasO, y: carpetasY }}>
        {CARPETAS.map((x) => (
          <div key={x} className="absolute" style={{ left: x - 120, top: CARPETA_Y - 40 }}>
            <FrenteCarpeta />
          </div>
        ))}
      </motion.div>
      <motion.div className="absolute" style={{ left: 0, top: SOBRE_Y - 66, x: sx, opacity: sobreO }}>
        <div className="-translate-x-1/2">
          <Sobre />
        </div>
      </motion.div>

      {/* tres frases… */}
      {FRASES.map((f, i) => (
        <Frase key={f} texto={f} i={i} junta={junta} />
      ))}
      {/* …que son una */}
      <motion.p
        className="absolute inset-x-0 top-[400px] text-center text-[136px] leading-none font-semibold tracking-[-0.03em]"
        style={{ opacity: finalO, scale: finalS }}
      >
        <span className="text-signal">Copiar</span> para verificar.
      </motion.p>

      <motion.div style={{ opacity: fuenteO }}>
        <Fuente>{FUENTE_ENCIG}</Fuente>
      </motion.div>
    </div>
  );
}

function Frase({ texto, i, junta }: { texto: string; i: number; junta: (c: Cuadro) => number }) {
  const t0 = ENTRA[i];
  const centro = 470;
  const o = useValor((c) => c.rampa(2, t0, t0 + 0.5) * (1 - c.rampa(3, 0.3, 0.9, "lineal")));
  const y = useValor((c) => mezcla(30, 0, c.rampa(2, t0, t0 + 0.6)) + (centro - FRASE_Y[i]) * junta(c));
  const s = useValor((c) => mezcla(1, 0.8, junta(c)));
  return (
    <motion.p className="absolute inset-x-0 text-center text-[96px] leading-none font-semibold tracking-[-0.02em] text-muted-foreground" style={{ top: FRASE_Y[i], opacity: o, y, scale: s }}>
      {texto}
    </motion.p>
  );
}

export const problemaA: Escena = {
  id: "problema-a",
  momento: "problema",
  nombre: "12.6 y tres que son uno",
  tipo: "datos",
  beats: BEATS,
  Componente: ProblemaA,
  notas: [
    "Querétaro es primer lugar nacional: 12.6 trámites por persona al año.",
    "Pero hoy cada trámite pide los mismos documentos: viajan por correo y se quedan en carpetas de cuatro dependencias.",
    "Copias vulnerables, trámites lentos y miedo legal a compartir datos.",
    "No son tres problemas: es un solo fallo de arquitectura. Copiar para verificar.",
  ],
};
