"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { politicasDe } from "@/lib/arco/config-firmada";
import { nodeLabel } from "@/lib/arco/labels";
import { useSesion } from "@/lib/sesion/sesion";
import { fmtHora, useNow, useQueryParam } from "../lib/hooks";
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

export interface Persona {
  hoy: number;
  hour: number;
  denied: number;
  alerts: number;
  last: number;
}

/** Bloqueadas primero, luego quien más consultó hoy; el ref desempata para que el orden sea estable. */
export function ordenarEquipo(people: [string, Pick<Persona, "hoy" | "denied">][]): string[] {
  return [...people].sort((a, b) => b[1].denied - a[1].denied || b[1].hoy - a[1].hoy || a[0].localeCompare(b[0])).map(([o]) => o);
}

/**
 * Supervisor: volumen, cuota, bloqueos y alertas por funcionario (officer_ref), de la bitácora del
 * nodo. El backend le da la bitácora completa del nodo; el filtro por equipo todavía no existe.
 * Nunca hay columna de resultado: la bitácora no guarda el sí/no. `?funcionario=` (lo usa Alertas)
 * resalta a esa persona.
 */
export function EquipoView() {
  // "Reintentar" vuelve a montar la vista: useHubAudit pide otra vez la bitácora al montarse
  const [intento, setIntento] = useState(0);
  return <Equipo key={intento} reintentar={() => setIntento((i) => i + 1)} />;
}

