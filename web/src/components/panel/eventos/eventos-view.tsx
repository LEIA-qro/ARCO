"use client";
/**
 * Eventos (R5, R6): el flujo de consultas del SSE como lista + ficha, sin partitura ni cifras.
 * Sirve para "¿qué custodio no está contestando?" y "¿qué se bloqueó?". Los eventos del hub no
 * traen seudónimos ni officer_ref, así que la variante del Admin (nota 11) es la misma lista; solo
 * Ciberseguridad, que tiene la bitácora, ve el enlace a la entrada.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { groupTransactions, type Transaction } from "@/lib/arco/derive";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { useSesion } from "@/lib/sesion/sesion";
import { menuDe } from "@/lib/permisos/derivar";
import { fmtHora, useNow, usePanelEvents, useQueryParam } from "../lib/hooks";
import { TxList } from "../red/tx-list";
import { TxSheet } from "../red/tx-sheet";

/** El nodo deja de esperar al custodio a los 5 s. */
const SIN_RESPUESTA_S = 5;

const FILTROS = [
  { v: "todo", label: "Todo" },
  { v: "sin-respuesta", label: "Sin respuesta" },
  { v: "bloqueadas", label: "Bloqueadas" },
  { v: "incidentes", label: "Incidentes" },
] as const;
type Filtro = (typeof FILTROS)[number]["v"];

const sinRespuesta = (t: Transaction, nowS: number) => !t.local && t.outcome === "pendiente" && nowS - t.firstTs > SIN_RESPUESTA_S;
const bloqueada = (t: Transaction) => t.local || t.outcome === "bloqueada";

export function EventosView() {
  const events = usePanelEvents();
  const sesion = useSesion();
  const nowS = useNow(2000) / 1000;
  const txs = useMemo(() => [...groupTransactions(events)].reverse(), [events]);
  // incidentes sin transacción (firma inválida, nodo desconocido…): no son consultas
  const sueltos = useMemo(() => events.filter((e) => e.kind === "incident" && !e.tx_id).reverse(), [events]);
  const [filtro, setFiltro] = useState<Filtro>("todo");
  const [sel, setSel] = useState<string | null>(null);
  const qtx = useQueryParam("tx");
  const qf = useQueryParam("filtro");
  useEffect(() => {
    if (qtx) setSel(qtx);
  }, [qtx]);
  useEffect(() => {
    if (qf && FILTROS.some((f) => f.v === qf)) setFiltro(qf as Filtro);
  }, [qf]);

  const cuenta: Record<Filtro, number> = {
    todo: txs.length,
    "sin-respuesta": txs.filter((t) => sinRespuesta(t, nowS)).length,
    bloqueadas: txs.filter(bloqueada).length,
    incidentes: txs.filter((t) => t.alert).length + sueltos.length,
  };
  const visibles = txs
    .filter((t) => (filtro === "sin-respuesta" ? sinRespuesta(t, nowS) : filtro === "bloqueadas" ? bloqueada(t) : filtro === "incidentes" ? t.alert : true))
    .slice(0, 200);

  // qué custodio no contesta, de las consultas sin respuesta
  const callados = Object.entries(
    txs.filter((t) => sinRespuesta(t, nowS)).reduce<Record<string, number>>((a, t) => ((a[t.custodian ?? "?"] = (a[t.custodian ?? "?"] ?? 0) + 1), a), {}),
  ).sort((a, b) => b[1] - a[1]);

  const selected = sel ? (txs.find((t) => t.tx_id === sel || t.tx_id.startsWith(sel)) ?? null) : null;
  const conBitacora = sesion ? menuDe(sesion.rol).some((v) => v.ruta === "/panel/bitacora") : false;

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <ToggleGroup value={[filtro]} onValueChange={(v) => v[0] && setFiltro(v[0] as Filtro)} variant="outline" aria-label="Filtrar eventos" className="flex-wrap">
          {FILTROS.map((f) => (
            <ToggleGroupItem key={f.v} value={f.v} className="gap-2 px-3">
              {f.label} <span className="font-mono text-xs text-muted-foreground tabular">{cuenta[f.v]}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {callados.length > 0 && (
          <p className="text-[15px]">
            <span className="text-muted-foreground">Sin respuesta de </span>
            {callados.map(([c, n], i) => (
              <span key={c} className="font-medium">
                {i ? ", " : ""}
                {nodeLabel(c)} <span className="font-mono text-sm tabular">({n})</span>
              </span>
            ))}
          </p>
        )}
      </div>
      <div className="max-w-3xl overflow-hidden rounded-lg border">
        <TxList
          txs={visibles}
          onSelect={setSel}
          selected={sel}
          empty={filtro === "todo" ? "Todavía no pasa ninguna consulta." : filtro === "sin-respuesta" ? "Todos los custodios están contestando." : filtro === "bloqueadas" ? "Ninguna consulta bloqueada." : "Ninguna consulta con alerta."}
        />
      </div>
      {filtro === "incidentes" && sueltos.length > 0 && (
        <section className="mt-6 max-w-3xl" aria-label="Incidentes sin consulta">
          <h2 className="mb-2 text-[15px] font-semibold">Sin consulta asociada</h2>
          <ol className="divide-y rounded-lg border">
            {sueltos.slice(0, 50).map((e, i) => (
              <li key={`${e.ts}:${i}`} className="flex items-baseline gap-3 px-4 py-2.5">
                <span className="font-mono text-xs text-muted-foreground tabular">{fmtHora(e.ts)}</span>
                <span className="text-[15px] font-medium">{nodeLabel(e.node)}</span>
                <span className="text-[13px] text-blocked">{reasonLabel(e.reason)}</span>
                {e.peer && <span className="text-[13px] text-muted-foreground">de {nodeLabel(e.peer)}</span>}
              </li>
            ))}
          </ol>
        </section>
      )}
      <TxSheet
        tx={selected}
        onOpenChange={(v) => !v && setSel(null)}
        accion={
          selected && conBitacora ? (
            <Link href={`/panel/bitacora?q=${selected.tx_id}`} className={buttonVariants({ variant: "outline" })}>
              Ver en la bitácora
            </Link>
          ) : null
        }
      />
    </div>
  );
}
