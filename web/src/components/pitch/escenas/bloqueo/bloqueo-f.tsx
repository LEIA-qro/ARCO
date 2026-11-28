"use client";
/**
 * bloqueo-f · El poste de Finanzas se cierra (mundo).
 *
 * Dos postes, de perfil y en grande, con las marcas del mapa (poste, cabeza, huella): SEJUVE y
 * Finanzas. No dibuja el estado (eso solo lo hace `components/mapa`). La consulta, el mismo rombo
 * sellado del mapa, va en línea recta (sin arco: no hay política entre los dos) y LLEGA a Finanzas.
 * Ahí el anillo de Finanzas se cierra, la cabeza pasa al disco con barra (el glifo de «bloqueo» del
 * mapa) y el rombo cae. Al final, una línea roja entra a la vez en la bitácora de cada lado.
 *
 * Desvío: la idea decía «como un candado»; el candado ya significa «cifrado» en el pitch, así que el
 * cierre es un anillo (la cerca vista de frente), no un candado.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";

const BEATS = [
  { dur: 1.0, hold: 1 }, //   0 · los dos postes
  { dur: 1.6 }, //            1 · sale la consulta y llega a Finanzas (encadena)
  { dur: 1.2, hold: 1 }, //   2 · el anillo se cierra, la consulta cae
  { dur: 1.0, hold: 2.5 }, // 3 · una línea en cada bitácora
] as const;

const SUELO = 640;
const CABEZA = 400;
const R = 46;
const ANILLO = 84;
const SEJ = 560;
const FIN = 1360;
/** donde el rombo choca con el anillo de Finanzas */
const TOPE = FIN - ANILLO - 18;

/** avance del rombo: sale de SEJUVE y llega al anillo justo cuando termina el beat 1 */
const viaje = (c: Cuadro) => c.rampa(1, 0.15, 1.6, "inOut");
/** el anillo se cierra en el último tramo del viaje y queda cerrado */
const cierre = (c: Cuadro) => c.rampa(1, 1.0, 1.6, "out");

function Poste({ x, nombre, children }: { x: number; nombre: string; children?: React.ReactNode }) {
  return (
    <g>
      <ellipse cx={x} cy={SUELO} rx={48} ry={14} className="fill-none stroke-muted-foreground/50" strokeWidth={3} />
      <ellipse cx={x + 22} cy={SUELO + 6} rx={30} ry={8} className="fill-black/50" />
      <line x1={x} y1={SUELO} x2={x} y2={CABEZA + R} className="stroke-muted-foreground" strokeWidth={6} strokeLinecap="round" />
      {children}
      <text x={x} y={SUELO + 92} textAnchor="middle" className="fill-foreground text-[40px] font-semibold tracking-[0.04em]">
        {nombre}
      </text>
    </g>
  );
}

/** una bitácora de cuatro renglones; el de arriba entra en rojo en el beat 3 */
function Bitacora({ x }: { x: number }) {
  const nuevo = useValor((c) => c.rampa(3, 0.15, 0.7));
  const baja = useValor((c) => mezcla(0, 22, c.rampa(3, 0.15, 0.7)));
  const anchos = [150, 120, 160];
  return (
    <g transform={`translate(${x - 90} ${SUELO + 140})`}>
      <motion.g style={{ y: baja }}>
        {anchos.map((w, i) => (
          <rect key={i} x={0} y={i * 22} width={w} height={8} rx={4} className="fill-muted-foreground/40" />
        ))}
      </motion.g>
      <motion.rect x={0} y={0} width={180} height={8} rx={4} className="fill-blocked" style={{ opacity: nuevo }} />
      <text x={90} y={124} textAnchor="middle" className="fill-muted-foreground text-[28px]">
        bitácora
      </text>
    </g>
  );
}

