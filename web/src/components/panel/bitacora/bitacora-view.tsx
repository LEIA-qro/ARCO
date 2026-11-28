"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CornerDownRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { groupTransactions } from "@/lib/arco/derive";
import { nodeLabel, purposeLabel, reasonLabel } from "@/lib/arco/labels";
import type { AuditEntry } from "@/lib/arco/types";
import { fmtHora, usePanelEvents, useQueryParam } from "../lib/hooks";
import { LEDGER_NODES, ledgerEntries, useHubAudit, type LedgerNode } from "../lib/ledger";
import { TxScore } from "../red/tx-sheet";
import { Desfase } from "../shell/desfase";
import { SelectorNodo, useNodoVista } from "./nodo-vista";

type Filter = "todo" | "permitidas" | "bloqueadas" | "incidentes" | "alertas";

function decisionOf(e: AuditEntry): { label: string; tone: "ok" | "blocked" | "neutral" | "incident" } {
  if (e.decision === "allow") return { label: "Permitida", tone: "ok" };
  if (e.decision === "deny") return { label: "Bloqueada", tone: "blocked" };
  if (e.decision === "incident") return { label: "Incidente", tone: "incident" };
  return { label: "Enviada", tone: "neutral" };
}

/** `className`: tamaño del texto (en la tabla hereda los 13 px de la fila) */
function DecisionBadge({ e, className = "text-sm" }: { e: AuditEntry; className?: string }) {
  const d = decisionOf(e);
  const shape =
    d.tone === "ok" ? <span className="size-2 rounded-full bg-ok" /> : d.tone === "blocked" ? <span className="h-1.5 w-3 rounded-[1px] bg-blocked" /> : d.tone === "incident" ? <span className="size-2 rotate-45 bg-blocked" /> : <span className="size-2 rounded-full border border-muted-foreground" />;
  return (
    <span className={`inline-flex items-center gap-1.5 align-middle font-medium ${className} ${d.tone === "ok" ? "text-ok" : d.tone === "blocked" || d.tone === "incident" ? "text-blocked" : "text-muted-foreground"}`}>
      {shape}
      {d.label}
    </span>
  );
}

function Direction({ e }: { e: AuditEntry }) {
  if (e.direction === "out") return <span className="inline-flex items-center gap-1 align-middle"><ArrowUpRight className="size-4" />Salida</span>;
  if (e.direction === "local") return <span className="inline-flex items-center gap-1 align-middle"><CornerDownRight className="size-4" />Local</span>;
  return <span className="inline-flex items-center gap-1 align-middle"><ArrowDownLeft className="size-4" />Entrada</span>;
}

const peerOf = (e: AuditEntry) => ("peer" in e ? e.peer : null);
const txOf = (e: AuditEntry) => ("tx_id" in e ? e.tx_id : null);
const alertOf = (e: AuditEntry) => ("alert" in e ? e.alert : false);

/**
 * Bitácora de un nodo (R4: la de su dependencia; R6: selector de nodo en la simulación). `?q=` abre
 * la búsqueda con un tx_id (lo usan Ataques y la ficha de Incidentes).
 */