function Equipo({ reintentar }: { reintentar: () => void }) {
  const sesion = useSesion();
  const node = (sesion?.dependencia ?? "sejuve") as LedgerNode;
  const { error } = useHubAudit();
  const s = usePanelState();
  const now = useNow(5000);
  const resaltado = useQueryParam("funcionario");
  const entries = ledgerEntries(node);
  const cuota = cuotaDe(node);
  const hoy = inicioDelDia(now) / 1000;
  const people = useMemo(() => {
    const m = new Map<string, Persona>();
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
    return m;
  }, [entries, now, hoy]);
  // orden estable: se reordena solo cuando entra una persona nueva, no cada vez que cambian las cifras
  const [orden, setOrden] = useState<string[]>([]);
  const hayNuevos = [...people.keys()].some((o) => !orden.includes(o));
  const ordenActual = hayNuevos ? ordenarEquipo([...people.entries()]) : orden;
  if (hayNuevos) setOrden(ordenActual);
  const filas = ordenActual.flatMap((o) => {
    const x = people.get(o);
    return x ? [[o, x] as const] : [];
  });

  // al llegar desde Alertas, lleva la vista a la persona resaltada (una vez)
  const llevado = useRef<string | null>(null);
  const presente = resaltado !== null && people.has(resaltado);
  useEffect(() => {
    if (!presente || llevado.current === resaltado) return;
    llevado.current = resaltado;
    const el = [...document.querySelectorAll<HTMLElement>(`[data-funcionario="${CSS.escape(resaltado)}"]`)].find((x) => x.offsetParent !== null);
    el?.scrollIntoView({ block: "center" });
  }, [presente, resaltado]);

  const open = s.alerts.filter((a) => a.type === "alerta" && (a.node === node || a.peer === node) && !a.attended).length;
  const max = Math.max(cuota ?? 0, ...filas.map(([, x]) => x.hour), 1);
  const marca = (o: string) => (o === resaltado ? "bg-muted shadow-[inset_3px_0_0_var(--signal)]" : "");

  const cuotaBar = (x: Persona) => {
    const cerca = cuota !== null && x.hour >= cuota - 5; // mismo aviso que la cuota de Verificar
    return (
      <div className="flex items-center gap-3">
        <div className="relative h-2.5 flex-1 rounded-full bg-muted">
          <div className={`absolute inset-y-0 left-0 rounded-full ${cerca ? "bg-signal" : "bg-foreground"}`} style={{ width: `${Math.min(100, (x.hour / max) * 100)}%` }} />
        </div>
        <span className="w-14 text-right font-mono text-sm tabular">
          {x.hour}
          {cuota !== null && `/${cuota}`}
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6 px-5 py-6 md:px-8 md:py-8">
      <Desfase id="supervisor-equipo" />
      {error ? (
        <Alert>
          <AlertTitle>La bitácora de {nodeLabel(node)} no respondió</AlertTitle>
          <AlertDescription>Sin ella no se puede contar lo que hizo cada persona.</AlertDescription>
          <AlertAction>
            <Button size="sm" variant="outline" onClick={reintentar}>
              Reintentar
            </Button>
          </AlertAction>
        </Alert>
      ) : (
        <>
          <dl className="flex flex-wrap gap-x-10 gap-y-4">
            {(
              [
                ["Personas activas hoy", filas.length, false],
                ["Consultas de hoy", filas.reduce((a, [, x]) => a + x.hoy, 0), false],
                ["Alertas sin atender", open, open > 0],
              ] as const
            ).map(([l, v, warn]) => (
              <div key={l}>
                <dt className="text-[13px] text-muted-foreground">{l}</dt>
                <dd className={`text-4xl font-semibold tracking-tight tabular ${warn ? "text-signal-ink" : ""}`}>{v}</dd>
              </div>
            ))}
          </dl>
          {filas.length === 0 ? (
            <Empty className="border border-dashed">
              <EmptyHeader>
                <EmptyTitle>Nadie ha consultado hoy</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              {/* 390 px: una tarjeta por persona con todos sus datos a la vista */}
              <ul className="space-y-2 sm:hidden">
                {filas.map(([o, x]) => (
                  <li key={o} data-funcionario={o} aria-current={o === resaltado || undefined} className={`space-y-3 rounded-lg border p-3 text-[15px] ${marca(o)}`}>
                    <p className="font-mono">{o}</p>
                    <div>
                      <p className="mb-1 text-[13px] text-muted-foreground">Cuota de esta hora</p>
                      {cuotaBar(x)}
                    </div>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                      {(
                        [
                          ["Consultas de hoy", x.hoy, ""],
                          ["Bloqueadas", x.denied, x.denied ? "text-blocked" : ""],
                          ["Alertas del día", x.alerts, x.alerts ? "text-signal-ink" : ""],
                          ["Última", fmtHora(x.last), "text-sm"],
                        ] as const
                      ).map(([l, v, c]) => (
                        <div key={l}>
                          <dt className="text-[13px] text-muted-foreground">{l}</dt>
                          <dd className={`font-mono tabular ${c}`}>{v}</dd>
                        </div>
                      ))}
                    </dl>
                  </li>
                ))}
              </ul>
              <div className="hidden overflow-x-auto rounded-lg border sm:block">
                <Table className="text-[15px]">
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Funcionario</TableHead>
                      <TableHead className="w-[40%]">Cuota de esta hora</TableHead>
                      <TableHead>Consultas de hoy</TableHead>
                      <TableHead>Bloqueadas</TableHead>
                      <TableHead>Alertas del día</TableHead>
                      <TableHead>Última</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filas.map(([o, x]) => (
                      <TableRow key={o} data-funcionario={o} aria-current={o === resaltado || undefined} className={`h-12 ${marca(o)}`}>
                        <TableCell className="font-mono">{o}</TableCell>
                        <TableCell>
                          {cuotaBar(x)}
                        </TableCell>
                        <TableCell className="font-mono tabular">{x.hoy}</TableCell>
                        <TableCell className={`font-mono tabular ${x.denied ? "text-blocked" : ""}`}>{x.denied}</TableCell>
                        <TableCell className={`font-mono tabular ${x.alerts ? "text-signal-ink" : ""}`}>{x.alerts}</TableCell>
                        <TableCell className="font-mono text-sm tabular">{fmtHora(x.last)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