function Escenario() {
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  // el rombo: viaja, choca, rebota un poco y cae al suelo
  const rx = useValor((c) => mezcla(SEJ + R + 30, TOPE, viaje(c)) - 46 * c.rampa(2, 0, 0.5, "out"));
  const ry = useValor((c) => CABEZA + mezcla(0, SUELO - CABEZA - 18, c.rampa(2, 0.15, 0.9, "in")));
  const rot = useValor((c) => 110 * c.rampa(2, 0.1, 0.9, "in"));
  const ro = useValor((c) => (c.p(1) > 0 ? c.rampa(1, 0.1, 0.3, "lineal") : 0) * (1 - c.rampa(2, 0.7, 1.1, "lineal")));
  // la línea: punteada neutra mientras viaja; se vuelve roja al chocar
  const linea = useValor((c) => c.rampa(1, 0, 0.4, "lineal"));
  const lineaRoja = useValor((c) => c.rampa(2, 0, 0.4, "lineal"));
  const anillo = useValor((c) => cierre(c));
  const anilloO = useValor((c) => (c.p(1) > 0 ? c.rampa(1, 1.05, 1.2, "lineal") : 0));
  const glifo = useValor((c) => c.rampa(2, 0, 0.3, "lineal"));
  const neutra = useValor((c) => 1 - c.rampa(2, 0, 0.3, "lineal"));
  return (
    <motion.svg viewBox={`0 0 ${ZONA.ancho} ${ZONA.alto}`} className="absolute inset-0 size-full" style={{ opacity: entra }} aria-hidden="true">
      <motion.line x1={SEJ + R + 12} y1={CABEZA} x2={TOPE} y2={CABEZA} className="stroke-muted-foreground/60" strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" style={{ opacity: linea }} />
      <motion.line x1={SEJ + R + 12} y1={CABEZA} x2={TOPE} y2={CABEZA} className="stroke-blocked/80" strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" style={{ opacity: lineaRoja }} />

      <Poste x={SEJ} nombre="SEJUVE">
        <circle cx={SEJ} cy={CABEZA} r={R} className="fill-brand-3" stroke="var(--background)" strokeWidth={6} />
      </Poste>

      <Poste x={FIN} nombre="FINANZAS">
        <motion.circle cx={FIN} cy={CABEZA} r={R} className="fill-foreground" stroke="var(--background)" strokeWidth={6} style={{ opacity: neutra }} />
        <motion.g style={{ opacity: glifo }}>
          <circle cx={FIN} cy={CABEZA} r={R} className="fill-blocked" stroke="var(--background)" strokeWidth={6} />
          <rect x={FIN - 24} y={CABEZA - 6} width={48} height={12} rx={3} fill="var(--background)" />
        </motion.g>
        {/* el anillo se cierra alrededor de la cabeza: la frontera de Finanzas */}
        <motion.circle
          cx={FIN}
          cy={CABEZA}
          r={ANILLO}
          fill="none"
          className="stroke-blocked"
          strokeWidth={8}
          strokeLinecap="round"
          transform={`rotate(180 ${FIN} ${CABEZA})`}
          style={{ pathLength: anillo, opacity: anilloO }}
        />
      </Poste>

      <motion.g style={{ x: rx, y: ry, rotate: rot, opacity: ro }}>
        <polygon points="0,-24 24,0 0,24 -24,0" className="fill-brand-3" stroke="var(--background)" strokeWidth={4} strokeLinejoin="round" />
        <circle cx={0} cy={0} r={6} fill="var(--background)" />
      </motion.g>

      <Bitacora x={SEJ} />
      <Bitacora x={FIN} />
    </motion.svg>
  );
}

function BloqueoF() {
  const titulo = useValor((c) => c.rampa(2, 0.3, 1.0));
  const tituloY = useValor((c) => mezcla(20, 0, c.rampa(2, 0.3, 1.0)));
  return (
    <div className="absolute inset-0 bg-background">
      <Escenario />
      <motion.div className="absolute" style={{ left: ZONA.margen, top: ZONA.margen + 24, opacity: titulo, y: tituloY }}>
        <p className="text-[96px] leading-none font-semibold tracking-tight">Finanzas la rechaza.</p>
        <p className="mt-6 font-mono text-[28px] text-muted-foreground">POLICY_NO_PURPOSE</p>
      </motion.div>
      <Rotulo />
    </div>
  );
}

export const bloqueoF: Escena = {
  id: "bloqueo-f",
  momento: "bloqueo",
  nombre: "Poste que se cierra",
  tipo: "mundo",
  beats: BEATS,
  Componente: BloqueoF,
  notas: [
    "Ahora, aunque alguien manipule el sistema de SEJUVE y le pregunte a Finanzas si esta persona tiene adeudos con el estado…",
    "(clic) …la consulta llega a Finanzas…",
    "…y Finanzas la rechaza: SEJUVE no tiene fundamento legal. Ningún dato salió de Finanzas.",
    "El intento quedó registrado en ambas bitácoras.",
  ],
};
