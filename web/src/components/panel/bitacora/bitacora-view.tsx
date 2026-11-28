"use client";
import { motion, useReducedMotion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, CornerDownRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { groupTransactions } from "@/lib/arco/derive";
import { isoLabel, nodeLabel, purposeLabel, reasonLabel } from "@/lib/arco/labels";
import type { AuditEntry } from "@/lib/arco/types";
import { IsoControlList } from "../evidencia/evidence";
import { fmtHora, usePanelEvents } from "../lib/hooks";
import { ledgerEntries, useHubAudit, type LedgerNode } from "../lib/ledger";
import { getPanelStore } from "../lib/source";
import { TxScore } from "../red/tx-sheet";
import { PageHead } from "../shell/page-head";

type Filter = "todo" | "permitidas" | "bloqueadas" | "incidentes" | "alertas";

function decisionOf(e: AuditEntry): { label: string; tone: "ok" | "blocked" | "neutral" | "incident" } {
  if (e.decision === "allow") return { label: "Permitida", tone: "ok" };
  if (e.decision === "deny") return { label: "Bloqueada", tone: "blocked" };
  if (e.decision === "incident") return { label: "Incidente", tone: "incident" };
  return { label: "Enviada", tone: "neutral" };
}

function DecisionBadge({ e }: { e: AuditEntry }) {
  const d = decisionOf(e);
  const shape =
    d.tone === "ok" ? <span className="size-2 rounded-full bg-ok" /> : d.tone === "blocked" ? <span className="h-1.5 w-3 rounded-[1px] bg-blocked" /> : d.tone === "incident" ? <span className="size-2 rotate-45 bg-blocked" /> : <span className="size-2 rounded-full border border-muted-foreground" />;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${d.tone === "ok" ? "text-ok" : d.tone === "blocked" || d.tone === "incident" ? "text-blocked" : "text-muted-foreground"}`}>
      {shape}
      {d.label}
    </span>
  );
}

function Direction({ e }: { e: AuditEntry }) {
  if (e.direction === "out") return <span className="inline-flex items-center gap-1"><ArrowUpRight className="size-4" />Salida</span>;
  if (e.direction === "local") return <span className="inline-flex items-center gap-1"><CornerDownRight className="size-4" />Local</span>;
  return <span className="inline-flex items-center gap-1"><ArrowDownLeft className="size-4" />Entrada</span>;
}

const peerOf = (e: AuditEntry) => ("peer" in e ? e.peer : null);
const txOf = (e: AuditEntry) => ("tx_id" in e ? e.tx_id : null);
const alertOf = (e: AuditEntry) => ("alert" in e ? e.alert : false);

export function BitacoraView({ node = "sejuve" }: { node?: LedgerNode }) {
  const { error } = useHubAudit();
  const events = usePanelEvents();
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("todo");
  const [q, setQ] = useState("");
  const [iso, setIso] = useState<string | null>(null);
  const [sel, setSel] = useState<AuditEntry | null>(null);
  const entries = ledgerEntries(node);
  const txs = useMemo(() => groupTransactions(events), [events]);
  const isoByTx = useMemo(() => new Map(txs.map((t) => [t.tx_id, t.iso])), [txs]);

  // filas presentes al montar: no se animan (el historial no se anima)
  const seen = useRef<Set<number> | null>(null);
  if (seen.current === null && entries.length) seen.current = new Set(entries.map((e) => e.seq));

  const rows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return [...entries]
      .reverse()
      .filter((e) => {
        if (filter === "permitidas" && e.decision !== "allow") return false;
        if (filter === "bloqueadas" && e.decision !== "deny") return false;
        if (filter === "incidentes" && e.decision !== "incident") return false;
        if (filter === "alertas" && !alertOf(e)) return false;
        if (iso) {
          const t = txOf(e);
          if (!t || !(isoByTx.get(t) ?? []).includes(iso)) return false;
        }
        if (qq) {
          const hay = [txOf(e), "subject_pseudonym" in e ? e.subject_pseudonym : "", e.hash].join(" ").toLowerCase();
          if (!hay.includes(qq)) return false;
        }
        return true;
      })
      .slice(0, 200);
  }, [entries, filter, q, iso, isoByTx]);

  const selTx = sel && txOf(sel) ? txs.find((t) => t.tx_id === txOf(sel)) ?? null : null;
  const hub = getPanelStore().source === "hub";

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead kicker="SEJUVE · Oficial de Protección de Datos" title="Bitácora de SEJUVE" lead="Cada entrada guarda el hash de la anterior. Seudónimos, nunca CURP. Lo más nuevo arriba." />
      {hub && error && <p className="mb-4 text-blocked">No se pudo leer la bitácora del nodo: {error}</p>}
      <div className="grid gap-8 2xl:grid-cols-[minmax(0,1fr)_22rem]">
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
            {iso && (
              <button type="button" className="rounded-md border px-2 py-1 font-mono text-xs hover:bg-muted" onClick={() => setIso(null)}>
                {iso} ✕
              </button>
            )}
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tx_id, seudónimo o hash" className="ml-auto h-9 w-64 font-mono text-sm" aria-label="Buscar en la bitácora" />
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
                  <TableHead className="hidden xl:table-cell">Funcionario</TableHead>
                  <TableHead className="hidden 2xl:table-cell">Seudónimo</TableHead>
                  <TableHead className="hidden lg:table-cell">Controles</TableHead>
                  <TableHead>Hash</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((e) => {
                  const fresh = seen.current !== null && !seen.current.has(e.seq) && !reduce;
                  const t = txOf(e);
                  const reason = "reason" in e ? e.reason : null;
                  return (
                    <motion.tr
                      key={e.seq}
                      layout={fresh ? "position" : false}
                      initial={fresh ? { backgroundColor: "var(--accent)" } : false}
                      animate={{ backgroundColor: "rgba(0,0,0,0)" }}
                      transition={{ duration: 0.7 }}
                      className="h-10 cursor-pointer border-b outline-none hover:bg-muted/60 focus-visible:bg-muted"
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
                        <DecisionBadge e={e} />
                        {alertOf(e) && <span className="ml-1.5 rounded-sm bg-signal px-1 font-mono text-[10px] font-semibold text-brand uppercase">alerta</span>}
                      </TableCell>
                      <TableCell className="max-w-[16rem] truncate">
                        {reason ? (
                          <>
                            {reasonLabel(reason)} <span className="font-mono text-[11px] text-muted-foreground">{reason}</span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden font-mono xl:table-cell">{"officer_ref" in e && e.officer_ref ? e.officer_ref : "—"}</TableCell>
                      <TableCell className="hidden font-mono 2xl:table-cell">{"subject_pseudonym" in e ? `${e.subject_pseudonym.slice(0, 10)}…` : "—"}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <span className="flex gap-1">
                          {(t ? isoByTx.get(t) ?? [] : []).slice(0, 3).map((c) => (
                            <Tooltip key={c}>
                              <TooltipTrigger render={<span />}>
                                <Badge variant="outline" className="font-mono text-[10px]">
                                  {c}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>{isoLabel(c)}</TooltipContent>
                            </Tooltip>
                          ))}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground">{e.hash.slice(0, 8)}</TableCell>
                    </motion.tr>
                  );
                })}
                {rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={10} className="py-10 text-center text-muted-foreground">
                      {entries.length ? "Nada con ese filtro." : hub ? "Cargando la bitácora del nodo…" : "La bitácora está vacía."}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <p className="mt-2 font-mono text-xs text-muted-foreground">{entries.length} entradas · se muestran hasta 200</p>
        </section>
        <aside>
          <h2 className="mb-1 text-[15px] font-semibold">Controles ISO con evidencia</h2>
          <p className="mb-2 text-sm text-muted-foreground">Clic filtra la bitácora.</p>
          <IsoControlList events={events} onPick={(c) => setIso(c === iso ? null : c)} active={iso} />
        </aside>
      </div>

      <Sheet open={Boolean(sel)} onOpenChange={(v) => !v && setSel(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {sel && (
            <>
              <SheetHeader className="border-b">
                <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Entrada seq {sel.seq}</p>
                <SheetTitle className="flex items-center gap-3 text-xl">
                  <DecisionBadge e={sel} /> <Direction e={sel} />
                </SheetTitle>
                <SheetDescription>{peerOf(sel) ? `Contraparte: ${nodeLabel(peerOf(sel))}` : "Sin contraparte: se resolvió en SEJUVE."}</SheetDescription>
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
                <Reconcile e={sel} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function Reconcile({ e }: { e: AuditEntry }) {
  const peer = peerOf(e) as LedgerNode | null;
  const t = txOf(e);
  if (!peer || !t || peer === "sejuve") return null;
  if (getPanelStore().source === "hub") return <p className="text-sm text-muted-foreground">La conciliación de esta fila necesita leer la bitácora de {nodeLabel(peer)}; desde la web hoy solo se llega a la de SEJUVE.</p>;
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
