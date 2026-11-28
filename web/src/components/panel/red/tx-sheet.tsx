"use client";
import type { Transaction } from "@/lib/arco/derive";
import { kindLabel, nodeLabel, purposeLabel, reasonLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { fmtHora } from "../lib/hooks";
import { predicadoDe, statusText, StatusGlyph, txStatus, useFirmaReal } from "./tx-list";

/** La partitura de UNA transacción: dos carriles, cada paso en su columna, con su hora. */
export function TxScore({ tx }: { tx: Transaction }) {
  const firma = useFirmaReal();
  const lanes = tx.local ? [tx.requester ?? "sejuve"] : [tx.requester ?? "sejuve", tx.custodian ?? "?"];
  const steps = tx.events.filter((e) => !(e.kind === "incident"));
  const colW = 92;
  /** margen del rótulo: cabe "Secretaría de Finanzas" sin tocar el primer paso */
  const G = 176;
  const W = G + Math.max(1, steps.length) * colW;
  const laneH = 64;
  const H = lanes.length * laneH + 34;
  const y = (n: string) => (lanes.indexOf(n) < 0 ? laneH / 2 : lanes.indexOf(n) * laneH + laneH / 2);
  return (
    <div className="overflow-x-auto">
      {/* a su tamaño si cabe; si no, se encoge entera en vez de cortar el último paso */}
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ maxWidth: W }} role="img" aria-label={`Pasos de la transacción ${tx.tx_id}`} className="block h-auto">
        {lanes.map((l, i) => (
          <g key={l}>
            <rect x={0} y={i * laneH + 3} width={W} height={laneH - 6} fill={i === 0 ? "var(--secondary)" : "var(--muted)"} />
            <text x={10} y={i * laneH + laneH / 2 + 5} fontSize={14} fontWeight={600} fill="var(--foreground)">
              {nodeLabel(l)}
            </text>
          </g>
        ))}
        {steps.map((e, i) => (
          <Step key={i} e={e} x={G + i * colW + colW / 2} yS={y(lanes[0])} yC={lanes[1] ? y(lanes[1]) : y(lanes[0])} H={H} firma={firma} requester={lanes[0]} />
        ))}
      </svg>
    </div>
  );
}

function Step({ e, x, yS, yC, H, firma, requester }: { e: HubEvent; x: number; yS: number; yC: number; H: number; firma: boolean; requester: string }) {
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
    const yy = e.node === requester ? yS : yC;
    mark = <rect x={x - 18} y={yy - 4} width={36} height={8} rx={1} fill="var(--blocked)" />;
  }
  return (
    <g>
      {mark}
      <text x={x} y={H - 16} fontSize={11} textAnchor="middle" fill="var(--muted-foreground)">
        {shortKind(e, firma, requester)}
      </text>
      <text x={x} y={H - 3} fontSize={10} textAnchor="middle" fill="var(--muted-foreground)" className="font-mono">
        {fmtHora(e.ts)}
      </text>
    </g>
  );
}

function shortKind(e: HubEvent, firma: boolean, requester: string) {
  if (e.kind === "query_out") return firma ? "sale sellada" : "sale";
  if (e.kind === "query_in") return "se evalúa";
  if (e.kind === "allow") return firma ? "vuelve firmada" : "vuelve";
  if (e.kind === "deny") return e.node === requester ? `${nodeLabel(requester)} registra` : "custodio niega";
  return kindLabel(e.kind);
}

/** `accion`: lo que la vista agrega al pie de la ficha (p. ej. el enlace a la bitácora). */
export function TxSheet({ tx, onOpenChange, accion }: { tx: Transaction | null; onOpenChange: (v: boolean) => void; accion?: React.ReactNode }) {
  const st = tx ? txStatus(tx) : "enviada";
  const firma = useFirmaReal();
  const pregunta = tx ? predicadoDe(tx) : null;
  return (
    <Sheet open={Boolean(tx)} onOpenChange={onOpenChange}>
      <SheetContent className="gap-0 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        {tx && (
          <>
            <SheetHeader className="border-b pb-4">
              <SheetTitle className="flex items-center gap-2 text-xl">
                <StatusGlyph s={st} className="size-5" /> {statusText(st, firma)}
              </SheetTitle>
              <SheetDescription>
                {tx.local ? `Se detuvo en ${nodeLabel(tx.requester)}: nunca salió una pregunta.` : `${nodeLabel(tx.requester)} preguntó a ${nodeLabel(tx.custodian)}${pregunta ? `: ${pregunta}` : "."}`}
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
                    <dd>{reasonLabel(tx.reason)}</dd>
                  </>
                )}
                <dt className="text-muted-foreground">Alerta</dt>
                <dd>{tx.alert ? "Sí" : "No"}</dd>
              </dl>
              {accion}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
