"use client";
/**
 * tamper-d · Alterar en vez de borrar (ui).
 *
 * Cinco entradas de la bitácora de SEJUVE en filas grandes (seq, consulta, decisión, hash). Alguien
 * cambia la decisión del rechazo, «Bloqueó» → «Respondió», sin poder recalcular un hash que cuadre con la
 * cadena. La verificación recalcula el SHA-256 de cada entrada (de verdad, `bitacora.ts`): en la 22 ya no
 * da el que tenía guardado y la cadena se rompe ahí mismo. Abajo, la fila de la bitácora de Finanzas de
 * esa misma consulta sigue diciendo «Bloqueó».
 *
 * Desvíos honestos respecto de la idea: es la forma de la pieza `Cadena` de cs/landing-5 (no se puede
 * importar desde otra rama), con datos de `bitacora.ts`; la decisión se dice como en el panel
 * («Bloqueó» / «Respondió» / «Enviada»), nunca un sí/no (la bitácora no guarda el valor). La fila de
 * Finanzas se muestra como hecho, sin decir que la conciliación lo «detectó»: con la cadena rota en la 22,
 * ni `verify.py` ni el panel comparan esa decisión; lo detecta la cadena.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { nodeLabel } from "@/lib/arco/labels";
import { useDiscreto, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { CursorFantasma, Rotulo, escrito, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FINANZAS, SEJUVE, SEQ, alterada, hashDe, verificar, type Entrada } from "./bitacora";

const BEATS = [
  { dur: 0.8, hold: 1 }, //   0 · la bitácora
  { dur: 2.0, hold: 0.8 }, // 1 · «Bloqueó» → «Respondió»
  { dur: 1.6 }, //            2 · el verificador recalcula hashes (encadena)
  { dur: 0.9, hold: 1.2 }, // 3 · «Ruptura en seq 22»
  { dur: 0.9, hold: 1.5 }, // 4 · la fila de Finanzas; pausa para leer
] as const;

const FILAS = SEJUVE.filter((e) => e.seq >= SEQ.ultima - 4);
const ALTERADA = alterada(SEQ.rechazo);
const R = verificar(ALTERADA);
const RECALC = (() => {
  const { hash: _h, ...resto } = ALTERADA.find((e) => e.seq === SEQ.rechazo)!;
  void _h;
  return hashDe(resto);
})();
const ORIGINAL = SEJUVE.find((e) => e.seq === SEQ.rechazo)!;
const DE_FINANZAS = FINANZAS.find((f) => f.tx_id === ORIGINAL.tx_id)!;

const NUEVO = "Respondió";
const decision = (e: Entrada) => (e.decision === "sent" ? "Enviada" : e.decision === "deny" ? "Bloqueó" : "Respondió");
const consulta = (e: Entrada, quien: string) => `${e.direction === "out" ? "→" : "←"} ${quien}`;

// geometría (px desde el margen izquierdo)
const COL = { seq: 0, consulta: 170, decision: 720, hash: 1180 } as const;
const Y0 = 190;
const ALTO = 92;
const yFila = (i: number) => Y0 + i * ALTO;
const I_ALT = FILAS.findIndex((e) => e.seq === SEQ.rechazo);

const CLIC = 0.55;
const T_ESCRIBE = 0.85;
const RUTA: Parada[] = [
  { x: 1300, y: 1150, t: 0 },
  { ancla: '[data-celda="alterada"]', dx: 10, dy: 8, t: 0.5 },
  { ancla: '[data-celda="alterada"]', dx: 10, dy: 8, t: CLIC, clic: true },
  { ancla: '[data-celda="alterada"]', dx: 10, dy: 8, t: 1.3 },
  { x: 1500, y: 1150, t: 2.0 },
];

/** contenido de la celda que se edita: cambia solo cuando el guion lo dice */
function celda(c: Cuadro): string {
  if (c.p(2) > 0) return `=${NUEVO}`;
  if (c.p(1) === 0) return "Bloqueó";
  const s = c.en(1);
  if (s < CLIC) return "Bloqueó";
  if (s < T_ESCRIBE) return "sel";
  return `=${escrito(NUEVO, s - T_ESCRIBE, 14)}`;
}

function Decision() {
  const k = useDiscreto(celda);
  if (k === "Bloqueó") return <span className="text-blocked">Bloqueó</span>;
  if (k === "sel") return <span className="rounded-md bg-signal/35 px-1 text-blocked">Bloqueó</span>;
  return (
    <span>
      {k.slice(1)}
      {k.length - 1 < NUEVO.length && <span className="ml-0.5 inline-block h-[1em] w-[3px] translate-y-[0.12em] bg-current" aria-hidden="true" />}
    </span>
  );
}

