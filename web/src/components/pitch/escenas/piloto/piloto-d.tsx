"use client";
/**
 * piloto-d · 1/5 tipográfico (datos).
 *
 * Solo tipografía, negro. «90 días» entra palabra por palabra con las tres dependencias debajo; se va
 * hacia arriba y entra un «1/5» gigante, con «más de» delante; debajo, la etiqueta palabra por palabra.
 *
 * El texto cinético imita `KineticText` (components/motion), pero movido por el reloj del pitch: aquella
 * recibe el progreso como número de React y obligaría a un setState por cuadro. Cada palabra sube desde
 * su máscara con `useValor`.
 */
import { motion } from "motion/react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Fuente } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_JOVENES, JOVENES, SEDES_PILOTO } from "./comun";

const BEATS = [
  { dur: 1.6, hold: 1.5 }, // 0 · 90 días · SEJUVE · Registro Civil · CEA
  { dur: 1.3, hold: 0.8 }, // 1 · más de 1/5
  { dur: 1.2, hold: 2.5 }, // 2 · de los queretanos tiene de 18 a 29 años
] as const;

/** una palabra que sube desde su máscara entre t0 y t0 + 0.5 s del beat `b` */
function Palabra({ texto, b, t0, alto, className }: { texto: string; b: number; t0: number; alto: number; className?: string }) {
  const y = useValor((c) => (1 - c.rampa(b, t0, t0 + 0.55)) * alto * 1.2);
  return (
    <span className="inline-block overflow-hidden pb-[0.12em] align-bottom">
      <motion.span className={cn("inline-block", className)} style={{ y }}>
        {texto}
      </motion.span>
    </span>
  );
}

/** `alto`: tamaño de letra en px del lienzo (lo que baja cada palabra dentro de su máscara) */
function Frase({ palabras, b, desde, alto, paso = 0.09, className }: { palabras: readonly string[]; b: number; desde: number; alto: number; paso?: number; className?: string }) {
  return (
    <span className={cn("inline-flex flex-wrap justify-center gap-x-[0.28em]", className)} aria-label={palabras.join(" ")}>
      {palabras.map((w, i) => (
        <Palabra key={i} texto={w} b={b} t0={desde + i * paso} alto={alto} />
      ))}
    </span>
  );
}

/** la pantalla de 90 días se va hacia arriba cuando entra el 1/5 */
const sube = (c: Cuadro) => c.rampa(1, 0, 0.6, "in");

function PilotoD() {
  const noventaO = useValor((c) => 1 - sube(c));
  const noventaY = useValor((c) => mezcla(0, -120, sube(c)));
  const quintoO = useValor((c) => c.rampa(1, 0.35, 0.9, "lineal"));
  const quintoS = useValor((c) => mezcla(1.18, 1, c.rampa(1, 0.35, 1.3)));
  const fuente = useValor((c) => c.rampa(2, 0.6, 1.2));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[300px] flex flex-col items-center" style={{ opacity: noventaO, y: noventaY }}>
        <Frase palabras={["90", "días"]} b={0} desde={0} paso={0.14} alto={260} className="text-[260px] leading-none font-semibold tracking-[-0.045em]" />
        <Frase palabras={SEDES_PILOTO.flatMap((s, i) => (i ? ["·", s] : [s]))} b={0} desde={0.6} paso={0.1} alto={56} className="mt-16 text-[56px] leading-none text-muted-foreground" />
      </motion.div>

      <motion.div className="absolute inset-x-0 top-[170px] flex items-baseline justify-center gap-10" style={{ opacity: quintoO, scale: quintoS }}>
        <span className="text-[88px] leading-none font-medium text-muted-foreground">más de</span>
        <span className="text-[420px] leading-[0.8] font-semibold tracking-[-0.05em] text-signal-ink tabular-nums">1/5</span>
      </motion.div>

      <div className="absolute inset-x-0 top-[600px] flex justify-center">
        <Frase palabras={["de", "los", "queretanos", "tiene", "de", "18", "a", "29", "años"]} b={2} desde={0} paso={0.07} alto={80} className="max-w-[1500px] text-[80px] leading-tight font-medium" />
      </div>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>
          {FUENTE_JOVENES} · {JOVENES} %
        </Fuente>
      </motion.div>
    </div>
  );
}

export const pilotoD: Escena = {
  id: "piloto-d",
  momento: "piloto",
  nombre: "1/5 tipográfico",
  tipo: "datos",
  beats: BEATS,
  Componente: PilotoD,
  notas: [
    "Proponemos un piloto de 90 días entre SEJUVE, Registro Civil y CEA, en un solo programa…",
    "…con alcance potencial a más de 1 de cada 5…",
    "…queretanos.",
  ],
};
