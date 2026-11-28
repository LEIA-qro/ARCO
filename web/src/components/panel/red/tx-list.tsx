"use client";
import { useEffect, useState } from "react";
import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";
import type { Transaction } from "@/lib/arco/derive";
import { nodeLabel, predicateLabel, reasonLabel } from "@/lib/arco/labels";
import { fmtHora } from "../lib/hooks";
import { getPanelStore } from "../lib/source";

/** La pregunta de una transacción, de la política firmada del par (null si el par no tiene política). */
export function predicadoDe(t: Pick<Transaction, "requester" | "custodian" | "purpose_code">): string | null {
  const p = CONFIG_FIRMADA.policies.find((x) => x.requester === t.requester && x.custodian === t.custodian && (!t.purpose_code || x.purpose_code === t.purpose_code));
  return p?.predicates[0] ? predicateLabel(p.predicates[0].name) : null;
}

/**
 * true solo con el hub: ahí las respuestas llevan firma EdDSA real. La simulación no firma nada, así
 * que no se dice "firmada". false en el render del servidor para no desajustar la hidratación.
 */
export function useFirmaReal(): boolean {
  const [real, setReal] = useState(false);
  useEffect(() => setReal(getPanelStore().source === "hub"), []);
  return real;
}

export type TxStatus = "firmada" | "bloqueada" | "detenida" | "enviada";

export function txStatus(t: Transaction): TxStatus {
  if (t.local) return "detenida";
  if (t.outcome === "bloqueada") return "bloqueada";
  if (t.outcome === "permitida") return "firmada";
  return "enviada";
}

export function statusText(s: TxStatus, firmaReal: boolean): string {
  if (s === "firmada") return firmaReal ? "Respuesta firmada" : "Respondida";
  if (s === "bloqueada") return "Bloqueada";
  if (s === "detenida") return "Detenida antes de salir";
  return "Sin respuesta aún";
}

/** "SEJUVE → Registro Civil", o solo el solicitante si se detuvo antes de salir. */
export function parDe(t: Transaction): string {
  const req = nodeLabel(t.requester);
  return t.local || !t.custodian ? req : `${req} → ${nodeLabel(t.custodian)}`;
}

/** Forma además de color: sello lleno, barra, sello hueco, sobre. */
export function StatusGlyph({ s, className = "size-4" }: { s: TxStatus; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={`${className} shrink-0`} aria-hidden>
      {s === "firmada" && (
        <>
          <circle cx="8" cy="8" r="7" fill="currentColor" className="text-foreground" />
          <circle cx="8" cy="8" r="4" fill="none" stroke="var(--background)" strokeWidth="1.6" />
        </>
      )}
      {(s === "bloqueada" || s === "detenida") && <rect x="1" y="5.5" width="14" height="5" rx="1" fill="var(--blocked)" />}
      {s === "enviada" && (
        <>
          <rect x="1.5" y="3.5" width="13" height="9" rx="1" fill="none" stroke="var(--ring)" strokeWidth="1.6" />
          <polyline points="2,4.5 8,9 14,4.5" fill="none" stroke="var(--ring)" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}

export function TxList({ txs, onSelect, selected, empty = "Todavía no pasa ninguna consulta." }: { txs: Transaction[]; onSelect: (id: string) => void; selected?: string | null; empty?: string }) {
  const firma = useFirmaReal();
  if (txs.length === 0) return <p className="px-4 py-6 text-sm text-muted-foreground">{empty}</p>;
  return (
    <ol className="divide-y" aria-label="Sucesos en texto">
      {txs.map((t) => {
        const st = txStatus(t);
        const pregunta = predicadoDe(t);
        const detalle = st === "firmada" ? [pregunta, statusText(st, firma)].filter(Boolean).join(" · ") : st === "enviada" ? statusText(st, firma) : `${statusText(st, firma)} · ${reasonLabel(t.reason)}`;
        return (
          <li key={t.tx_id}>
            <button
              type="button"
              onClick={() => onSelect(t.tx_id)}
              className={`grid w-full grid-cols-[auto_1fr] gap-x-3 px-4 py-2.5 text-left outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${selected === t.tx_id ? "bg-muted" : ""}`}
            >
              <span className="pt-1">
                <StatusGlyph s={st} />
              </span>
              <span className="min-w-0">
                <span className="flex items-baseline gap-2">
                  <span className="font-mono text-xs text-muted-foreground tabular">{fmtHora(t.firstTs)}</span>
                  <span className="min-w-0 text-[15px] leading-snug font-medium">{parDe(t)}</span>
                  {t.alert && <span className="rounded-sm bg-signal px-1 text-[11px] font-semibold text-signal-foreground">alerta</span>}
                </span>
                <span className={`line-clamp-2 text-[13px] ${st === "bloqueada" || st === "detenida" ? "text-blocked" : "text-muted-foreground"}`}>{detalle}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
