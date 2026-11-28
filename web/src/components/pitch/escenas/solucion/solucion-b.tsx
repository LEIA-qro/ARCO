"use client";
/**
 * solucion-b · Terminal que se traduce (híbrida: diagrama).
 *
 * Una línea: tarjeta → terminal → banco. Sale la pregunta al banco y regresa «aprobado» (neutro: es el
 * banco). En el mismo lugar cada objeto se vuelve su par en ARCO: CURP, SEJUVE, Registro Civil. Sobre
 * la flecha aparece «fundamento legal» y el «aprobado» se vuelve «sí · firmado» (el verde de la firma
 * aparece SOLO ahí). Al final, la frase que corrige el guion: el DOCUMENTO nunca sale de su dueño.
 */
import { BadgeCheck, Building2, IdCard, Landmark } from "lucide-react";
import { motion, type MotionValue } from "motion/react";
import type { ReactNode } from "react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro, Escena } from "../../tipos";
import { Banco, MARINO, Tarjeta } from "./comun";

const BEATS = [
  { dur: 2.8, hold: 4 }, //   0 · la analogía corre: tarjeta, terminal, banco, regresa «aprobado»
  { dur: 1.4, hold: 5 }, //   1 · cada objeto cambia de nombre
  { dur: 1.2, hold: 5 }, //   2 · fundamento legal; «aprobado» → «sí · firmado»
  { dur: 0.9, hold: 2.5 }, // 3 · el documento nunca sale de su dueño
] as const;

const Y = 430; // eje de los objetos
const X = [330, 880, 1590] as const;
const MEDIO = 120; // medio ancho de un objeto
const L1 = { a: X[0] + MEDIO + 20, b: X[1] - MEDIO - 20 } as const;
const L2 = { a: X[1] + MEDIO + 20, b: X[2] - MEDIO - 20 } as const;
const MID2 = (L2.a + L2.b) / 2;

const traduce = (c: Cuadro) => c.rampa(1, 0, 1.0, "inOut");

/** un objeto: dibujo de la analogía que se funde con el de ARCO, y su nombre que cambia */
function Objeto({ x, i, antes, despues, nombre, nuevo, mono }: { x: number; i: number; antes: ReactNode; despues: ReactNode; nombre: string; nuevo: string; mono?: boolean }) {
  const entra = useValor((c) => c.rampa(0, i * 0.25, i * 0.25 + 0.5));
  const y = useValor((c) => mezcla(24, 0, c.rampa(0, i * 0.25, i * 0.25 + 0.6)));
  const a = useValor((c) => 1 - traduce(c));
  const b = useValor((c) => traduce(c));
  const sa = useValor((c) => mezcla(1, 0.85, traduce(c)));
  const sb = useValor((c) => mezcla(1.15, 1, traduce(c)));
  return (
    <motion.div className="absolute w-[400px]" style={{ left: x - 200, top: Y - 120, opacity: entra, y }}>
      <div className="relative h-[240px]">
        <motion.div className="absolute inset-0 grid place-items-center text-foreground/80" style={{ opacity: a, scale: sa }}>
          {antes}
        </motion.div>
        <motion.div className={`absolute inset-0 grid place-items-center ${MARINO}`} style={{ opacity: b, scale: sb }}>
          {despues}
        </motion.div>
      </div>
      <div className="relative mt-8 h-[60px] text-center text-[52px] leading-none font-semibold tracking-tight">
        <motion.span className="absolute inset-x-0 text-muted-foreground" style={{ opacity: a }}>
          {nombre}
        </motion.span>
        <motion.span className={`absolute inset-x-0 text-foreground ${mono ? "font-mono" : ""}`} style={{ opacity: b }}>
          {nuevo}
        </motion.span>
      </div>
    </motion.div>
  );
}

/** una línea que se dibuja de izquierda a derecha */
function Linea({ a, b, p }: { a: number; b: number; p: MotionValue<number> }) {
  return <motion.div className="absolute h-[6px] origin-left rounded-full bg-muted-foreground/40" style={{ left: a, top: Y - 3, width: b - a, scaleX: p }} />;
}

function Pastilla({ children, className }: { children: ReactNode; className: string }) {
  return <span className={`inline-flex items-center gap-3 rounded-full px-8 py-4 text-[44px] leading-none font-semibold whitespace-nowrap ${className}`}>{children}</span>;
}

