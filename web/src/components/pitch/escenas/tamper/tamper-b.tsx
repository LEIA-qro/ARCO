"use client";
/**
 * tamper-b · Dos cadenas con hilos (ui).
 *
 * La bitácora de SEJUVE arriba y la de Finanzas abajo, cada una con su cinta (la `Cinta` local, copia
 * de `ChainRibbon`). Un hilo une cada respuesta de Finanzas con la entrada de SEJUVE del mismo tx_id: son
 * dos, el intento de hoy (seq 22) y uno anterior (seq 10). Se borra la 22: su hilo queda colgando. El
 * barrido del verificador parte la cadena de SEJUVE en la 23, y del lado de Finanzas queda una entrada
 * sin pareja. Las dos lecturas de la voz, una en cada cinta.
 *
 * Es la vista nueva que proponía la idea (dos ChainRibbon + hilos): no existe en el panel. Las parejas,
 * la ruptura y la conciliación salen de `bitacora.ts` (SHA-256 real); nada se dibuja a mano.
 */
import { motion } from "motion/react";
import { useRef } from "react";
import { useCuadro, useValor } from "../../motor/contexto";
import { clamp01, mezcla } from "../../motor/curvas";
import { Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FINANZAS, SEJUVE, SEQ, conciliar, sinEntrada, verificar } from "./bitacora";
import { Cinta, centroX, ejeY, medioAlto } from "./cinta";

const BEATS = [
  { dur: 1.6, hold: 1 }, //   0 · las dos cintas y sus hilos
  { dur: 1.4, hold: 0.8 }, // 1 · se borra la 22: su hilo cuelga
  { dur: 1.8 }, //            2 · el barrido de SEJUVE (encadena)
  { dur: 1.0, hold: 1.5 }, // 3 · ruptura arriba, sin pareja abajo; pausa para leer
] as const;

const PRIMERA = 9;
const SEQS = Array.from({ length: SEQ.ultima - PRIMERA + 1 }, (_, i) => PRIMERA + i);
const PASO = 96;
const X = 1920 - 96 - PASO * SEQS.length;
const Y_S = 236;
const Y_F = 664;
const col = (seq: number) => seq - PRIMERA;

const BORRADA = sinEntrada(SEQ.rechazo);
const R = verificar(BORRADA);
const SIN_PAREJA = conciliar(BORRADA);

// cada entrada de Finanzas va bajo la de SEJUVE que le corresponde (respuesta del mismo tx_id)
const PAREJAS = FINANZAS.map((f) => ({ f: f.seq, s: SEJUVE.find((e) => e.tx_id === f.tx_id && e.decision !== "sent")!.seq }));
const BLOQUEOS_S = PAREJAS.map((p) => p.s);

const borra = (c: Cuadro) => c.rampa(1, 0.1, 0.6, "inOut");
const cuelga = (c: Cuadro) => c.rampa(1, 0.35, 1.4, "out");
const TOPE = (col(R.breakAt!) + 1) / (SEQS.length + 2);
const barrido = (c: Cuadro) => (c.p(3) > 0 || c.p(2) === 0 ? -1 : TOPE * c.rampa(2, 0, 1.8, "lineal"));
const rompe = (c: Cuadro) => c.rampa(3, 0, 0.45);

const Y_ARRIBA = ejeY(Y_S, PASO) + medioAlto(PASO) + 62; // debajo de los números de SEJUVE
const Y_ABAJO = ejeY(Y_F, PASO) - medioAlto(PASO) - 6;

/** el hilo de una pareja; si `suelto`, su punta de arriba cae y se curva */
function Hilo({ x, i, suelto }: { x: number; i: number; suelto: boolean }) {
  const ruta = useRef<SVGPathElement>(null);
  const punta = useRef<SVGCircleElement>(null);
  useCuadro((c) => {
    const el = ruta.current;
    if (!el) return;
    const dibuja = c.rampa(0, 0.7 + i * 0.15, 1.4 + i * 0.15, "inOut");
    const s = suelto ? cuelga(c) : 0;
    const top = { x: mezcla(x, x - 150, s), y: mezcla(Y_ARRIBA, Y_ABAJO - 110, s) };
    const ctrl = { x: mezcla(x, x + 30, s), y: mezcla((Y_ARRIBA + Y_ABAJO) / 2, Y_ABAJO - 10, s) };
    el.setAttribute("d", `M ${x} ${Y_ABAJO} Q ${ctrl.x} ${ctrl.y} ${top.x} ${top.y}`);
    el.style.strokeDashoffset = String(1 - dibuja);
    const p = punta.current;
    if (p) {
      p.setAttribute("cx", String(top.x));
      p.setAttribute("cy", String(top.y));
      p.style.opacity = String(clamp01(s * 3));
    }
  });
  return (
    <>
      <path ref={ruta} fill="none" stroke="var(--signal)" strokeWidth={4} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" />
      {suelto && <circle ref={punta} r={9} fill="var(--signal)" style={{ opacity: 0 }} />}
    </>
  );
}

