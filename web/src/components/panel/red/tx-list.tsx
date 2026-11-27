"use client";
import type { Transaction } from "@/lib/arco/derive";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { fmtHora } from "../lib/hooks";

export function predicateFor(custodian: string | null): string {
  if (custodian === "registro_civil") return "¿Tiene entre 18 y 29 años?";
  if (custodian === "cea") return "¿Cuenta de agua activa en Querétaro?";
  if (custodian === "finanzas") return "¿Debe predial?";
  return "—";
}

export type TxStatus = "firmada" | "bloqueada" | "detenida" | "enviada";

export function txStatus(t: Transaction): TxStatus {
  if (t.local) return "detenida";
  if (t.outcome === "bloqueada") return "bloqueada";
  if (t.outcome === "permitida") return "firmada";
  return "enviada";
}

export const STATUS_TEXT: Record<TxStatus, string> = {
  firmada: "Respuesta firmada",
  bloqueada: "Bloqueada",
  detenida: "Detenida en SEJUVE",
  enviada: "Pregunta sellada, sin respuesta aún",
};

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

export function TxList({ txs, onSelect, selected }: { txs: Transaction[]; onSelect: (id: string) => void; selected?: string | null }) {
  if (txs.length === 0) return <p className="px-4 py-6 text-sm text-muted-foreground">Todavía no pasa ninguna consulta.</p>;
  return (
    <ol className="divide-y" aria-label="Sucesos en texto">
      {txs.map((t) => {
        const st = txStatus(t);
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
                  <span className="truncate text-[15px] font-medium">
                    {t.local ? "SEJUVE" : `SEJUVE → ${nodeLabel(t.custodian)}`}
                  </span>
                  {t.alert && <span className="rounded-sm bg-signal px-1 font-mono text-[10px] font-semibold text-brand uppercase">alerta</span>}
                </span>
                <span className={`block truncate text-[13px] ${st === "bloqueada" || st === "detenida" ? "text-blocked" : "text-muted-foreground"}`}>
                  {st === "firmada" ? `${predicateFor(t.custodian)} · ${STATUS_TEXT[st]}` : st === "enviada" ? STATUS_TEXT[st] : `${STATUS_TEXT[st]} · ${reasonLabel(t.reason)}`}
                </span>
                <span className="block truncate font-mono text-[11px] text-muted-foreground">{t.iso.join(" ")}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
