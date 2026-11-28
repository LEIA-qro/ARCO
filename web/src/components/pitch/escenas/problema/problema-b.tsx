"use client";
/**
 * problema-b · Barras y columna ARCO 0 (datos).
 *
 * Dos barras sin ejes: Querétaro 12.6 (gruesa, acento) contra el promedio nacional 9.5 (fina, gris).
 * La barra de Querétaro se parte en 12 hojas y media (12 enteras y una al 60 %: el decimal se ve), las
 * hojas caen en cuatro carpetas sin nombre bajo «Hoy», y a la derecha aparece «ARCO» con un 0. Al
 * final «Copiar» se tacha.
 *
 * Las hojas son la cifra hecha objeto (12.6 trámites de UNA persona), no un conteo de documentos de
 * ninguna dependencia: por eso las carpetas no llevan nombre.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Cifra, Fuente } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CIFRA, Carpeta, FrenteCarpeta, FUENTE_ENCIG, Hoja } from "./comun";

const BEATS = [
  { dur: 1.6, hold: 3 }, //   0 · crecen las dos barras
  { dur: 1.5, hold: 0.4 }, // 1 · la barra de 12.6 se parte en hojas
  { dur: 2.0, hold: 3 }, //   2 · las hojas caen en las carpetas de «Hoy»
  { dur: 1.6, hold: 3 }, //   3 · ARCO · 0, y «copiar» se tacha
] as const;

const X0 = ZONA.margen;
const LARGO_MAX = 1180; // px de 12.6
const UNIDAD = LARGO_MAX / CIFRA.qro;
const BARRA = { y: 300, alto: 120 } as const;
const NACIONAL = { y: 610, alto: 28 } as const;
const HUECO = 16;

/** 12 hojas enteras y una al 60 % */
const N = Math.ceil(CIFRA.qro);
const PARCIAL = CIFRA.qro - Math.floor(CIFRA.qro);

const HOJA = 84; // ancho de la hoja al nacer de la barra
const HOJA_FINAL = 64;

/** columna «Hoy»: cuatro carpetas en 2×2 */
const CARPETAS = [
  { x: 300, y: 360 },
  { x: 680, y: 360 },
  { x: 300, y: 630 },
  { x: 680, y: 630 },
] as const;
const COL_DER = 1120;

const crece = (c: Cuadro) => c.rampa(0, 0, 1.4, "out");
const parte = (c: Cuadro) => c.rampa(1, 0, 0.6, "inOut");
const aHoja = (c: Cuadro) => c.rampa(1, 0.55, 1.5, "inOut");

function Segmento({ i }: { i: number }) {
  const ancho = i === N - 1 ? UNIDAD * PARCIAL : UNIDAD;
  const izq = X0 + i * UNIDAD;
  // la barra crece de izquierda a derecha: cada segmento aparece cuando el frente lo alcanza
  const sx = useValor((c) => {
    const frente = crece(c) * LARGO_MAX;
    return Math.max(0, Math.min(1, (frente - i * UNIDAD) / ancho));
  });
  const x = useValor((c) => i * HUECO * parte(c));
  const o = useValor((c) => 1 - aHoja(c));
  const sy = useValor((c) => mezcla(1, 0.6, aHoja(c)));
  return (
    <motion.div
      className="absolute origin-left bg-signal"
      style={{ left: izq, top: BARRA.y, width: ancho, height: BARRA.alto, scaleX: sx, x, scaleY: sy, opacity: o }}
    />
  );
}

/** la hoja i: nace sobre su segmento y cae en su carpeta */
function HojaDe({ i }: { i: number }) {
  const parcial = i === N - 1;
  const destino = CARPETAS[i % 4];
  const fila = Math.floor(i / 4);
  // centro de nacimiento (sobre el segmento ya separado)
  const cx0 = X0 + i * UNIDAD + i * HUECO + (parcial ? UNIDAD * PARCIAL : UNIDAD) / 2;
  const cy0 = BARRA.y + BARRA.alto / 2;
  // dentro de la carpeta: abanico de hojas asomadas
  const cx1 = destino.x - 54 + fila * 36;
  const cy1 = destino.y + 10 - fila * 6;
  const t0 = 0.05 * i;
  const vuelo = (c: Cuadro) => c.rampa(2, t0, t0 + 1.2, "inOut");
  const x = useValor((c) => mezcla(cx0, cx1, vuelo(c)) - HOJA / 2);
  const y = useValor((c) => mezcla(cy0, cy1, vuelo(c)) - (HOJA * 1.3) / 2 - Math.sin(vuelo(c) * Math.PI) * 120);
  const s = useValor((c) => mezcla(1, HOJA_FINAL / HOJA, vuelo(c)));
  const o = useValor((c) => aHoja(c));
  const acento = useValor((c) => 1 - c.rampa(2, t0 + 0.6, t0 + 1.2, "lineal"));
  return (
    <motion.div className="absolute top-0 left-0" style={{ x, y, scale: s, opacity: o }}>
      <div className="relative overflow-hidden" style={{ width: HOJA, height: parcial ? HOJA * 1.3 * PARCIAL : HOJA * 1.3, marginTop: parcial ? HOJA * 1.3 * (1 - PARCIAL) : 0 }}>
        <div className="absolute bottom-0 left-0">
          <Hoja ancho={HOJA} />
        </div>
        <motion.div className="absolute bottom-0 left-0" style={{ opacity: acento }}>
          <Hoja ancho={HOJA} tono="acento" />
        </motion.div>
      </div>
    </motion.div>
  );
}