function Rotulos() {
  const ruptura = useValor((c) => c.rampa(3, 0.2, 0.7));
  const rupturaY = useValor((c) => mezcla(12, 0, c.rampa(3, 0.2, 0.7)));
  const pareja = useValor((c) => c.rampa(3, 0.45, 0.95));
  const parejaY = useValor((c) => mezcla(12, 0, c.rampa(3, 0.45, 0.95)));
  return (
    <>
      <p className="absolute text-[36px] leading-none font-semibold" style={{ left: 96, top: ejeY(Y_S, PASO) - 18 }}>
        SEJUVE
      </p>
      <p className="absolute text-[36px] leading-none font-semibold" style={{ left: 96, top: ejeY(Y_F, PASO) - 18 }}>
        Finanzas
      </p>
      <motion.p className="absolute text-right text-[64px] leading-none font-semibold tracking-tight" style={{ right: 1920 - X - PASO * SEQS.length, top: Y_S - 100, opacity: ruptura, y: rupturaY }}>
        Ruptura en seq {R.breakAt}
      </motion.p>
      <motion.p className="absolute text-right text-[64px] leading-none font-semibold tracking-tight" style={{ right: 1920 - X - PASO * SEQS.length, top: Y_F + 150, opacity: pareja, y: parejaY }}>
        {SIN_PAREJA.length} entrada sin pareja
      </motion.p>
    </>
  );
}

function TamperB() {
  const s = useValor((c) => c.rampa(0, 0, 0.6));
  const f = useValor((c) => c.rampa(0, 0.3, 0.9));
  return (
    <div className="absolute inset-0 bg-background">
      <svg className="absolute inset-0" width={1920} height={1080} aria-hidden="true">
        {PAREJAS.map((p, i) => (
          <Hilo key={p.f} x={centroX(X, PASO, col(p.s))} i={i} suelto={p.s === SEQ.rechazo} />
        ))}
      </svg>
      <motion.div className="absolute inset-0" style={{ opacity: s }}>
        <Cinta nombre="sejuve" seqs={SEQS} x={X} y={Y_S} paso={PASO} bloqueo={BLOQUEOS_S} etiquetas={[...BLOQUEOS_S, SEQ.despues, SEQ.ultima]} borrada={SEQ.rechazo} borra={borra} rota={R.breakAt!} rompe={rompe} barrido={barrido} textoBorrada="" />
      </motion.div>
      <motion.div className="absolute inset-0" style={{ opacity: f }}>
        <Cinta nombre="finanzas" seqs={PAREJAS.map((p) => p.f)} columnas={PAREJAS.map((p) => col(p.s))} totalColumnas={SEQS.length} x={X} y={Y_F} paso={PASO} bloqueo={PAREJAS.map((p) => p.f)} etiquetas={PAREJAS.map((p) => p.f)} />
      </motion.div>
      <Rotulos />
      <Rotulo />
    </div>
  );
}

export const tamperB: Escena = {
  id: "tamper-b",
  momento: "tamper",
  nombre: "Dos cadenas con hilos",
  tipo: "ui",
  beats: BEATS,
  Componente: TamperB,
  notas: [
    "Cada consulta queda en dos bitácoras: la de quien pregunta y la de quien responde. ¿Y si alguien intenta borrar ese registro?",
    "(clic) Lo borra en SEJUVE…",
    "…y en cuanto se verifica:",
    "la cadena se rompe y la bitácora de Finanzas ya no coincide. (1.5 s de silencio)",
  ],
};