export function BitacoraView() {
  const nv = useNodoVista();
  const node = nv.node;
  const { error } = useHubAudit();
  const events = usePanelEvents();
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("todo");
  const [q, setQ] = useState("");
  const qInicial = useQueryParam("q");
  useEffect(() => {
    if (qInicial) setQ(qInicial);
  }, [qInicial]);
  const [sel, setSel] = useState<AuditEntry | null>(null);
  const entries = ledgerEntries(node);
  const txs = useMemo(() => groupTransactions(events), [events]);

  // filas presentes al montar: no se animan (el historial no se anima)
  const seen = useRef<Set<number> | null>(null);
  if (seen.current === null && entries.length) seen.current = new Set(entries.map((e) => e.seq));

  const matched = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return [...entries]
      .reverse()
      .filter((e) => {
        if (filter === "permitidas" && e.decision !== "allow") return false;
        if (filter === "bloqueadas" && e.decision !== "deny") return false;
        if (filter === "incidentes" && e.decision !== "incident") return false;
        if (filter === "alertas" && !alertOf(e)) return false;
        if (qq) {
          const hay = [txOf(e), "subject_pseudonym" in e ? e.subject_pseudonym : "", e.hash].join(" ").toLowerCase();
          if (!hay.includes(qq)) return false;
        }
        return true;
      });
  }, [entries, filter, q]);
  const rows = matched.slice(0, 200);

  const selTx = sel && txOf(sel) ? txs.find((t) => t.tx_id === txOf(sel)) ?? null : null;
  const hub = nv.hub;

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      {hub && error && <p className="mb-4 text-blocked">No se pudo leer la bitácora del nodo: {error}</p>}
      {nv.elige && (
        <div className="mb-4">
          <SelectorNodo n={nv} />
        </div>
      )}
      <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-3">
            <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
              <TabsList>
                <TabsTrigger value="todo">Todo</TabsTrigger>
                <TabsTrigger value="permitidas">Permitidas</TabsTrigger>
                <TabsTrigger value="bloqueadas">Bloqueadas</TabsTrigger>
                <TabsTrigger value="incidentes">Incidentes</TabsTrigger>
                <TabsTrigger value="alertas">Alertas</TabsTrigger>
              </TabsList>
            </Tabs>
            <span className="ml-auto font-mono text-sm text-muted-foreground tabular">
              {matched.length} de {entries.length}
            </span>
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="tx_id, seudónimo o hash" className="h-9 w-60 font-mono text-sm" aria-label="Buscar en la bitácora" />
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <Table className="text-[13px]">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Hora</TableHead>
                  <TableHead>Seq</TableHead>
                  <TableHead>Dirección</TableHead>
                  <TableHead>Contraparte</TableHead>
                  <TableHead>Decisión</TableHead>
                  <TableHead>Motivo</TableHead>
                  <TableHead className="hidden lg:table-cell">Funcionario</TableHead>
                  <TableHead className="hidden xl:table-cell">Seudónimo</TableHead>
                  <TableHead>Hash</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((e) => {
                  const fresh = seen.current !== null && !seen.current.has(e.seq) && !reduce;
                  const reason = "reason" in e ? e.reason : null;
                  return (
                    <motion.tr
                      key={e.seq}
                      initial={fresh ? { backgroundColor: "var(--accent)" } : false}
                      animate={{ backgroundColor: "rgba(0,0,0,0)" }}
                      transition={{ duration: 0.7 }}
                      // `!`: motion deja backgroundColor en línea tras el destello y taparía el hover y el foco
                      className="h-10 cursor-pointer border-b outline-none hover:bg-muted/60! focus-visible:bg-muted! focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring"
                      tabIndex={0}
                      onClick={() => setSel(e)}
                      onKeyDown={(k) => (k.key === "Enter" || k.key === " ") && (k.preventDefault(), setSel(e))}
                    >
                      <TableCell className="font-mono tabular">{fmtHora(e.ts)}</TableCell>
                      <TableCell className="font-mono tabular">{e.seq}</TableCell>
                      <TableCell>
                        <Direction e={e} />
                      </TableCell>
                      <TableCell>{peerOf(e) ? nodeLabel(peerOf(e)) : "—"}</TableCell>
                      <TableCell>
                        <DecisionBadge e={e} className="" />
                        {alertOf(e) && <span className="ml-1.5 rounded-sm bg-signal px-1 font-mono text-[10px] font-semibold text-signal-foreground uppercase">alerta</span>}
                      </TableCell>
                      <TableCell className="max-w-[14rem] truncate" title={reason ? reasonLabel(reason) : undefined}>
                        {reason ? reasonLabel(reason) : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="hidden font-mono lg:table-cell">{"officer_ref" in e && e.officer_ref ? e.officer_ref : "—"}</TableCell>
                      <TableCell className="hidden font-mono xl:table-cell" title={"subject_pseudonym" in e ? e.subject_pseudonym : undefined}>{"subject_pseudonym" in e ? `${e.subject_pseudonym.slice(0, 10)}…` : "—"}</TableCell>
                      <TableCell className="font-mono text-muted-foreground" title={e.hash}>{e.hash.slice(0, 8)}</TableCell>
                    </motion.tr>
                  );
                })}
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
                      {entries.length ? (
                        <>
                          Nada con ese filtro.{" "}
                          <Button
                            variant="link"
                            className="h-auto p-0 align-baseline"
                            onClick={() => {
                              setFilter("todo");
                              setQ("");
                            }}
                          >
                            Quitar filtros
                          </Button>
                        </>
                      ) : hub ? (
                        "Cargando la bitácora del nodo…"
                      ) : (
                        "La bitácora está vacía."
                      )}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
      </section>

      <Sheet open={Boolean(sel)} onOpenChange={(v) => !v && setSel(null)}>
        {/* con el prefijo data-[side=right] de la base: sin él la base (w-3/4, sm:max-w-sm) gana */}
        <SheetContent className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
          {sel && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle className="flex items-center gap-3 text-xl">
                  <DecisionBadge e={sel} /> <Direction e={sel} />
                </SheetTitle>
                <SheetDescription>
                  seq {sel.seq} · {peerOf(sel) ? nodeLabel(peerOf(sel)) : `se resolvió en ${nodeLabel(node)}`}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-6 px-4 pb-6">
                {selTx && (
                  <section>
                    <h3 className="mb-2 text-[15px] font-semibold">Partitura de esta transacción</h3>
                    <TxScore tx={selTx} />
                  </section>
                )}
                <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2 text-sm">
                  {Object.entries(sel).map(([k, v]) => (
                    <div key={k} className="contents">
                      <dt className="font-mono text-xs text-muted-foreground">{k}</dt>
                      <dd className={`break-all ${typeof v === "string" && v.length > 20 ? "font-mono text-xs" : ""}`}>{k === "purpose_code" ? purposeLabel(v as string) : Array.isArray(v) ? v.join(", ") : String(v)}</dd>
                    </div>
                  ))}
                </dl>
                <Reconcile e={sel} node={node} hub={hub} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** La contraparte registra el mismo tx_id (solo simulación: con hub solo se lee SEJUVE). */
function Reconcile({ e, node, hub }: { e: AuditEntry; node: LedgerNode; hub: boolean }) {
  const p = peerOf(e);
  const t = txOf(e);
  if (!p || !t || p === node || !(LEDGER_NODES as readonly string[]).includes(p)) return null;
  const peer = p as LedgerNode;
  if (hub) return <Desfase id="proxy-sejuve" />;
  const other = ledgerEntries(peer).filter((x) => "tx_id" in x && x.tx_id === t);
  const reqMatch = other.some((x) => "req_hash" in x && "req_hash" in e && x.req_hash === e.req_hash);
  return (
    <section className={`border-l-4 py-1 pl-4 ${other.length ? "border-ok" : "border-blocked"}`}>
      <h3 className="text-[15px] font-semibold">Conciliación</h3>
      <p className="text-sm">
        {other.length ? `${nodeLabel(peer)} tiene este tx_id (seq ${other.map((x) => x.seq).join(", ")})${reqMatch ? " · req_hash coincide" : ""}.` : `${nodeLabel(peer)} no tiene este tx_id.`}
      </p>
    </section>
  );
}
