"use client";
import { useEffect, useMemo, useState } from "react";
import { groupTransactions } from "@/lib/arco/derive";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { usePanelEvents, useQueryParam } from "../lib/hooks";
import { usePanelState } from "../lib/panel-state";
import { Partitura } from "../partitura/partitura";
import { KpiStrip } from "./kpi-strip";
import { TxList } from "./tx-list";
import { TxSheet } from "./tx-sheet";

/** Letrero obligatorio: no se cierra, sale en capturas y en el proyector. */
export function MetaSign() {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span tabIndex={0} className="inline-flex items-center gap-2 rounded-sm border border-foreground/70 bg-background px-2 py-1 font-mono text-[12px] font-medium tracking-wide uppercase" />}
      >
        <span className="size-1.5 rounded-full bg-foreground" aria-hidden />
        Vista de demostración: solo metadatos
      </TooltipTrigger>
      <TooltipContent className="max-w-xs">
        En producción cada dependencia ve solo su nodo. Este observador recibe finalidad, decisión y controles; nunca CURP, cuentas ni respuestas.
      </TooltipContent>
    </Tooltip>
  );
}

const WINDOWS = [
  { v: "30", label: "30 s" },
  { v: "60", label: "1 min" },
  { v: "300", label: "5 min" },
];

export function RedView() {
  const events = usePanelEvents();
  const txs = useMemo(() => groupTransactions(events), [events]);
  const recent = useMemo(() => [...txs].reverse().slice(0, 60), [txs]);
  const [win, setWin] = useState("60");
  const [sel, setSel] = useState<string | null>(null);
  const q = useQueryParam("tx");
  const qw = useQueryParam("ventana");
  useEffect(() => {
    if (q) setSel(q);
  }, [q]);
  useEffect(() => {
    if (qw && WINDOWS.some((w) => w.v === qw)) setWin(qw);
  }, [qw]);
  const ps = usePanelState();
  const breaks = useMemo(
    () => ps.chainChecks.filter((x) => !x.ok && x.breakTs && x.breakAt).map((x) => ({ ts: x.breakTs as number, seq: x.breakAt as number })).filter((x, i, a) => a.findIndex((y) => y.seq === x.seq) === i),
    [ps.chainChecks],
  );
  const selected = sel ? txs.find((t) => t.tx_id === sel || t.tx_id.startsWith(sel)) ?? null : null;

  return (
    <div className="flex h-[calc(100svh-5.5rem)] min-h-[560px] flex-col">
      <div className="border-b px-5 pt-4 pb-4 md:px-8">
        <KpiStrip events={events} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col xl:flex-row">
        <section className="flex min-h-[420px] min-w-0 flex-1 flex-col" aria-label="Partitura de custodia">
          <div className="flex flex-wrap items-center gap-3 px-5 pt-3 pb-2 md:px-8">
            <MetaSign />
            <p className="hidden text-sm text-muted-foreground 2xl:block">Cada puntada es una pregunta. El dato se queda en el carril de su dueño.</p>
            <ToggleGroup value={[win]} onValueChange={(v) => v[0] && setWin(String(v[0]))} variant="outline" size="sm" className="ml-auto" aria-label="Escala de tiempo">
              {WINDOWS.map((w) => (
                <ToggleGroupItem key={w.v} value={w.v} className="font-mono text-xs">
                  {w.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <Partitura events={events} windowS={Number(win)} onSelect={setSel} focus={selected ? [selected.tx_id] : null} breaks={breaks} className="min-h-0 flex-1 px-2 pb-2 md:px-4" />
        </section>
        <aside className="flex max-h-[40vh] min-h-0 flex-col border-t xl:max-h-none xl:w-[22rem] xl:border-t-0 xl:border-l" aria-label="Transacciones">
          <div className="flex items-baseline justify-between px-4 pt-3 pb-2">
            <h2 className="text-[15px] font-semibold">Transacciones</h2>
            <span className="font-mono text-xs text-muted-foreground tabular">{txs.length}</span>
          </div>
          <ScrollArea className="min-h-0 flex-1" aria-live="polite">
            <TxList txs={recent} onSelect={setSel} selected={sel} />
          </ScrollArea>
        </aside>
      </div>
      <TxSheet tx={selected} onOpenChange={(v) => !v && setSel(null)} />
    </div>
  );
}
