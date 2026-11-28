"use client";
/**
 * gancho-f · Lluvia de puntos (datos).
 *
 * Una rejilla de 240 lugares sobre negro. Desde el clic cae un punto por cada mil intentos (10.274 por
 * segundo, en un orden revuelto fijo). A los 5 s hay 51: se tiñen de azul y se fija «a los 5 s ·
 * 51,370»; los que siguen caen en blanco. La rejilla se satura a los ~23 s, justo al cerrar el gancho
 * (0:00–0:25), así que no llega a la parte en que «deja de leerse».
 *
 * Sin mapa: sobre un mapa, los puntos ubicarían intentos que no son de Querétaro. No usa
 * `flickering-grid` (parpadea con `Math.random`): aquí el mismo instante dibuja los mismos puntos.
 * Todo se escribe por ref en `useCuadro`, solo los puntos que cambian.
 */
import { motion } from "motion/react";
import { useRef } from "react";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Contador, Fuente, formatoCifra } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { A_LOS_5, FUENTE, MARCA_S, TASA, desdeClic } from "./comun";

const BEATS = [
  { dur: 0.8, hold: 0.6 }, // 0 · la rejilla vacía
  { dur: MARCA_S }, //        1 · caen los puntos (encadena a los 5 s)
  { dur: 0.7, hold: 18 }, //  2 · los de los 5 s en azul; siguen cayendo hasta saturar
] as const;

/** un punto = mil intentos */
const POR_PUNTO = 1000;
const POR_SEGUNDO = TASA / POR_PUNTO;
const COLS = 24;
const FILAS = 10;
const N = COLS * FILAS;
const PASO = 70;
const PUNTO = 40;
const REJILLA = { x: (ZONA.ancho - COLS * PASO) / 2, y: 262 };
/** puntos al llegar a los 5 s */
const EN_5 = Math.floor(MARCA_S * POR_SEGUNDO);
/** cuánto tarda un punto en caer a su lugar */
const CAIDA = 0.35;

/** orden revuelto fijo (LCG con semilla): el punto k cae en el lugar ORDEN[k] */
const ORDEN = (() => {
  const a = Array.from({ length: N }, (_, i) => i);
  let s = 20260;
  for (let i = N - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
})();

const segundos = (c: Cuadro) => desdeClic(c) ?? 0;

function Puntos() {
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  const ultimo = useRef<string[]>([]);
  useCuadro((c) => {
    const s = segundos(c);
    const azul = c.p(2) > 0;
    for (let k = 0; k < N; k++) {
      const el = refs.current[k];
      if (!el) continue;
      // el punto k aparece cuando el contador pasa de (k + 1) mil
      const tk = (k + 1) / POR_SEGUNDO;
      const a = Math.min(1, Math.max(0, (s - tk) / CAIDA + 1));
      const color = azul && k < EN_5 ? "var(--signal)" : "var(--foreground)";
      const clave = a <= 0 ? "0" : `${a.toFixed(2)}${color}`;
      if (ultimo.current[k] === clave) continue;
      ultimo.current[k] = clave;
      el.style.opacity = String(a);
      el.style.transform = `translateY(${((1 - a) * -48).toFixed(1)}px) scale(${mezcla(0.6, 1, a).toFixed(3)})`;
      el.style.backgroundColor = color;
    }
  });
  return (
    <>
      {ORDEN.map((lugar, k) => {
        const x = REJILLA.x + (lugar % COLS) * PASO + (PASO - PUNTO) / 2;
        const y = REJILLA.y + Math.floor(lugar / COLS) * PASO + (PASO - PUNTO) / 2;
        return (
          <span
            key={k}
            ref={(el) => {
              refs.current[k] = el;
            }}
            className="absolute rounded-full"
            style={{ left: x, top: y, width: PUNTO, height: PUNTO, opacity: 0 }}
            aria-hidden="true"
          />
        );
      })}
    </>
  );
}

function Huecos() {
  return (
    <>
      {Array.from({ length: N }, (_, i) => (
        <span
          key={i}
          className="absolute rounded-full border-2 border-border"
          style={{ left: REJILLA.x + (i % COLS) * PASO + (PASO - PUNTO) / 2, top: REJILLA.y + Math.floor(i / COLS) * PASO + (PASO - PUNTO) / 2, width: PUNTO, height: PUNTO }}
          aria-hidden="true"
        />
      ))}
    </>
  );
}

function GanchoF() {
  const o = useValor((c) => c.rampa(0, 0, 0.8));
  const marca = useValor((c) => c.rampa(2, 0, 0.5));
  const marcaY = useValor((c) => mezcla(12, 0, c.rampa(2, 0, 0.6)));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: o }}>
        <div className="absolute flex items-baseline gap-6" style={{ left: ZONA.margen, top: ZONA.margen - 8 }}>
          <Contador tasa={TASA} desde={desdeClic} className="text-[104px] leading-none font-semibold tracking-[-0.03em]" />
          <span className="text-[36px] text-muted-foreground">intentos de ciberataque en México</span>
        </div>
        <p className="absolute flex items-center gap-4 text-[32px] text-muted-foreground" style={{ right: ZONA.margen, top: ZONA.margen + 36 }}>
          <span className="size-8 rounded-full bg-foreground" aria-hidden="true" />= {formatoCifra(POR_PUNTO)}
        </p>
        <Huecos />
      </motion.div>
      <Puntos />
      <motion.p className="absolute font-mono text-[36px] text-signal" style={{ left: ZONA.margen, top: 190, opacity: marca, y: marcaY }}>
        a los {MARCA_S} s · {A_LOS_5}
      </motion.p>
      <motion.div style={{ opacity: o }}>
        <Fuente>{FUENTE}</Fuente>
      </motion.div>
    </div>
  );
}

export const ganchoF: Escena = {
  id: "gancho-f",
  momento: "gancho",
  nombre: "Lluvia de puntos",
  tipo: "datos",
  beats: BEATS,
  Componente: GanchoF,
  notas: [
    "(en silencio; clic para que empiecen a caer los puntos)",
    "(2 s de silencio mirando la lluvia)",
    "En los cinco segundos que llevo aquí parado, en México ocurrieron más de 50 mil intentos de ciberataque. Y aun así… ¿cuántas copias de sus documentos tiene hoy el gobierno del estado? Nadie lo sabe.",
  ],
};
