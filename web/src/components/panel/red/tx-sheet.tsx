"use client";
import type { Transaction } from "@/lib/arco/derive";
import { isoLabel, kindLabel, nodeLabel, purposeLabel, reasonLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { fmtHora } from "../lib/hooks";
import { predicateFor, STATUS_TEXT, StatusGlyph, txStatus } from "./tx-list";

/** La partitura de UNA transacción: dos carriles, cada paso en su columna, con su hora. */
export function TxScore({ tx }: { tx: Transaction }) {
  const lanes = tx.local ? [tx.requester ?? "sejuve"] : [tx.requester ?? "sejuve", tx.custodian ?? "?"];
  const steps = tx.events.filter((e) => !(e.kind === "incident"));
  const colW = 92;
  const W = 120 + Math.max(1, steps.length) * colW;
  const laneH = 64;
  const H = lanes.length * laneH + 34;
  const y = (n: string) => (lanes.indexOf(n) < 0 ? laneH / 2 : lanes.indexOf(n) * laneH + laneH / 2);
  return (
    <div className="overflow-x-auto">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Pasos de la transacción ${tx.tx_id}`} className="block">
        {lanes.map((l, i) => (
          <g key={l}>
            <rect x={0} y={i * laneH + 3} width={W} height={laneH - 6} fill={i === 0 ? "var(--secondary)" : "var(--muted)"} />
            <text x={10} y={i * laneH + laneH / 2 + 5} fontSize={14} fontWeight={600} fill="var(--foreground)">
              {nodeLabel(l)}
            </text>
          </g>
        ))}
        {steps.map((e, i) => (
          <Step key={i} e={e} x={120 + i * colW + colW / 2} yS={y(lanes[0])} yC={lanes[1] ? y(lanes[1]) : y(lanes[0])} H={H} />
        ))}
      </svg>
    </div>
  );
}

function Step({ e, x, yS, yC, H }: { e: HubEvent; x: number; yS: number; yC: number; H: number }) {
  const sw = 4;
  let mark: React.ReactNode = null;
  if (e.kind === "query_out")
    mark = (
      <>
        <line x1={x} x2={x} y1={yS} y2={yC - 10} stroke="var(--ring)" strokeWidth={sw} strokeLinecap="round" />
        <rect x={x - 9} y={yC - 16} width={18} height={12} rx={1.5} fill="var(--ring)" />
      </>
    );
  else if (e.kind === "query_in") mark = <line x1={x - 18} x2={x + 18} y1={yC} y2={yC} stroke="var(--ring)" strokeWidth={sw} strokeLinecap="round" />;
  else if (e.kind === "allow")
    mark = (
      <>
        <line x1={x} x2={x} y1={yC} y2={yS + 8} stroke="var(--foreground)" strokeWidth={sw} strokeLinecap="round" />
        <circle cx={x} cy={yS} r={8} fill="var(--foreground)" />
        <circle cx={x} cy={yS} r={5} fill="none" stroke="var(--background)" strokeWidth={1.5} />
      </>
    );
  else if (e.kind === "deny") {
    const yy = e.node === "sejuve" ? yS : yC;
    mark = <rect x={x - 18} y={yy - 4} width={36} height={8} rx={1} fill="var(--blocked)" />;
  }
  return (
    <g>
      {mark}
      <text x={x} y={H - 16} fontSize={11} textAnchor="middle" fill="var(--muted-foreground)">
        {shortKind(e)}
      </text>
      <text x={x} y={H - 3} fontSize={10} textAnchor="middle" fill="var(--muted-foreground)" className="font-mono">
        {fmtHora(e.ts)}
      </text>
    </g>
  );
}

function shortKind(e: HubEvent) {
  if (e.kind === "query_out") return "sale sellada";
  if (e.kind === "query_in") return "se evalúa";
  if (e.kind === "allow") return "vuelve firmada";
  if (e.kind === "deny") return e.node === "sejuve" ? "SEJUVE registra" : "custodio niega";
  return kindLabel(e.kind);
}

export function TxSheet({ tx, onOpenChange }: { tx: Transaction | null; onOpenChange: (v: boolean) => void }) {
  const st = tx ? txStatus(tx) : "enviada";
  return (
    <Sheet open={Boolean(tx)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-lg">
        {tx && (
          <>
            <SheetHeader className="border-b pb-4">
              <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Transacción · solo metadatos</p>
              <SheetTitle className="flex items-center gap-2 text-xl">
                <StatusGlyph s={st} className="size-5" /> {STATUS_TEXT[st]}
              </SheetTitle>
              <SheetDescription>
                {tx.local ? "Se detuvo en SEJUVE: nunca salió una pregunta." : `SEJUVE preguntó a ${nodeLabel(tx.custodian)}: ${predicateFor(tx.custodian)}`}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-6 p-4">
              <TxScore tx={tx} />
              <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">tx_id</dt>
                <dd className="font-mono text-xs break-all">{tx.tx_id}</dd>
                <dt className="text-muted-foreground">Finalidad</dt>
                <dd>{purposeLabel(tx.purpose_code)}</dd>
                {tx.reason && (
                  <>
                    <dt className="text-muted-foreground">Motivo</dt>
                    <dd>
                      {reasonLabel(tx.reason)} <span className="font-mono text-xs">{tx.reason}</span>
                    </dd>
                  </>
                )}
                <dt className="text-muted-foreground">Alerta</dt>
                <dd>{tx.alert ? "Sí: se avisó a supervisión y al DPO (un solo suceso, aunque llegó de los dos lados)" : "No"}</dd>
                <dt className="text-muted-foreground">Controles</dt>
                <dd className="flex flex-wrap gap-1">
                  {tx.iso.map((c) => (
                    <Tooltip key={c}>
                      <TooltipTrigger render={<span tabIndex={0} />}>
                        <Badge variant="outline" className="font-mono">
                          {c}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>{isoLabel(c)}</TooltipContent>
                    </Tooltip>
                  ))}
                </dd>
              </dl>
              <p className="border-l-4 border-border pl-3 text-sm text-muted-foreground">
                El observador no sabe si la respuesta fue sí o no: el evento solo dice que cruzó una respuesta firmada. El valor lo ve únicamente la operadora en su trámite.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
