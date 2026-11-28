"use client";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { ease, spring } from "@/lib/motion";
import { LEDGER_NODES, checkpoint, ledgerEntries, reconcile, useLedgerVersion, verifyChain, type ChainResult, type LedgerNode, type ReconRow } from "../lib/ledger";
import { fmtHora } from "../lib/hooks";
import { setPanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";
import { Desfase } from "../shell/desfase";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Titular de una cadena rota. Si falta una entrada se dice cuál (la cadena y el testigo coinciden);
 * "Ruptura en seq N" queda para cuando no falta ninguna y la N es la entrada alterada.
 */
export function titularRuptura(r: Pick<ChainResult, "breakAt" | "missing">): string {
  if (r.missing.length === 1) return `Falta la entrada ${r.missing[0]}`;
  if (r.missing.length > 1) return `Faltan las entradas ${r.missing.join(", ")}`;
  return `Ruptura en seq ${r.breakAt}`;
}

export interface IntegrityController {
  /** nodo cuya cadena se revisa */
  node: LedgerNode;
  running: boolean;
  /** ms epoch de la última revisión */
  checkedAt: number | null;
  progress: number;
  result: ChainResult | null;
  recon: ReconRow[] | null;
  pressing: boolean;
  run(fast?: boolean): Promise<ChainResult>;
  press(fast?: boolean): Promise<void>;
}

/**
 * tx_id que otro nodo registra como hablados con `node` y que `node` ya no tiene. Para SEJUVE es
 * `reconcile()` tal cual (el escenario lo usa); con hub no hay otras bitácoras: [].
 */
export function conciliar(node: LedgerNode): ReconRow[] {
  if (node === "sejuve") return reconcile();
  if (getPanelStore().source === "hub") return [];
  const mine = new Set(ledgerEntries(node).flatMap((e) => ("tx_id" in e ? [e.tx_id] : [])));
  const out: ReconRow[] = [];
  for (const n of LEDGER_NODES) {
    if (n === node) continue;
    for (const e of ledgerEntries(n)) {
      if (!("tx_id" in e) || !("peer" in e) || e.peer !== node || mine.has(e.tx_id)) continue;
      out.push({ tx_id: e.tx_id, has: n, lacks: node, decision: e.decision, reason: "reason" in e ? (e.reason as string) : null });
    }
  }
  return out;
}

/**
 * `ritmo` (por omisión, el del escenario): la revisión avanza con una barra para que se vea en el
 * proyector. Sin ritmo (la vista de trabajo), corre directo.
 */
export function useIntegrity(node: LedgerNode = "sejuve", { ritmo = true }: { ritmo?: boolean } = {}): IntegrityController {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ChainResult | null>(null);
  const [checkedAt, setCheckedAt] = useState<number | null>(null);
  const [recon, setRecon] = useState<ReconRow[] | null>(null);
  const [pressing, setPressing] = useState(false);
  const run = useCallback(
    async (fast = false) => {
      setRunning(true);
      setResult(null);
      setRecon(null);
      if (ritmo) {
        const steps = fast ? 2 : 14;
        for (let i = 1; i <= steps; i++) {
          setProgress(Math.round((i / steps) * 100));
          await sleep(fast ? 20 : 110);
        }
      }
      const r = verifyChain(node);
      setResult(r);
      setCheckedAt(Date.now());
      setRecon(conciliar(node));
      setRunning(false);
      // la partitura marca rupturas de la cadena de SEJUVE: solo esas se registran
      if (node === "sejuve") setPanelState((s) => ({ chainChecks: [...s.chainChecks, { at: Date.now(), ok: r.ok, checked: r.checked, breakAt: r.breakAt, breakTs: r.breakTs }] }));
      return r;
    },
    [node, ritmo],
  );
  const press = useCallback(
    async (fast = false) => {
      setPressing(true);
      await sleep(180);
      setPressing(false);
      await run(fast);
    },
    [run],
  );
  return { node, running, checkedAt, progress, result, recon, pressing, run, press };
}

/** Cinta de eslabones: la cadena dibujada como un carril; la ruptura parte un eslabón en rojo. */
export function ChainRibbon({ node = "sejuve", result, sweeping, max = 28 }: { node?: LedgerNode; result: ChainResult | null; sweeping: boolean; max?: number }) {
  useLedgerVersion();
  const reduce = useReducedMotion();
  const entries = ledgerEntries(node);
  // seq visibles + los que faltan, para dibujar el hueco donde estaba el borrado
  const seqs = useMemo(() => {
    const out: { seq: number; missing: boolean }[] = [];
    let prev = 0;
    for (const e of entries) {
      for (let s = prev + 1; s < e.seq; s++) out.push({ seq: s, missing: true });
      out.push({ seq: e.seq, missing: false });
      prev = e.seq;
    }
    for (const m of result?.missing ?? []) if (m > prev) out.push({ seq: m, missing: true });
    return out;
  }, [entries, result]);
  const focus = result?.breakAt ?? null;
  let from = Math.max(0, seqs.length - max);
  if (focus) {
    const i = seqs.findIndex((x) => x.seq === focus);
    if (i >= 0) from = Math.max(0, Math.min(i - Math.floor(max * 0.6), seqs.length - max));
  }
  const shown = seqs.slice(from, from + max);
  const linkW = 56;
  const W = linkW * max;
  const H = 96;
  const cy = 44;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={result ? (result.ok ? `Cadena íntegra del ${result.first} al ${result.last}` : titularRuptura(result)) : "Cadena de la bitácora"}>
      <line x1={0} x2={W} y1={cy} y2={cy} stroke="var(--border)" strokeWidth={2} />
      {shown.map((x, i) => {
        const lx = i * linkW + 4;
        const w = linkW - 8;
        const broken = !result?.ok && x.seq === result?.breakAt;
        const gone = x.missing;
        const checked = result !== null;
        return (
          <g key={x.seq}>
            {gone ? (
              <rect x={lx} y={cy - 14} width={w} height={28} rx={6} fill="none" stroke="var(--blocked)" strokeWidth={2} strokeDasharray="4 4" />
            ) : broken ? (
              <motion.g initial={reduce ? false : { y: 0 }} animate={{ y: 0 }}>
                <motion.rect x={lx} y={cy - 14} width={w / 2 - 3} height={28} rx={6} fill="var(--blocked)" initial={reduce ? false : { x: 0, rotate: 0 }} animate={{ x: -4, rotate: -8 }} transition={spring.snappy} style={{ transformOrigin: `${lx + w / 4}px ${cy}px` }} />
                <motion.rect x={lx + w / 2 + 3} y={cy - 14} width={w / 2 - 3} height={28} rx={6} fill="var(--blocked)" initial={reduce ? false : { x: 0, rotate: 0 }} animate={{ x: 4, rotate: 8 }} transition={spring.snappy} style={{ transformOrigin: `${lx + (3 * w) / 4}px ${cy}px` }} />
              </motion.g>
            ) : (
              <rect x={lx} y={cy - 14} width={w} height={28} rx={6} fill={checked && result?.ok ? "var(--foreground)" : checked && focus && x.seq > focus ? "var(--muted-foreground)" : "var(--foreground)"} opacity={checked && focus && x.seq > focus ? 0.35 : 1} />
            )}
            {!gone && !broken && <rect x={lx + w * 0.3} y={cy - 4} width={w * 0.4} height={8} rx={4} fill="var(--background)" />}
            {(i % 4 === 0 || broken || gone) && (
              <text x={i === shown.length - 1 ? lx + w : lx + w / 2} y={cy + 36} fontSize={13} textAnchor={i === shown.length - 1 ? "end" : "middle"} fill={broken || gone ? "var(--blocked)" : "var(--muted-foreground)"} className="font-mono" fontWeight={broken || gone ? 700 : 400}>
                {gone ? `${x.seq} borrada` : x.seq}
              </text>
            )}
          </g>
        );
      })}
      {sweeping && !reduce && (
        <motion.rect y={cy - 22} width={linkW * 2} height={44} fill="var(--ring)" opacity={0.25} initial={{ x: 0 }} animate={{ x: W - linkW * 2 }} transition={{ duration: 1.5, ease: ease.inOut, repeat: 0 }} />
      )}
    </svg>
  );
}

