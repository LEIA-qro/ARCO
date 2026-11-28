"use client";
/**
 * gancho-a · Contador y PDF clonado (datos).
 *
 * Negro. Un número gigante corre desde el primer clic a 10,274 intentos por segundo (Fortinet, México
 * 2024). A los 5 s se fija la marca «a los 5 s · 51,370» y el número sigue. Se encoge a la esquina y entra
 * el PDF de inscripción; se clona en cuatro carpetas y una copia se va del cuadro en gris. Queda «¿?».
 *
 * Todo sale del reloj: `c.desde(1)` (segundos reales desde el primer clic) para el contador y
 * `c.rampa(i, …)` para lo demás. Cero setState por cuadro.
 */
import { motion } from "motion/react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Contador, ContadorEsquina, Fuente, formatoCifra } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";

/** Fortinet FortiGuard Labs: 324 mil millones de intentos en México en 2024 ≈ 10,274 por segundo */
const TASA = 10274;
const MARCA_S = 5;

const BEATS = [
  { dur: 0.8, hold: 0.6 }, // 0 · negro y el 0
  { dur: MARCA_S }, //        1 · corre el contador (encadena solo a los 5 s)
  { dur: 0.7, hold: 1.5 }, // 2 · marca de los 5 s
  { dur: 1.4, hold: 0.8 }, // 3 · el contador a la esquina, entra el PDF
  { dur: 2.8, hold: 0.8 }, // 4 · cuatro copias, una se va
  { dur: 1.1, hold: 2 }, //   5 · ¿?
] as const;

const desdeClic = (c: Cuadro) => c.desde(1);

/** posiciones de las cuatro carpetas (centro x) y su línea */
const CARPETAS = [-3, -1, 1, 3].map((k) => ZONA.ancho / 2 + k * 230);
const CARPETA_Y = 760;
/** cuánto baja una copia desde el centro del original hasta asomarse de su carpeta */
const DENTRO_Y = 205;

