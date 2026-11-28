"use client";
/**
 * tamper-e · Mapa de canto (mundo).
 *
 * El mapa compartido queda como terminó el bloqueo (la cerca de Finanzas arriba) y se inclina hasta
 * quedar casi de canto: debajo aparecen dos estratos, la bitácora de SEJUVE y la de Finanzas (lo que no
 * se ve en el mapa porque borrar no emite ningún evento). Se borra la 22 en el estrato de SEJUVE, el
 * verificador lo recorre y el estrato se parte en la 23; el de Finanzas sigue entero con su entrada.
 *
 * El mapa no se toca: `MapaPitch` en un instante fijo del guion y un solo `transform` 3D sobre su caja.
 * Los estratos son la `Cinta` local con los datos de `bitacora.ts`.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { CREDITO_MAPA, Fuente, MapaPitch, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FINANZAS, SEJUVE, SEQ, sinEntrada, verificar } from "./bitacora";
import { Cinta, centroX, ejeY } from "./cinta";

const BEATS = [
  { dur: 1.0, hold: 0.8 }, // 0 · el mapa como quedó tras el bloqueo
  { dur: 1.8, hold: 1 }, //   1 · se inclina de canto; debajo, los dos estratos
  { dur: 1.2, hold: 0.6 }, // 2 · se borra la 22
  { dur: 1.6 }, //            3 · el barrido parte el estrato de SEJUVE (encadena)
  { dur: 0.9, hold: 1.5 }, // 4 · «Ruptura en seq 23»; pausa para leer
] as const;

// guion del mapa: la consulta a Finanzas ya cayó con la cerca arriba (bloqueo-b termina en 18.3 s)
const INSTANTE = 18.3;

const PRIMERA = 9;
const SEQS = Array.from({ length: SEQ.ultima - PRIMERA + 1 }, (_, i) => PRIMERA + i);
const PASO = 96;
const X = (1920 - PASO * SEQS.length) / 2;
const col = (seq: number) => seq - PRIMERA;
const R = verificar(sinEntrada(SEQ.rechazo));
const PAREJAS = FINANZAS.map((f) => ({ f: f.seq, s: SEJUVE.find((e) => e.tx_id === f.tx_id && e.decision !== "sent")!.seq }));

const ESTRATO = { alto: 210, sejuve: 400, finanzas: 640 } as const;

const inclina = (c: Cuadro) => c.rampa(1, 0, 1.8, "inOut");
const borra = (c: Cuadro) => c.rampa(2, 0.2, 0.8, "inOut");
const TOPE = (col(R.breakAt!) + 1) / (SEQS.length + 2);
const barrido = (c: Cuadro) => (c.p(4) > 0 || c.p(3) === 0 ? -1 : TOPE * c.rampa(3, 0, 1.6, "lineal"));
const rompe = (c: Cuadro) => c.rampa(4, 0, 0.45);

function Estrato({ y, nombre, i, children }: { y: number; nombre: string; i: number; children: React.ReactNode }) {
  const o = useValor((c) => c.rampa(1, 0.6 + i * 0.25, 1.4 + i * 0.25));
  const dy = useValor((c) => mezcla(90, 0, c.rampa(1, 0.6 + i * 0.25, 1.4 + i * 0.25)));
  return (
    <motion.div className="absolute inset-x-0" style={{ top: y, height: ESTRATO.alto, opacity: o, y: dy }}>
      {/* la capa: cara de arriba más clara y frente, como el canto de la placa */}
      <div className="absolute inset-x-[96px] top-0 h-6 rounded-t-[18px] bg-muted-foreground/25" aria-hidden="true" />
      <div className="absolute inset-x-[96px] top-6 bottom-0 rounded-b-[18px] bg-muted" aria-hidden="true" />
      <p className="absolute text-[32px] leading-none font-semibold" style={{ left: 128, top: 40 }}>
        {nombre}
      </p>
      {children}
    </motion.div>
  );
}

