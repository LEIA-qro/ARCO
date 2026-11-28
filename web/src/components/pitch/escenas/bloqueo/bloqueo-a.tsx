"use client";
/**
 * bloqueo-a · Panel de ataque y cerca (ui).
 *
 * Mismo encuadre que consulta-a (panel a la izquierda, mapa a la derecha) para que el pitch no cambie
 * de mundo. Izquierda: el panel de ataque del Modo demo («Cliente alterado · SEJUVE»). Derecha: el
 * mapa compartido en el par SEJUVE–Finanzas. El cursor oprime «Consultar a Finanzas», la consulta
 * LLEGA a Finanzas, Finanzas levanta su cerca y la consulta cae. El panel dice lo que dice la voz:
 * consulta rechazada y registrada en las dos bitácoras.
 *
 * Nota honesta: el `AttackPane` real (`panel/demo/demo-stage.tsx`) no se exporta y su texto dice
 * «predial» y «Finanzas no la contestó», las dos cosas falsas para el pitch. Aquí va `PanelAtaque`,
 * con la misma estructura y el `Button` real, con el texto corregido y el código real del rechazo
 * (`POLICY_NO_PURPOSE`, el que devuelve `node/policy.py`). Propuesta al
 * dueño: exportar `AttackPane` y `Attack`, y corregir esos dos textos allá.
 */
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useDiscreto, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CursorFantasma, Rotulo, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { MapaGrande } from "./mapa-grande";

const BEATS = [
  { dur: 1.4, hold: 1 }, //   0 · entra el panel; el mapa encuadra SEJUVE–Finanzas
  { dur: 2.0 }, //            1 · clic: la consulta sale y llega a Finanzas (encadena)
  { dur: 1.4 }, //            2 · sube la cerca, la consulta choca y cae (encadena)
  { dur: 1.0, hold: 1 }, //   3 · «Consulta rechazada» y el motivo
  { dur: 0.8, hold: 2.5 }, // 4 · las dos bitácoras
] as const;

/** segundo del beat 1 en que el cursor oprime el botón */
const CLIC = 0.6;

// guion del mapa (web/src/components/mapa/guion.ts): la consulta a Finanzas sale en 15.8 s, llega en
// ~16.8 y en 17.9 ya cayó con la cerca arriba (MOMENTOS.bloqueo)
const M = { desde: 14.9, sale: 15.82, llega: 16.81, cae: 17.9, queda: 18.3 } as const;

function instanteMapa(c: Cuadro): number {
  if (c.p(3) > 0) return mezcla(M.cae, M.queda, c.rampa(3, 0, 1.0, "lineal"));
  if (c.p(2) > 0) return mezcla(M.llega, M.cae, c.rampa(2, 0, 1.4, "lineal"));
  if (c.p(1) > 0) return mezcla(M.sale, M.llega, c.rampa(1, CLIC + 0.1, 2.0, "lineal"));
  return mezcla(M.desde, M.sale, c.rampa(0, 0, 1.4, "inOut"));
}

const RUTA: Parada[] = [
  { x: 620, y: 1130, t: 0 },
  { ancla: '[data-boton="ataque"]', dx: 150, dy: 10, t: CLIC - 0.1 },
  { ancla: '[data-boton="ataque"]', dx: 150, dy: 10, t: CLIC, clic: true },
  { ancla: '[data-boton="ataque"]', dx: 150, dy: 10, t: CLIC + 0.5 },
  { x: 560, y: 1160, t: CLIC + 1.3 },
];

const PANEL = { x: ZONA.margen, y: 156, w: 784, h: 768 } as const;
const MAPA = { x: 944, y: 156, ancho: 880, alto: 768 } as const;

function PanelAtaque() {
  const enviado = useDiscreto((c) => c.p(1) > 0 && c.en(1) >= CLIC);
  const oprime = useValor((c) => {
    const d = c.en(1) - CLIC;
    return c.p(1) > 0 && d >= 0 && d < 0.18 ? 0.97 : 1;
  });
  const rechazo = useValor((c) => c.rampa(3, 0, 0.6));
  const rechazoY = useValor((c) => mezcla(16, 0, c.rampa(3, 0, 0.6)));
  const bitacoras = useValor((c) => c.rampa(4, 0, 0.6));
  return (
    <div className="absolute overflow-hidden rounded-[28px] border-2 border-border bg-card" style={{ left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h }}>
      <div className="border-b-2 border-border px-10 py-7">
        <p className="text-[40px] leading-none font-semibold tracking-tight">Cliente alterado · SEJUVE</p>
      </div>
      <div className="space-y-9 px-10 pt-9">
        <div>
          <p className="text-[32px] leading-none text-muted-foreground">Pregunta a Finanzas</p>
          <p className="mt-4 text-[60px] leading-[1.05] font-semibold tracking-tight text-balance">¿Tiene adeudos con el estado?</p>
        </div>
        <motion.div style={{ scale: oprime }}>
          <Button data-boton="ataque" variant="outline" disabled={enviado} className="h-24 w-full rounded-xl border-2 border-signal text-[34px] font-semibold disabled:opacity-40">
            Consultar a Finanzas
          </Button>
        </motion.div>
        <motion.div style={{ opacity: rechazo, y: rechazoY }} className="border-l-[6px] border-blocked py-1 pl-7" role="status">
          <p className="flex items-center gap-4 text-[52px] leading-none font-semibold tracking-tight text-blocked">
            <span className="block h-4 w-12 rounded-[2px] bg-blocked" aria-hidden="true" />
            Consulta rechazada
          </p>
          <p className="mt-5 text-[34px] leading-snug">Finanzas la rechazó.</p>
          <p className="mt-1 font-mono text-[28px] text-muted-foreground">
            POLICY_NO_PURPOSE
          </p>
          <motion.p style={{ opacity: bitacoras }} className="mt-5 text-[34px] leading-snug font-medium">
            Quedó en ambas bitácoras.
          </motion.p>
        </motion.div>
      </div>
    </div>
  );
}

function BloqueoA() {
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  const entraY = useValor((c) => mezcla(24, 0, c.rampa(0, 0, 0.8)));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra, y: entraY }}>
        <PanelAtaque />
      </motion.div>
      <MapaGrande instante={instanteMapa} {...MAPA} />
      <CursorFantasma ruta={RUTA} tiempo={(c) => c.en(1)} />
      <Rotulo />
    </div>
  );
}

export const bloqueoA: Escena = {
  id: "bloqueo-a",
  momento: "bloqueo",
  nombre: "Panel de ataque y cerca",
  tipo: "ui",
  beats: BEATS,
  Componente: BloqueoA,
  notas: [
    "Ahora, aunque alguien manipule el sistema de SEJUVE y le pregunte a Finanzas si esta persona tiene adeudos con el estado…",
    "(clic) …la consulta llega a Finanzas…",
    "…y Finanzas la rechaza.",
    "Bloqueado: SEJUVE no tiene fundamento legal para esa consulta. Finanzas no entregó nada…",
    "…y el intento quedó registrado en ambas bitácoras.",
  ],
};