function Hash({ e, i }: { e: Entrada; i: number }) {
  const alt = e.seq === SEQ.rechazo;
  // el recálculo baja fila por fila; en la alterada sale el hash que da hoy, distinto del guardado
  const visto = useValor((c) => (alt ? c.rampa(2, 0.25 + i * 0.25, 0.45 + i * 0.25) : 0));
  return (
    <span className="relative inline-flex items-baseline gap-5 font-mono text-[34px] tabular-nums">
      <span className="relative text-muted-foreground">
        {e.hash.slice(0, 8)}
        {alt && <motion.span className="absolute inset-x-0 top-1/2 h-[3px] origin-left bg-foreground" style={{ scaleX: visto }} aria-hidden="true" />}
      </span>
      {alt && (
        <motion.span className="inline-flex items-baseline gap-5" style={{ opacity: visto }}>
          <span className="font-sans">≠</span>
          <span className="rounded-md bg-foreground px-2 text-background">{RECALC.slice(0, 8)}</span>
        </motion.span>
      )}
    </span>
  );
}

function Fila({ e, i }: { e: Entrada; i: number }) {
  const alt = e.seq === SEQ.rechazo;
  const despues = useValor((c) => (i > I_ALT ? mezcla(1, 0.35, c.rampa(3, 0, 0.5)) : 1));
  return (
    <motion.div className="absolute inset-x-0 border-b-2 border-border" style={{ top: yFila(i), height: ALTO, opacity: despues }}>
      <span className="absolute top-5 font-mono text-[40px] tabular-nums text-muted-foreground" style={{ left: COL.seq }}>
        {e.seq}
      </span>
      <span className="absolute top-5 text-[40px]" style={{ left: COL.consulta }}>
        {consulta(e, nodeLabel(e.peer))}
      </span>
      <span className="absolute top-5 text-[40px] font-semibold" style={{ left: COL.decision }} data-celda={alt ? "alterada" : undefined}>
        {alt ? <Decision /> : <span className={e.decision === "deny" ? "text-blocked" : ""}>{decision(e)}</span>}
      </span>
      <span className="absolute top-6" style={{ left: COL.hash }}>
        <Hash e={e} i={i} />
      </span>
    </motion.div>
  );
}

function Barrido() {
  // banda del verificador: baja hasta la fila alterada y se queda
  const y = useValor((c) => mezcla(yFila(0), yFila(I_ALT), c.rampa(2, 0.2, 0.25 + I_ALT * 0.25 + 0.2, "inOut")));
  const o = useValor((c) => (c.p(2) > 0 ? 1 - c.rampa(3, 0, 0.4) : 0));
  return <motion.div className="absolute inset-x-0 bg-signal/15" style={{ top: 0, height: ALTO, y, opacity: o }} aria-hidden="true" />;
}

function TamperD() {
  const entra = useValor((c) => c.rampa(0, 0, 0.6));
  const ruptura = useValor((c) => c.rampa(3, 0.1, 0.6));
  const rupturaY = useValor((c) => mezcla(12, 0, c.rampa(3, 0.1, 0.6)));
  const fin = useValor((c) => c.rampa(4, 0, 0.6));
  const finY = useValor((c) => mezcla(12, 0, c.rampa(4, 0, 0.6)));
  const filas = useMemo(() => FILAS.map((e, i) => <Fila key={e.seq} e={e} i={i} />), []);
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-[96px] inset-y-0" style={{ opacity: entra }}>
        <p className="absolute text-[36px] leading-none font-semibold" style={{ left: 0, top: 104 }}>
          Bitácora de {nodeLabel("sejuve")}
        </p>
        <div className="absolute inset-x-0" style={{ top: 0 }}>
          <Barrido />
        </div>
        <div className="absolute inset-x-0 top-0 h-0">{filas}</div>
      </motion.div>

      <motion.p className="absolute text-[72px] leading-none font-semibold tracking-tight" style={{ left: 96, top: yFila(FILAS.length) + 32, opacity: ruptura, y: rupturaY }}>
        Ruptura en seq {R.breakAt}
      </motion.p>

      <motion.div className="absolute inset-x-[96px]" style={{ top: yFila(FILAS.length) + 150, height: ALTO, opacity: fin, y: finY }}>
        <p className="absolute text-[36px] leading-none font-semibold" style={{ left: 0, top: 0 }}>
          Bitácora de {nodeLabel("finanzas")}
        </p>
        <span className="absolute top-[60px] font-mono text-[40px] tabular-nums text-muted-foreground" style={{ left: COL.seq }}>
          {DE_FINANZAS.seq}
        </span>
        <span className="absolute top-[60px] text-[40px]" style={{ left: COL.consulta }}>
          ← {nodeLabel("sejuve")}
        </span>
        <span className="absolute top-[60px] text-[40px] font-semibold text-blocked" style={{ left: COL.decision }}>
          {decision(DE_FINANZAS)}
        </span>
      </motion.div>

      <CursorFantasma ruta={RUTA} tiempo={(c) => c.en(1)} />
      <Rotulo />
    </div>
  );
}

export const tamperD: Escena = {
  id: "tamper-d",
  momento: "tamper",
  nombre: "Alterar en vez de borrar",
  tipo: "ui",
  beats: BEATS,
  Componente: TamperD,
  notas: [
    "¿Y si alguien intenta borrar ese registro, o peor, cambiarlo?",
    "(clic) Donde decía «Bloqueó», pone «Respondió».",
    "En cuanto se verifica, cada hash se recalcula…",
    "…y la cadena se rompe justo ahí.",
    "Y la bitácora de Finanzas sigue diciendo lo que pasó. (1.5 s de silencio)",
  ],
};
