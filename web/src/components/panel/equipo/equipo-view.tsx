"use client";
import { useMemo } from "react";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { politicasDe } from "@/lib/arco/config-firmada";
import { nodeLabel } from "@/lib/arco/labels";
import { useSesion } from "@/lib/sesion/sesion";
import { fmtHora, useNow } from "../lib/hooks";
import { ledgerEntries, useHubAudit, type LedgerNode } from "../lib/ledger";
import { usePanelState } from "../lib/panel-state";
import { Desfase } from "../shell/desfase";

/** Cuota por funcionario y hora de la política firmada del nodo (la más baja si hay varias). */
function cuotaDe(node: LedgerNode): number | null {
  const l = politicasDe(node)
    .filter((p) => p.requester === node)
    .map((p) => p.rate_limit.per_officer_per_hour);
  return l.length ? Math.min(...l) : null;
}

function inicioDelDia(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/**
 * Supervisor: volumen, cuota, bloqueos y alertas por funcionario (officer_ref), de la bitácora del
 * nodo. El backend le da la bitácora completa del nodo; el filtro por equipo todavía no existe.
 * Nunca hay columna de resultado: la bitácora no guarda el sí/no.
 */
export function EquipoView() {
  const sesion = useSesion();
  const node = (sesion?.dependencia ?? "sejuve") as LedgerNode;
  const { error } = useHubAudit();
  const s = usePanelState();
  const now = useNow(5000);
  const entries = ledgerEntries(node);
  const cuota = cuotaDe(node);
  const hoy = inicioDelDia(now) / 1000;
  const people = useMemo(() => {
    const m = new Map<string, { hoy: number; hour: number; denied: number; alerts: number; last: number }>();
    for (const e of entries) {
      const o = "officer_ref" in e ? e.officer_ref : null;
      if (!o || e.ts < hoy) continue;
      const x = m.get(o) ?? { hoy: 0, hour: 0, denied: 0, alerts: 0, last: 0 };
      if (e.decision === "sent" || e.direction === "local") {
        x.hoy++;
        if (now / 1000 - e.ts < 3600) x.hour++;
      }
      if (e.decision === "deny") x.denied++;
      if ("alert" in e && e.alert) x.alerts++;
      x.last = Math.max(x.last, e.ts);
      m.set(o, x);
    }
    return [...m.entries()].sort((a, b) => b[1].hoy - a[1].hoy);
  }, [entries, now, hoy]);
  const open = s.alerts.filter((a) => a.type === "alerta" && (a.node === node || a.peer === node) && !a.attended).length;
  const max = Math.max(cuota ?? 0, ...people.map(([, x]) => x.hour), 1);
  return (
    <div className="space-y-6 px-5 py-6 md:px-8 md:py-8">
      <Desfase id="supervisor-equipo" />
      {error ? (
        <p role="alert" className="text-[15px]">
          La bitácora de {nodeLabel(node)} no respondió. Recarga la página para intentar de nuevo.
        </p>
      ) : (
        <>
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            {(
              [
                ["Personas activas hoy", people.length, false],
                ["Consultas de hoy", people.reduce((a, [, x]) => a + x.hoy, 0), false],
                ["Alertas sin atender", open, open > 0],
              ] as const
            ).map(([l, v, warn]) => (
              <div key={l}>
                <dt className="text-[13px] text-muted-foreground">{l}</dt>
                <dd className={`text-4xl font-semibold tracking-tight tabular ${warn ? "text-signal-ink" : ""}`}>{v}</dd>
              </div>
            ))}
          </dl>
          {people.length === 0 ? (
            <Empty className="border border-dashed">
              <EmptyHeader>
                <EmptyTitle>Nadie ha consultado hoy</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <Table className="text-[15px]">
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Funcionario</TableHead>
                    <TableHead className="w-[40%]">Cuota de esta hora</TableHead>
                    <TableHead>Consultas de hoy</TableHead>
                    <TableHead>Bloqueadas</TableHead>
                    <TableHead>Alertas</TableHead>
                    <TableHead>Última</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {people.map(([o, x]) => {
                    const cerca = cuota !== null && x.hour >= cuota - 5; // mismo aviso que la cuota de Verificar
                    return (
                      <TableRow key={o} className="h-12">
                        <TableCell className="font-mono">{o}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="relative h-2.5 flex-1 rounded-full bg-muted">
                              <div className={`absolute inset-y-0 left-0 rounded-full ${cerca ? "bg-signal" : "bg-foreground"}`} style={{ width: `${Math.min(100, (x.hour / max) * 100)}%` }} />
                            </div>
                            <span className="w-14 text-right font-mono text-sm tabular">
                              {x.hour}
                              {cuota !== null && `/${cuota}`}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="font-mono tabular">{x.hoy}</TableCell>
                        <TableCell className={`font-mono tabular ${x.denied ? "text-blocked" : ""}`}>{x.denied}</TableCell>
                        <TableCell className={`font-mono tabular ${x.alerts ? "text-signal-ink" : ""}`}>{x.alerts}</TableCell>
                        <TableCell className="font-mono text-sm tabular">{fmtHora(x.last)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