function Pdf({ className }: { className?: string }) {
  return (
    <div className={cn("w-[460px] rounded-2xl border-2 border-border bg-card p-8 shadow-2xl shadow-black/40", className)}>
      <p className="font-mono text-[28px] text-foreground">inscripcion.pdf</p>
      <ul className="mt-8 space-y-5">
        {["Identificación oficial", "CURP", "Comprobante de domicilio"].map((t) => (
          <li key={t} className="flex items-center gap-4 rounded-lg bg-muted px-5 py-4 text-[28px] leading-none">
            <span className="h-8 w-2 rounded-full bg-muted-foreground/40" aria-hidden="true" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Carpeta() {
  return (
    <svg width="220" height="170" viewBox="0 0 220 170" aria-hidden="true">
      <path d="M8 26 Q8 14 20 14 H82 L100 32 H200 Q212 32 212 44 V152 Q212 164 200 164 H20 Q8 164 8 152 Z" className="fill-muted stroke-muted-foreground/50" strokeWidth="3" />
      <path d="M8 58 H212" className="stroke-muted-foreground/30" strokeWidth="3" />
    </svg>
  );
}

/** una copia del PDF: sale del original y cae en su carpeta; la `fuga` además se va del cuadro */
function Copia({ i, fuga }: { i: number; fuga?: boolean }) {
  const t0 = 0.15 + i * 0.28;
  const vuelo = (c: Cuadro) => c.rampa(4, t0, t0 + 0.9, "inOut");
  const salida = (c: Cuadro) => (fuga ? c.rampa(4, 1.75, 2.8, "in") : 0);
  const x = useValor((c) => mezcla(0, CARPETAS[i] - ZONA.ancho / 2, vuelo(c)) + salida(c) * 1000);
  const y = useValor((c) => mezcla(0, DENTRO_Y, vuelo(c)) - salida(c) * 90);
  const s = useValor((c) => mezcla(0.96, 0.36, vuelo(c)));
  // sale de detrás del original (que la tapa), así que basta con existir desde el beat 4
  const o = useValor((c) => (c.p(4) > 0 ? 1 : 0) * (1 - 0.94 * c.rampa(5, 0, 0.6)));
  const gris = useValor((c) => salida(c));
  const filtro = useValor((c) => (fuga ? 1 - 0.75 * salida(c) : 1));
  return (
    <motion.div className="absolute top-[250px] left-[730px] origin-center" style={{ x, y, scale: s, opacity: o }}>
      <motion.div style={{ opacity: filtro }}>
        <Pdf className={fuga ? "grayscale" : undefined} />
      </motion.div>
      {fuga && <motion.div className="pointer-events-none absolute inset-0 rounded-2xl bg-muted-foreground/40 mix-blend-color" style={{ opacity: gris }} />}
    </motion.div>
  );
}

function GanchoA() {
  // contador gigante: aparece en 0, corre desde el clic y se encoge a la esquina en el beat 3
  const aEsquina = (c: Cuadro) => c.rampa(3, 0, 1.1, "inOut");
  const gx = useValor((c) => mezcla(0, 700, aEsquina(c)));
  const gy = useValor((c) => mezcla(0, -350, aEsquina(c)));
  const gs = useValor((c) => mezcla(1, 0.215, aEsquina(c)));
  const go = useValor((c) => c.rampa(0, 0, 0.8) * (1 - c.rampa(3, 1.05, 1.35, "lineal")));
  const etiqueta = useValor((c) => c.rampa(0, 0.2, 0.8) * (1 - c.rampa(3, 0, 0.4, "lineal")));
  const marca = useValor((c) => c.rampa(2, 0, 0.5) * (1 - c.rampa(3, 0, 0.4, "lineal")));
  const marcaY = useValor((c) => mezcla(16, 0, c.rampa(2, 0, 0.6)));
  const esquina = useValor((c) => c.rampa(3, 1.05, 1.35, "lineal"));

  // PDF original
  const pdfY = useValor((c) => mezcla(140, 0, c.rampa(3, 0.5, 1.4)));
  const pdfO = useValor((c) => c.rampa(3, 0.5, 1.1) * (1 - 0.94 * c.rampa(5, 0, 0.6)));
  const carpetasO = useValor((c) => c.rampa(4, 0, 0.5) * (1 - 0.94 * c.rampa(5, 0, 0.6)));
  const carpetasY = useValor((c) => mezcla(30, 0, c.rampa(4, 0, 0.6)));
  const pregunta = useValor((c) => c.rampa(5, 0.1, 1.1));
  const preguntaS = useValor((c) => mezcla(0.92, 1, c.rampa(5, 0.1, 1.1)));
  const fuente = useValor((c) => c.rampa(0, 0.3, 0.8) * (1 - c.rampa(5, 0, 0.6)));

  return (
    <div className="absolute inset-0 bg-background">
      {/* el contador gigante */}
      <motion.div className="absolute inset-x-0 top-[300px] flex flex-col items-center" style={{ x: gx, y: gy, scale: gs, opacity: go }}>
        <Contador tasa={TASA} desde={desdeClic} className="text-[260px] leading-none font-semibold tracking-[-0.04em]" />
      </motion.div>
      <motion.p className="absolute inset-x-0 top-[600px] text-center text-[44px] text-muted-foreground" style={{ opacity: etiqueta }}>
        intentos de ciberataque en México
      </motion.p>
      <motion.p className="absolute inset-x-0 top-[690px] text-center font-mono text-[36px] text-foreground" style={{ opacity: marca, y: marcaY }}>
        <span className="text-muted-foreground">a los {MARCA_S} s · </span>
        {formatoCifra(TASA * MARCA_S)}
      </motion.p>

      {/* en la esquina: el mismo contador, chico, con su etiqueta legible */}
      <motion.div style={{ opacity: esquina }} className="absolute inset-0">
        <ContadorEsquina tasa={TASA} desde={desdeClic} etiqueta="intentos de ciberataque" />
      </motion.div>

      {/* las copias salen de detrás del original y se meten en las carpetas (que van encima) */}
      {CARPETAS.map((_, i) => (
        <Copia key={i} i={i} fuga={i === 3} />
      ))}
      <motion.div className="absolute top-[250px] left-[730px]" style={{ y: pdfY, opacity: pdfO }}>
        <Pdf />
      </motion.div>
      <motion.div className="absolute inset-x-0" style={{ top: CARPETA_Y - 85, opacity: carpetasO, y: carpetasY }}>
        {CARPETAS.map((x) => (
          <div key={x} className="absolute" style={{ left: x - 110 }}>
            <Carpeta />
          </div>
        ))}
      </motion.div>

      <motion.p
        className="absolute inset-x-0 top-[250px] text-center text-[400px] leading-none font-semibold tracking-tight text-foreground"
        style={{ opacity: pregunta, scale: preguntaS }}
        aria-label="Nadie sabe cuántas copias hay"
      >
        ¿?
      </motion.p>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>Fortinet FortiGuard Labs, México 2024 · {formatoCifra(TASA)} intentos por segundo</Fuente>
      </motion.div>
    </div>
  );
}

export const ganchoA: Escena = {
  id: "gancho-a",
  momento: "gancho",
  nombre: "Contador y PDF clonado",
  tipo: "datos",
  beats: BEATS,
  Componente: GanchoA,
  notas: [
    "(en silencio; clic para arrancar el contador)",
    "(2 s de silencio mirando el contador)",
    "En los cinco segundos que llevo aquí parado, en México ocurrieron más de 50 mil intentos de ciberataque.",
    "Y aun así, para inscribirnos a este hackathon, los cinco subimos identificación oficial, CURP y comprobante de domicilio en un PDF.",
    "Una pregunta: ¿cuántas copias de sus documentos tiene hoy el gobierno del estado?",
    "Nadie lo sabe. Y cada copia es una fuga esperando ocurrir.",
  ],
};
