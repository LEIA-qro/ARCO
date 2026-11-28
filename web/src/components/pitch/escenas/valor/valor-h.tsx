"use client";
/**
 * valor-h · La cifra y lo que cuelga de ella (datos).
 *
 * La cifra es la protagonista y no se mueve en toda la escena: USD 2.76 M por brecha. De ella cuelgan
 * los lugares donde esa brecha puede ocurrir: una copia del expediente por dependencia que lo guarda.
 * Con ARCO se sueltan tres y queda una. El contador de abajo baja de 4 a 1; la cifra sigue igual.
 *
 * Nada se multiplica: la cifra es una sola y lo que cambia es de cuántos lugares cuelga. No llega a
 * cero. Sin nombres de dependencias: es la versión de un gesto.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Cifra, Fuente, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_IBM } from "./paquete";
import { BRECHA, EJEMPLO, Expediente } from "./riesgo";

const BEATS = [
  { dur: 1.9, hold: 5 }, // 0 · la cifra
  { dur: 2.7, hold: 5 }, // 1 · hoy cuelgan cuatro
  { dur: 3.0, hold: 7 }, // 2 · con ARCO se sueltan tres
] as const;

const VIGA = 452; // y de la línea de la que cuelgan
const HOJA = 116;
/** x del hilo, largo, y en qué orden se suelta (null = la dueña: se queda) */
const HILOS = [
  { x: 600, largo: 128, suelta: 0, giro: -14 },
  { x: 840, largo: 64, suelta: null, giro: 0 },
  { x: 1080, largo: 176, suelta: 1, giro: 11 },
  { x: 1320, largo: 104, suelta: 2, giro: 17 },
] as const;

const llega = (c: Cuadro, i: number) => c.rampa(1, 0.9 + i * 0.36, 1.5 + i * 0.36);
const cae = (c: Cuadro, k: number | null) => (k === null ? 0 : c.rampa(2, 0.3 + k * 0.9, 1.1 + k * 0.9, "in"));
/** el hilo se recoge un poco después de soltar */
const recoge = (c: Cuadro, k: number | null) => (k === null ? 0 : c.rampa(2, 0.4 + k * 0.9, 1.0 + k * 0.9, "inOut"));

function Hilo({ i }: { i: number }) {
  const h = HILOS[i];
  const largo = useValor((c) => llega(c, i) * (1 - recoge(c, h.suelta)));
  const o = useValor((c) => Math.min(1, llega(c, i) * 3) * (h.suelta === null ? 1 : 1 - c.rampa(2, 0.3 + h.suelta * 0.9, 0.95 + h.suelta * 0.9, "lineal")));
  const y = useValor((c) => mezcla(-h.largo, 0, llega(c, i)) + cae(c, h.suelta) * 220);
  const giro = useValor((c) => cae(c, h.suelta) * h.giro);
  const hueco = useValor((c) => (h.suelta === null ? 0 : c.rampa(2, 0.7 + h.suelta * 0.9, 1.2 + h.suelta * 0.9)));
  return (
    <>
      <motion.span className="absolute w-[3px] origin-top bg-foreground/45" style={{ left: h.x - 1.5, top: VIGA, height: h.largo, scaleY: largo }} aria-hidden="true" />
      <motion.div className="absolute" style={{ left: h.x - HOJA / 2, top: VIGA + h.largo, opacity: hueco }}>
        <Expediente ancho={HOJA} tono="hueco" />
      </motion.div>
      <motion.div className="absolute" style={{ left: h.x - HOJA / 2, top: VIGA + h.largo, opacity: o, y, rotate: giro }}>
        <Expediente ancho={HOJA} />
      </motion.div>
    </>
  );
}

const PASO = 132; // alto de un dígito del contador

/** cuántas cuelgan en este cuadro (0..4, continuo) */
function cuelgan(c: Cuadro): number {
  let n = 0;
  HILOS.forEach((h, i) => {
    n += llega(c, i);
    if (h.suelta !== null) n -= c.rampa(2, 0.3 + h.suelta * 0.9, 0.9 + h.suelta * 0.9, "inOut");
  });
  return n;
}

function ValorH() {
  const cifra = useValor((c) => c.rampa(0, 0.1, 0.7));
  // sola, la cifra va al centro; sube cuando entra lo que cuelga de ella
  const cifraY = useValor((c) => mezcla(36, 0, c.rampa(0, 0.1, 0.9)) + mezcla(250, 0, c.rampa(1, 0, 0.9, "inOut")));
  const leyenda = useValor((c) => c.rampa(0, 1.1, 1.7));
  const viga = useValor((c) => c.rampa(1, 0.5, 1.1, "inOut"));
  const cuenta = useValor((c) => c.rampa(1, 0.9, 1.4));
  const digito = useValor((c) => -PASO * Math.max(0, cuelgan(c) - 1));
  const plural = useValor((c) => (c.beat < 2 ? 1 : 1 - c.rampa(2, 2.2, 2.6)));
  const singular = useValor((c) => c.rampa(2, 2.3, 2.8));

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[88px] flex flex-col items-center" style={{ opacity: cifra, y: cifraY }}>
        <p className="text-[240px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap">
          <Cifra valor={BRECHA.valor} prefijo={BRECHA.prefijo} sufijo={BRECHA.sufijo} progreso={(c) => c.rampa(0, 0.1, 1.4)} />
        </p>
        <motion.p className="mt-6 text-[48px] leading-none text-muted-foreground" style={{ opacity: leyenda }}>
          {BRECHA.leyenda}
        </motion.p>
      </motion.div>

      <motion.span className="absolute h-[3px] bg-foreground/45" style={{ left: 480, width: 960, top: VIGA - 1.5, scaleX: viga }} aria-hidden="true" />
      {HILOS.map((_, i) => (
        <Hilo key={i} i={i} />
      ))}

      <motion.div className="absolute inset-x-0 top-[826px] flex items-center justify-center gap-6" style={{ opacity: cuenta }}>
        <span className="block overflow-hidden text-[132px] leading-none font-semibold tracking-[-0.04em] text-signal-ink tabular-nums" style={{ height: PASO }}>
          <motion.span className="flex flex-col" style={{ y: digito }}>
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className="block text-center" style={{ height: PASO }}>
                {n}
              </span>
            ))}
          </motion.span>
        </span>
        <span className="grid text-[56px] leading-none">
          <motion.span className="col-start-1 row-start-1" style={{ opacity: plural }}>
            dependencias guardan el expediente
          </motion.span>
          <motion.span className="col-start-1 row-start-1" style={{ opacity: singular }}>
            dependencia guarda el expediente
          </motion.span>
        </span>
      </motion.div>

      <Rotulo texto={EJEMPLO} />
      <motion.div style={{ opacity: leyenda }}>
        <Fuente esquina="abajo-derecha">{FUENTE_IBM}</Fuente>
      </motion.div>
    </div>
  );
}

export const valorH: Escena = {
  id: "valor-h",
  momento: "valor",
  nombre: "La cifra y lo que cuelga",
  tipo: "datos",
  beats: BEATS,
  Componente: ValorH,
  notas: [
    "En presupuesto: en Latinoamérica una brecha cuesta en promedio casi 3 millones de dólares por cada incidente de filtración.",
    "Hoy ese riesgo está en cada dependencia que guarda una copia: almacenamiento duplicado.",
    "ARCO es contención pura de gasto y mitigación de riesgo: menos copias guardadas, menos lugares donde puede ocurrir.",
  ],
};