function ProblemaB() {
  const etiquetas = useValor((c) => c.rampa(0, 0.2, 0.8) * (1 - c.rampa(1, 0, 0.4, "lineal")));
  const nacional = useValor((c) => c.rampa(0, 0.2, 0.6, "lineal") * (1 - c.rampa(1, 0, 0.4, "lineal")));
  const nacionalSx = useValor((c) => c.rampa(0, 0.2, 1.4, "out"));
  const valor = useValor((c) => c.rampa(0, 0.9, 1.4) * (1 - c.rampa(1, 0, 0.25, "lineal")));
  const fuente = useValor((c) => c.rampa(0, 0.5, 1.0) * (1 - c.rampa(2, 0, 0.4, "lineal")));

  const hoy = useValor((c) => c.rampa(2, 0, 0.6));
  const hoyY = useValor((c) => mezcla(24, 0, c.rampa(2, 0, 0.6)));
  const arco = useValor((c) => c.rampa(3, 0, 0.7));
  const arcoY = useValor((c) => mezcla(24, 0, c.rampa(3, 0, 0.7)));
  const lema = useValor((c) => c.rampa(2, 1.2, 2.0));
  const tacha = useValor((c) => c.rampa(3, 0.7, 1.4, "inOut"));
  const copiarO = useValor((c) => 1 - 0.55 * c.rampa(3, 0.9, 1.5, "lineal"));

  return (
    <div className="absolute inset-0 bg-background">
      {/* las dos barras, sin ejes: etiqueta arriba, valor al final */}
      <motion.p className="absolute text-[48px] leading-none font-semibold" style={{ left: X0, top: BARRA.y - 80, opacity: etiquetas }}>
        Querétaro
      </motion.p>
      {Array.from({ length: N }, (_, i) => (
        <Segmento key={i} i={i} />
      ))}
      <motion.p className="absolute text-[200px] leading-none font-semibold tracking-[-0.045em]" style={{ left: X0 + LARGO_MAX + 48, top: BARRA.y - 40, opacity: valor }}>
        <Cifra valor={CIFRA.qro} progreso={(c) => c.rampa(0, 0.2, 1.4)} />
      </motion.p>

      <motion.div style={{ opacity: nacional }}>
        <p className="absolute text-[40px] leading-none text-muted-foreground" style={{ left: X0, top: NACIONAL.y - 64 }}>
          Promedio nacional
        </p>
        <motion.div
          className="absolute origin-left rounded-[4px] bg-muted-foreground/60"
          style={{ left: X0, top: NACIONAL.y, width: UNIDAD * CIFRA.nacional, height: NACIONAL.alto, scaleX: nacionalSx }}
        />
        <p className="absolute text-[64px] leading-none font-medium text-muted-foreground tabular-nums" style={{ left: X0 + UNIDAD * CIFRA.nacional + 40, top: NACIONAL.y - 18 }}>
          <Cifra valor={CIFRA.nacional} progreso={(c) => c.rampa(0, 0.2, 1.4)} />
        </p>
      </motion.div>

      {/* Hoy: cuatro carpetas sin nombre */}
      <motion.div className="absolute inset-0" style={{ opacity: hoy, y: hoyY }}>
        <p className="absolute text-[72px] leading-none font-semibold" style={{ left: X0 + 84, top: 180 }}>
          Hoy
        </p>
        {CARPETAS.map((k) => (
          <div key={`${k.x}-${k.y}`} className="absolute" style={{ left: k.x - 120, top: k.y }}>
            <Carpeta />
          </div>
        ))}
      </motion.div>
      {Array.from({ length: N }, (_, i) => (
        <HojaDe key={i} i={i} />
      ))}
      <motion.div className="absolute inset-0" style={{ opacity: hoy, y: hoyY }}>
        {CARPETAS.map((k) => (
          <div key={`${k.x}-${k.y}`} className="absolute" style={{ left: k.x - 120, top: k.y }}>
            <FrenteCarpeta />
          </div>
        ))}
      </motion.div>

      {/* ARCO · 0 */}
      <motion.div className="absolute" style={{ left: COL_DER, top: 180, opacity: arco, y: arcoY }}>
        <p className="text-[72px] leading-none font-semibold">ARCO</p>
        <p className="mt-6 text-[300px] leading-[0.9] font-semibold tracking-[-0.05em] tabular-nums">0</p>
        <p className="mt-4 text-[44px] leading-tight text-muted-foreground">documentos copiados</p>
      </motion.div>

      {/* el lema; «copiar» se tacha */}
      <motion.p className="absolute inset-x-0 text-center text-[80px] leading-none font-semibold tracking-[-0.02em]" style={{ top: 880, opacity: lema }}>
        <span className="relative inline-block">
          <motion.span style={{ opacity: copiarO }}>Copiar</motion.span>
          <motion.span className="absolute top-1/2 -right-2 -left-2 h-[8px] origin-left rounded-full bg-foreground" style={{ scaleX: tacha }} aria-hidden="true" />
        </span>{" "}
        para verificar
      </motion.p>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE_ENCIG}</Fuente>
      </motion.div>
    </div>
  );
}

export const problemaB: Escena = {
  id: "problema-b",
  momento: "problema",
  nombre: "Barras y columna ARCO 0",
  tipo: "datos",
  beats: BEATS,
  Componente: ProblemaB,
  notas: [
    "Querétaro es primer lugar nacional: 12.6 trámites por persona al año, frente a 9.5 de promedio nacional.",
    "Pero hoy cada trámite pide los mismos documentos…",
    "…viajan por correo y se quedan en carpetas de cuatro dependencias. Copias vulnerables, trámites lentos y miedo legal a compartir datos.",
    "No son tres problemas: es un solo fallo de arquitectura. Copiar para verificar.",
  ],
};
