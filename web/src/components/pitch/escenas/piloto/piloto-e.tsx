"use client";
/**
 * piloto-e · Políticas firmadas (ui).
 *
 * Las dos políticas del piloto, como en /panel/politicas: SEJUVE → Registro Civil y SEJUVE → CEA, del
 * mismo programa (SEJUVE-JUVENTUDES-2026), cada una con su quórum «2 de 3 · quórum completo». Primero
 * entran las dos tarjetas; luego se resalta el programa que comparten y las dos firmas de cada una.
 *
 * Desviación honesta: `PoliticasView` lee la sesión (`useSesion`) y sin sesión no lista nada; `Politica`
 * y `Quorum` no se exportan. Escribir una sesión desde el pitch tocaría el panel en la misma pestaña
 * (README, límites de PuertoUI). Así que estas tarjetas son una réplica local con las mismas clases y,
 * sobre todo, con los MISMOS datos y textos del producto: `CONFIG_FIRMADA`, `QUORUM`,
 * `firmantesDeConfig()`, `FIRMANTE_LABELS`, `nodeLabel`, `predicateLabel`. Nada escrito a mano.
 * Muestra lo cierto: firman STI y el DPO de SEJUVE; el DPO del custodio queda «pendiente» (quórum 2 de
 * 3; el custodio no co-firma).
 */
import { motion } from "motion/react";
import { Check, CircleDashed } from "lucide-react";
import { CONFIG_FIRMADA, QUORUM, QUORUM_MINIMO, firmantesDeConfig, type PoliticaFirmada } from "@/lib/arco/config-firmada";
import { nodeLabel, predicateLabel } from "@/lib/arco/labels";
import { FIRMANTE_LABELS } from "@/lib/sesion/sesion";
import { cn } from "@/lib/utils";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { PuertoUI, Rotulo } from "../../piezas";
import type { Escena } from "../../tipos";

const BEATS = [
  { dur: 1.4, hold: 1.5 }, // 0 · entran las dos políticas
  { dur: 1.0, hold: 1.5 }, // 1 · el mismo programa en las dos
  { dur: 1.0, hold: 2.5 }, // 2 · 2 de 3 en cada una: STI y DPO SEJUVE
] as const;

const POLITICAS = CONFIG_FIRMADA.policies.filter((p) => p.requester === "sejuve");
const FIRMARON = firmantesDeConfig();

/** la pregunta de la política, como en politicas-view (rango de edad o número de municipios) */
function pregunta(p: PoliticaFirmada): string {
  return p.predicates
    .map((x) => {
      const prm = x.params as { min?: number; max?: number; municipios?: string[] };
      if (x.name === "edad_en_rango" && prm.min !== undefined) return `${predicateLabel(x.name)}: de ${prm.min} a ${prm.max} años`;
      if (x.name === "cuenta_activa_en_municipio" && prm.municipios) return `${predicateLabel(x.name)}: ${prm.municipios.length} municipios`;
      return predicateLabel(x.name);
    })
    .join(" · ");
}

function Resalte({ beat, className }: { beat: number; className?: string }) {
  const o = useValor((c) => c.rampa(beat, 0, 0.5));
  const s = useValor((c) => mezcla(1.06, 1, c.rampa(beat, 0, 0.6)));
  return <motion.span className={cn("pointer-events-none absolute -inset-1.5 rounded-lg ring-2 ring-signal", className)} style={{ opacity: o, scale: s }} aria-hidden="true" />;
}

function Tarjeta({ p, i }: { p: PoliticaFirmada; i: number }) {
  const o = useValor((c) => c.rampa(0, 0.15 + i * 0.25, 0.75 + i * 0.25));
  const y = useValor((c) => mezcla(18, 0, c.rampa(0, 0.15 + i * 0.25, 0.95 + i * 0.25)));
  const grupo = QUORUM[p.custodian] ?? [];
  const n = grupo.filter((f) => FIRMARON.includes(f)).length;
  return (
    <motion.li className="grid grid-cols-[minmax(0,1fr)_17rem] gap-x-6 rounded-xl border bg-card p-5" style={{ opacity: o, y }}>
      <div className="space-y-2">
        <p className="text-xl font-semibold">
          {nodeLabel(p.requester)} → {nodeLabel(p.custodian)}
        </p>
        <p className="text-[15px] font-medium">{pregunta(p)}</p>
        <p className="relative inline-block font-mono text-sm text-muted-foreground">
          {p.purpose_code}
          <Resalte beat={1} />
        </p>
      </div>
      <div className="space-y-2">
        <p className="relative inline-block text-[15px] font-semibold">
          {n} de {grupo.length} · {n >= QUORUM_MINIMO ? <span className="text-ok">quórum completo</span> : <span className="text-blocked">sin quórum</span>}
          <Resalte beat={2} />
        </p>
        <ul className="flex flex-col items-start gap-1.5">
          {grupo.map((f) => {
            const ok = FIRMARON.includes(f);
            return (
              <li key={f} className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-sm", ok ? "border-ok/40 text-ok" : "border-dashed text-muted-foreground")}>
                {ok ? <Check className="size-3.5" /> : <CircleDashed className="size-3.5" />}
                {FIRMANTE_LABELS[f]}
                {!ok && " · pendiente"}
              </li>
            );
          })}
        </ul>
      </div>
    </motion.li>
  );
}

function PilotoE() {
  const titulo = useValor((c) => c.rampa(0, 0, 0.6));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.p className="absolute text-[72px] leading-none font-semibold tracking-tight" style={{ left: ZONA.margen, top: ZONA.margen + 20, opacity: titulo }}>
        Piloto · 90 días
      </motion.p>
      <PuertoUI nombre="politicas" x={ZONA.margen} y={230} ancho={ZONA.ancho - 2 * ZONA.margen} alto={740} escala={2} claseContenido="pt-2">
        <ul className="space-y-4">
          {POLITICAS.map((p, i) => (
            <Tarjeta key={p.policy_id} p={p} i={i} />
          ))}
        </ul>
      </PuertoUI>
      <Rotulo />
    </div>
  );
}

export const pilotoE: Escena = {
  id: "piloto-e",
  momento: "piloto",
  nombre: "Políticas firmadas",
  tipo: "ui",
  beats: BEATS,
  Componente: PilotoE,
  notas: [
    "Proponemos un piloto de 90 días entre SEJUVE, Registro Civil y CEA…",
    "…en un solo programa…",
    "…con sus políticas ya firmadas. Alcance potencial: más de 1 de cada 5 queretanos.",
  ],
};
