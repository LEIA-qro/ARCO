"use client";
import { animate, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef } from "react";
import { countEvents } from "@/lib/arco/derive";
import type { HubEvent } from "@/lib/arco/types";
import { nodeLabel } from "@/lib/arco/labels";
import { ease } from "@/lib/motion";
import { usePanelState } from "../lib/panel-state";
import { useFirmaReal } from "./tx-list";

/** Cifra que sube hasta su valor y late una vez cuando cambia. */
function Figure({ value, tone }: { value: number; tone?: "blocked" | "ok" }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = prev.current;
    prev.current = value;
    if (reduce || from === value) {
      el.textContent = String(value);
      return;
    }
    const c = animate(from, value, { duration: 0.6, ease: ease.out, onUpdate: (v) => (el.textContent = String(Math.round(v))) });
    el.animate?.([{ transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 500, easing: "cubic-bezier(0.16,1,0.3,1)" });
    return () => c.stop();
  }, [value, reduce]);
  const color = tone === "blocked" && value > 0 ? "text-blocked" : "text-foreground";
  return (
    <span ref={ref} className={`inline-block origin-left text-[clamp(2rem,3.2vw,3.25rem)] leading-none font-semibold tracking-tight tabular ${color}`}>
      {value}
    </span>
  );
}

/** `from` (s): el escenario cuenta desde que se abrió, para no mostrar historial con los carriles vacíos. */
export function KpiStrip({ events, from, className }: { events: readonly HubEvent[]; from?: number; className?: string }) {
  const s = usePanelState();
  const since = from ?? (s.sessionStart ? s.sessionStart / 1000 - 1 : 0);
  const scoped = useMemo(() => events.filter((e) => e.ts >= since), [events, since]);
  const c = useMemo(() => countEvents(scoped), [scoped]);
  const alteraciones = new Set(s.chainChecks.filter((x) => !x.ok && x.at / 1000 >= since).map((x) => x.breakAt)).size;
  const firma = useFirmaReal();
  // quién preguntó, de los propios eventos (hoy solo SEJUVE es solicitante)
  const solicitantes = [...new Set(scoped.filter((e) => e.kind === "query_out").map((e) => nodeLabel(e.node)))];
  const quien = solicitantes.length === 1 ? ` por ${solicitantes[0]}` : "";
  const items: { label: string; value: number; tone?: "blocked" }[] = [
    { label: `Sí/no ${firma ? "firmados " : ""}recibidos${quien}`, value: c.permitidas },
    { label: "Consultas bloqueadas", value: c.bloqueadas, tone: "blocked" },
    { label: "Alteraciones detectadas", value: alteraciones, tone: "blocked" },
  ];
  return (
    <dl className={`grid grid-cols-3 gap-x-6 gap-y-3 lg:flex lg:flex-wrap lg:gap-0 ${className ?? ""}`} aria-live="polite">
      {items.map((it, i) => (
        <div key={i} className={`min-w-0 lg:pr-8 ${i ? "lg:border-l lg:pl-6" : ""}`}>
          <dt className="min-h-[2.5em] max-w-[24ch] text-[clamp(13px,0.9vw,17px)] leading-tight text-muted-foreground">{it.label}</dt>
          <dd className="mt-1.5">
            <Figure value={it.value} tone={it.tone} />
          </dd>
        </div>
      ))}
      {s.sessionStart && (
        <p className="col-span-full self-end font-mono text-[11px] text-muted-foreground lg:ml-auto">
          desde las {new Date(s.sessionStart).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false })}
        </p>
      )}
    </dl>
  );
}