function SolucionB() {
  const l1 = useValor((c) => c.rampa(0, 0.3, 0.8, "inOut"));
  const l2 = useValor((c) => c.rampa(0, 0.55, 1.05, "inOut"));
  // la pregunta va al banco (punto) y regresa la respuesta (pastilla)
  const ida = (c: Cuadro) => c.rampa(0, 1.0, 1.7, "inOut");
  const puntoX = useValor((c) => mezcla(L2.a, L2.b, ida(c)));
  const puntoO = useValor((c) => (ida(c) > 0 && ida(c) < 1 ? 1 : 0));
  const vuelta = (c: Cuadro) => c.rampa(0, 1.8, 2.7, "out");
  const pastillaX = useValor((c) => mezcla(L2.b - MID2, 0, vuelta(c)));
  const pastillaO = useValor((c) => c.rampa(0, 1.8, 2.1, "lineal"));
  const aprobado = useValor((c) => 1 - c.rampa(2, 0.3, 0.9, "inOut"));
  const firmado = useValor((c) => c.rampa(2, 0.3, 0.9, "inOut"));
  const firmadoS = useValor((c) => mezcla(0.9, 1, c.rampa(2, 0.3, 1.1)) * (1 + 0.06 * Math.sin(Math.PI * c.rampa(2, 0.6, 1.2, "lineal"))));
  const fundamento = useValor((c) => c.rampa(2, 0, 0.6));
  const fundamentoY = useValor((c) => mezcla(16, 0, c.rampa(2, 0, 0.6)));
  const frase = useValor((c) => c.rampa(3, 0, 0.8));
  const fraseY = useValor((c) => mezcla(24, 0, c.rampa(3, 0, 0.8)));

  return (
    <div className="absolute inset-0 bg-background">
      <Linea a={L1.a} b={L1.b} p={l1} />
      <Linea a={L2.a} b={L2.b} p={l2} />
      <motion.span className="absolute size-[28px] rounded-full bg-signal" style={{ left: -14, top: Y - 14, x: puntoX, opacity: puntoO }} />

      <Objeto x={X[0]} i={0} antes={<Tarjeta ancho={250} />} despues={<IdCard className="size-[220px]" strokeWidth={1.25} />} nombre="tarjeta" nuevo="CURP" />
      <Objeto
        x={X[1]}
        i={1}
        antes={
          <svg viewBox="0 0 150 210" width={150} height={210} aria-hidden="true">
            <rect x="4" y="4" width="142" height="202" rx="22" className="fill-card stroke-current" strokeWidth="6" />
            <rect x="22" y="22" width="106" height="70" rx="10" className="fill-current" opacity="0.25" />
            {[0, 1, 2].map((r) => [0, 1, 2].map((k) => <rect key={`${r}${k}`} x={24 + k * 36} y={110 + r * 28} width="26" height="16" rx="5" className="fill-current" opacity="0.45" />))}
          </svg>
        }
        despues={<Building2 className="size-[220px]" strokeWidth={1.25} />}
        nombre="terminal"
        nuevo="SEJUVE"
      />
      <Objeto x={X[2]} i={2} antes={<Banco ancho={220} />} despues={<Landmark className="size-[220px]" strokeWidth={1.25} />} nombre="banco" nuevo="Registro Civil" />

      {/* sobre la flecha: el fundamento */}
      <motion.p className="absolute w-[420px] text-center text-[36px] leading-none text-signal" style={{ left: MID2 - 210, top: Y - 74, opacity: fundamento, y: fundamentoY }}>
        fundamento legal
      </motion.p>

      {/* bajo la flecha: la respuesta */}
      <motion.div className="absolute grid w-[480px] place-items-center" style={{ left: MID2 - 240, top: Y + 36, x: pastillaX, opacity: pastillaO }}>
        <motion.div className="col-start-1 row-start-1" style={{ opacity: aprobado }}>
          <Pastilla className="border-[3px] border-border bg-muted text-foreground">aprobado</Pastilla>
        </motion.div>
        <motion.div className="col-start-1 row-start-1" style={{ opacity: firmado, scale: firmadoS }}>
          <Pastilla className="bg-ok/15 text-ok">
            <BadgeCheck className="size-[44px]" aria-hidden="true" />
            sí · firmado
          </Pastilla>
        </motion.div>
      </motion.div>

      <motion.p className="absolute inset-x-0 top-[800px] text-center text-[64px] leading-none font-semibold tracking-tight" style={{ opacity: frase, y: fraseY }}>
        El documento nunca sale de su dueño.
      </motion.p>
    </div>
  );
}

export const solucionB: Escena = {
  id: "solucion-b",
  momento: "solucion",
  nombre: "Terminal que se traduce",
  tipo: "hibrida",
  beats: BEATS,
  Componente: SolucionB,
  notas: [
    "Les presentamos ARCO. Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un «aprobado» del banco.",
    "Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: consulta a la dependencia dueña del dato…",
    "…con un fundamento legal registrado, y recibe solo un «sí» firmado.",
    "El documento nunca sale de su dueño.",
  ],
};