function Grieta() {
  // la fisura baja por el frente del estrato de SEJUVE donde se partió la 23
  const x = centroX(X, PASO, col(R.breakAt!));
  const largo = useValor((c) => rompe(c));
  return (
    <motion.svg className="absolute" style={{ left: x - 30, top: ESTRATO.sejuve + 106, scaleY: largo, originY: 0 }} width={60} height={84} viewBox="0 0 60 166" preserveAspectRatio="none" aria-hidden="true">
      <polyline points="30,0 22,30 36,58 20,96 34,128 26,166" fill="none" stroke="var(--foreground)" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
    </motion.svg>
  );
}

function TamperE() {
  const rot = useValor((c) => mezcla(0, 62, inclina(c)));
  const sube = useValor((c) => mezcla(0, -360, inclina(c)));
  const esc = useValor((c) => mezcla(1, 0.9, inclina(c)));
  const entra = useValor((c) => c.rampa(0, 0, 0.6));
  // de canto, la maqueta (con luz propia) baja para que manden los estratos
  const mapa = useValor((c) => c.rampa(0, 0, 0.6) * mezcla(1, 0.6, inclina(c)));
  const ruptura = useValor((c) => c.rampa(4, 0.2, 0.7));
  const rupturaY = useValor((c) => mezcla(12, 0, c.rampa(4, 0.2, 0.7)));
  const yCinta = 146 - ejeY(0, PASO);
  return (
    <div className="absolute inset-0 overflow-hidden bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: mapa, rotateX: rot, y: sube, scale: esc, transformPerspective: 2200, originY: 0.5 }}>
        <MapaPitch instante={() => INSTANTE} zona={(w, h) => ({ x0: 160, x1: w - 160, y0: 120, y1: h - 140 })} atribucion={false} />
      </motion.div>

      <Estrato y={ESTRATO.sejuve} nombre="SEJUVE" i={0}>
        <Cinta nombre="sejuve" seqs={SEQS} x={X} y={yCinta} paso={PASO} bloqueo={PAREJAS.map((p) => p.s)} etiquetas={[SEQ.rechazo, R.breakAt!]} borrada={SEQ.rechazo} borra={borra} rota={R.breakAt!} rompe={rompe} barrido={barrido} textoBorrada="" />
      </Estrato>
      <Estrato y={ESTRATO.finanzas} nombre="Finanzas" i={1}>
        <Cinta nombre="finanzas" seqs={PAREJAS.map((p) => p.f)} columnas={PAREJAS.map((p) => col(p.s))} totalColumnas={SEQS.length} x={X} y={yCinta} paso={PASO} bloqueo={PAREJAS.map((p) => p.f)} />
      </Estrato>
      <Grieta />

      <motion.p className="absolute text-right text-[64px] leading-none font-semibold tracking-tight" style={{ right: 128, top: ESTRATO.sejuve + 40, opacity: ruptura, y: rupturaY }}>
        Ruptura en seq {R.breakAt}
      </motion.p>
      <Rotulo />
      {/* el crédito del mapa del fondo: fuera de la capa inclinada, en la esquina como todas las referencias */}
      <motion.div style={{ opacity: entra }}>
        <Fuente esquina="abajo-derecha">{CREDITO_MAPA}</Fuente>
      </motion.div>
    </div>
  );
}

export const tamperE: Escena = {
  id: "tamper-e",
  momento: "tamper",
  nombre: "Mapa de canto",
  tipo: "mundo",
  beats: BEATS,
  Componente: TamperE,
  notas: [
    "El intento quedó registrado en las dos bitácoras.",
    "Debajo del mapa, cada dependencia lleva la suya.",
    "¿Y si alguien intenta borrar ese registro? (clic)",
    "En cuanto se verifica…",
    "…la cadena se rompe y la de Finanzas ya no coincide. (1.5 s de silencio)",
  ],
};
