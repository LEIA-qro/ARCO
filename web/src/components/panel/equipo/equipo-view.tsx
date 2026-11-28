"use client";
import { useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtHora, useNow } from "../lib/hooks";
import { ledgerEntries, useLedgerVersion } from "../lib/ledger";
import { usePanelState } from "../lib/panel-state";

// ---------------------------------------------------------------- supervisor: equipo

export function EquipoView() {
  useLedgerVersion();
  const s = usePanelState();
  const now = useNow(5000);
  const entries = ledgerEntries("sejuve");
  const people = useMemo(() => {
    const m = new Map<string, { sent: number; hour: number; denied: number; alerts: number; last: number }>();
    for (const e of entries) {
      const o = "officer_ref" in e ? e.officer_ref : null;
      if (!o) continue;
      const x = m.get(o) ?? { sent: 0, hour: 0, denied: 0, alerts: 0, last: 0 };
      if (e.decision === "sent" || e.direction === "local") {
        x.sent++;
        if (now / 1000 - e.ts < 3600) x.hour++;
      }
      if (e.decision === "deny") x.denied++;
      if ("alert" in e && e.alert) x.alerts++;
      x.last = Math.max(x.last, e.ts);
      m.set(o, x);
    }
    return [...m.entries()].sort((a, b) => b[1].sent - a[1].sent);
  }, [entries, now]);
  const max = Math.max(30, ...people.map(([, x]) => x.hour));
  const review = s.tramites.filter((t) => t.review).length;
  const open = s.alerts.filter((a) => !a.attended).length;
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <dl className="mb-8 flex flex-wrap gap-x-10 gap-y-4">
        {[
          ["Personas activas", people.length],
          ["Consultas de hoy", people.reduce((a, [, x]) => a + x.sent, 0)],
          ["Alertas sin atender", open],
          ["En revisión documental", review],
        ].map(([l, v]) => (
          <div key={l as string}>
            <dt className="text-[13px] text-muted-foreground">{l}</dt>
            <dd className={`text-4xl font-semibold tracking-tight tabular ${l === "Alertas sin atender" && Number(v) > 0 ? "text-signal-ink" : ""}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-[15px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Funcionario</TableHead>
              <TableHead className="w-[40%]">Cuota de esta hora</TableHead>
              <TableHead>Consultas</TableHead>
              <TableHead>Bloqueadas</TableHead>
              <TableHead>Alertas</TableHead>
              <TableHead>Última</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {people.map(([o, x]) => (
              <TableRow key={o} className="h-12">
                <TableCell className="font-mono">{o}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="relative h-2.5 flex-1 rounded-full bg-muted">
                      <div className={`absolute inset-y-0 left-0 rounded-full ${x.hour >= 25 ? "bg-signal" : "bg-foreground"}`} style={{ width: `${Math.min(100, (x.hour / max) * 100)}%` }} />
                    </div>
                    <span className="w-14 text-right font-mono text-sm tabular">{x.hour}/30</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono tabular">{x.sent}</TableCell>
                <TableCell className={`font-mono tabular ${x.denied ? "text-blocked" : ""}`}>{x.denied}</TableCell>
                <TableCell className={`font-mono tabular ${x.alerts ? "text-signal-ink" : ""}`}>{x.alerts}</TableCell>
                <TableCell className="font-mono text-sm tabular">{fmtHora(x.last)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