/**
 * Revisión de la cadena de un nodo. `compact` es el escenario: cinta de eslabones y barra de avance
 * para el proyector. En la vista de trabajo, solo el botón, el resultado, la conciliación y el
 * testigo.
 */
export function IntegrityPanel({ c, compact = false }: { c: IntegrityController; compact?: boolean }) {
  useLedgerVersion();
  const hub = getPanelStore().source === "hub";
  const node = c.node;
  // al cambiar de nodo (selector de R6) el resultado anterior no es de este nodo
  const r = c.result?.node === node ? c.result : null;
  const entries = ledgerEntries(node);
  const cp = checkpoint(node);
  const otros = LEDGER_NODES.filter((n) => n !== node).map(nodeLabel);
  // el contador de arriba es en vivo; el resultado es de la revisión: se dice cuántas llegaron después
  const nuevas = r ? entries.filter((e) => e.seq > r.last).length : 0;
  const despues = !compact && nuevas > 0 && <span className="text-muted-foreground"> Después llegaron {nuevas} {nuevas === 1 ? "entrada" : "entradas"} más.</span>;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" className={`h-12 px-6 text-base font-semibold ${c.pressing ? "translate-y-px ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`} onClick={() => void c.run()} disabled={c.running}>
          Verificar cadena
        </Button>
        {compact && c.running && <Progress value={c.progress} className="w-48" aria-label="Recorriendo la cadena" />}
        {compact && c.running && <span className="font-mono text-sm text-muted-foreground">recorriendo seq 1 → {entries.at(-1)?.seq ?? 0}</span>}
        {!compact && (
          <span className="text-[15px] text-muted-foreground tabular">
            {entries.length ? `Bitácora de ${nodeLabel(node)}: ${entries.length} ${entries.length === 1 ? "entrada" : "entradas"}, seq ${entries[0].seq}–${entries.at(-1)!.seq}` : `La bitácora de ${nodeLabel(node)} está vacía.`}
          </span>
        )}
      </div>

      {compact && (
        <section aria-label={`Cadena de ${nodeLabel(node)}`}>
          <h3 className="mb-1 text-[15px] font-semibold">Bitácora de {nodeLabel(node)}</h3>
          <ChainRibbon node={node} result={r} sweeping={c.running} max={11} />
        </section>
      )}

      {r && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: ease.out }} role="status" className={`border-l-4 py-1 pl-5 ${r.ok ? "border-ok" : "border-blocked"}`}>
          {r.ok ? (
            <>
              <p className="text-2xl font-semibold tracking-tight text-ok">
                Cadena íntegra: {r.first}–{r.last}
              </p>
              <p className="mt-1 text-[15px]">
                {r.recomputed ? "Cada hash se recalculó y coincide." : "Cada entrada apunta al hash de la anterior."}
                {!compact && c.checkedAt && <span className="text-muted-foreground"> Revisada a las {fmtHora(c.checkedAt)}.</span>}
                {despues}
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-semibold tracking-tight text-blocked">{titularRuptura(r)}</p>
              <p className="mt-1 text-[15px]">
                {r.by === "testigo"
                  ? `El testigo externo ${r.missing.length > 1 ? "las tenía registradas" : "la tenía registrada"}.`
                  : r.missing.length
                    ? `La entrada ${r.breakAt} apunta a una que ya no está.`
                    : `El hash de la entrada ${r.breakAt} no coincide con el de la anterior.`}
                {!compact && c.checkedAt && <span className="text-muted-foreground"> Revisada a las {fmtHora(c.checkedAt)}.</span>}
                {despues}
              </p>
            </>
          )}
        </motion.div>
      )}

      {r && c.recon && (
        <section aria-label="Conciliación">
          <h3 className="mb-2 text-[15px] font-semibold">Conciliación</h3>
          {hub ? (
            <Desfase id="proxy-sejuve" />
          ) : c.recon.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">Sin diferencias con {otros.slice(0, -1).join(", ")} y {otros.at(-1)}.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quién la registra</TableHead>
                  <TableHead>tx_id</TableHead>
                  <TableHead>Qué registró</TableHead>
                  <TableHead>En {nodeLabel(node)}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {c.recon.map((x) => (
                  <TableRow key={x.tx_id + x.has}>
                    <TableCell className="font-medium">{nodeLabel(x.has)}</TableCell>
                    <TableCell className="font-mono text-xs">{x.tx_id.slice(0, 12)}…</TableCell>
                    <TableCell>{x.decision === "deny" ? `Bloqueó: ${reasonLabel(x.reason)}` : "Respondió"}</TableCell>
                    <TableCell className="font-medium text-blocked">Ya no la tiene</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      )}

      {!compact && (
        <section aria-label="Testigo externo" className="border-t pt-5">
          <h3 className="text-[15px] font-semibold">Testigo externo</h3>
          {hub ? (
            <Desfase id="testigo-api" className="mt-1" />
          ) : cp ? (
            <p className="mt-1 text-[15px]">
              Último punto de control: seq <span className="font-mono">{cp.seq}</span> · <span className="font-mono text-xs">{cp.head.slice(0, 16)}…</span> · {fmtHora(cp.ts)}.{" "}
              {cp.still ? <span className="text-ok">Sigue en la bitácora.</span> : <span className="text-blocked">Ya no está en la bitácora.</span>}
            </p>
          ) : (
            <p className="mt-1 text-muted-foreground">Todavía no hay punto de control.</p>
          )}
        </section>
      )}
    </div>
  );
}
