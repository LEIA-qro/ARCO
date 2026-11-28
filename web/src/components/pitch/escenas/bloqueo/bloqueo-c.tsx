"use client";
/**
 * bloqueo-c · La negativa firmada (ui, versión honesta de «Bloqueo de landing-5»).
 *
 * La pieza `Bloqueo` de la rama cs/landing-5 no está en este árbol y nombra el quórum «2 de 3», que
 * abre la pregunta del custodio (que no co-firma). Aquí queda su idea sin el quórum: lo que Finanzas
 * CONTESTA a la consulta. No es un sí ni un no: es un rechazo firmado por Finanzas (`Deny` de
 * `node/app.py`, BLUEPRINT §2 «Deny response»), con `iss: finanzas` y el código real. Al final, el
 * mismo `tx` en las bitácoras de SEJUVE y de Finanzas, sin ningún valor.
 *
 * Una idea por beat: la pregunta, la respuesta tal cual, qué significa, dónde quedó. Datos sintéticos.
 */
import { motion } from "motion/react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Rotulo } from "../../piezas";
import type { Escena } from "../../tipos";

const BEATS = [
  { dur: 0.9, hold: 1 }, //   0 · la pregunta de SEJUVE a Finanzas
  { dur: 1.6, hold: 1 }, //   1 · llega la respuesta de Finanzas, renglón por renglón
  { dur: 0.9, hold: 1.2 }, // 2 · ni sí ni no
  { dur: 1.0, hold: 2.5 }, // 3 · el mismo tx en las dos bitácoras
] as const;

/** tx sintético (el mismo del portal ciudadano simulado) */
const TX = "c3e7f9a2";

const NEGATIVA: { k: string; v: string; rojo?: boolean }[] = [
  { k: "iss", v: "finanzas" },
  { k: "aud", v: "sejuve" },
  { k: "status", v: "deny", rojo: true },
  { k: "code", v: "POLICY_NO_PURPOSE", rojo: true },
  { k: "tx_id", v: `${TX}…` },
];

function Renglon({ i, k, v, rojo }: { i: number; k: string; v: string; rojo?: boolean }) {
  const t0 = 0.25 + i * 0.22;
  const o = useValor((c) => c.rampa(1, t0, t0 + 0.35));
  const x = useValor((c) => mezcla(-12, 0, c.rampa(1, t0, t0 + 0.35)));
  return (
    <motion.li style={{ opacity: o, x }} className="whitespace-nowrap">
      <span className="text-muted-foreground">&quot;{k}&quot;: </span>
      <span className={cn(rojo ? "font-semibold text-blocked" : "text-foreground")}>&quot;{v}&quot;</span>
      {i < NEGATIVA.length - 1 && <span className="text-muted-foreground">,</span>}
    </motion.li>
  );
}

function Bitacora({ i, nodo }: { i: number; nodo: string }) {
  const t0 = 0.1 + i * 0.25;
  const o = useValor((c) => c.rampa(3, t0, t0 + 0.5));
  const y = useValor((c) => mezcla(14, 0, c.rampa(3, t0, t0 + 0.5)));
  return (
    <motion.li style={{ opacity: o, y }} className="grid grid-cols-[220px_1fr] items-baseline gap-6 border-t-2 border-border py-5">
      <span className="text-[34px] font-semibold">{nodo}</span>
      <span className="font-mono text-[30px]">
        <span className="text-muted-foreground">tx {TX}… · </span>
        <span className="text-blocked">deny</span>
      </span>
    </motion.li>
  );
}

const DER = { x: 1060, w: 1920 - ZONA.margen - 1060 } as const;

function BloqueoC() {
  const pregunta = useValor((c) => c.rampa(0, 0, 0.8));
  const preguntaY = useValor((c) => mezcla(20, 0, c.rampa(0, 0, 0.8)));
  const tarjeta = useValor((c) => c.rampa(1, 0, 0.4));
  const ni = useValor((c) => c.rampa(2, 0, 0.7) * (1 - c.rampa(3, 0, 0.35, "lineal")));
  const niY = useValor((c) => mezcla(20, 0, c.rampa(2, 0, 0.7)));
  const dos = useValor((c) => c.rampa(3, 0.2, 0.8));
  const flecha = useValor((c) => c.rampa(1, 0, 0.5));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute" style={{ left: ZONA.margen, top: ZONA.margen + 24, opacity: pregunta, y: preguntaY }}>
        <p className="text-[40px] leading-none text-muted-foreground">SEJUVE pregunta a Finanzas</p>
        <p className="mt-5 text-[72px] leading-none font-semibold tracking-tight">¿Tiene adeudos con el estado?</p>
      </motion.div>

      <motion.div className="absolute rounded-[28px] border-2 border-border bg-card px-12 py-10" style={{ left: ZONA.margen, top: 380, width: 860, opacity: tarjeta }}>
        <motion.p className="text-[32px] leading-none text-muted-foreground" style={{ opacity: flecha }}>
          Respuesta de Finanzas
        </motion.p>
        <div className="mt-8 font-mono text-[38px] leading-[1.55]">
          <span className="text-muted-foreground">{"{"}</span>
          <ul className="pl-10">
            {NEGATIVA.map((r, i) => (
              <Renglon key={r.k} i={i} {...r} />
            ))}
          </ul>
          <span className="text-muted-foreground">{"}"}</span>
        </div>
      </motion.div>

      <div className="absolute" style={{ left: DER.x, top: 420, width: DER.w }}>
        <motion.div style={{ opacity: ni, y: niY }}>
          <p className="text-[96px] leading-none font-semibold tracking-tight">Ni sí ni no.</p>
          <p className="mt-8 text-[44px] leading-tight text-balance text-muted-foreground">Solo un rechazo, firmado por Finanzas.</p>
        </motion.div>
      </div>

      <div className="absolute" style={{ left: DER.x, top: 420, width: DER.w }}>
        <motion.p style={{ opacity: dos }} className="text-[56px] leading-tight font-semibold tracking-tight">
          Quedó en ambas bitácoras.
        </motion.p>
        <ul className="mt-8 border-b-2 border-border">
          <Bitacora i={0} nodo="SEJUVE" />
          <Bitacora i={1} nodo="Finanzas" />
        </ul>
      </div>

      <Rotulo />
    </div>
  );
}

export const bloqueoC: Escena = {
  id: "bloqueo-c",
  momento: "bloqueo",
  nombre: "Bloqueo de landing-5",
  tipo: "ui",
  beats: BEATS,
  Componente: BloqueoC,
  notas: [
    "Ahora, aunque alguien manipule el sistema de SEJUVE y le pregunte a Finanzas si esta persona tiene adeudos con el estado…",
    "(clic) …la consulta llega, y esto es lo que contesta Finanzas.",
    "Bloqueado: SEJUVE no tiene fundamento legal para esa consulta. Ningún dato salió de Finanzas.",
    "Y el intento quedó registrado en ambas bitácoras.",
  ],
};

