"use client";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { ease, spring } from "@/lib/motion";
import { checkpoint, ledgerEntries, reconcile, useLedgerVersion, verifyChain, type ChainResult, type LedgerNode, type ReconRow } from "../lib/ledger";
import { fmtHora } from "../lib/hooks";
import { setPanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface IntegrityController {
  running: boolean;
  progress: number;
  result: ChainResult | null;
  recon: ReconRow[] | null;
  pressing: boolean;
  run(fast?: boolean): Promise<ChainResult>;
  press(fast?: boolean): Promise<void>;
}

export function useIntegrity(node: LedgerNode = "sejuve"): IntegrityController {
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ChainResult | null>(null);
  const [recon, setRecon] = useState<ReconRow[] | null>(null);
  const [pressing, setPressing] = useState(false);
  const run = useCallback(
    async (fast = false) => {
      setRunning(true);
      setResult(null);
      setRecon(null);
      const steps = fast ? 2 : 14;
      for (let i = 1; i <= steps; i++) {
        setProgress(Math.round((i / steps) * 100));
        await sleep(fast ? 20 : 110);
      }
      const r = verifyChain(node);
      setResult(r);
      setRecon(reconcile());
      setRunning(false);
      setPanelState((s) => ({ chainChecks: [...s.chainChecks, { at: Date.now(), ok: r.ok, checked: r.checked, breakAt: r.breakAt, breakTs: r.breakTs }] }));
      return r;
    },
    [node],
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
  return { running, progress, result, recon, pressing, run, press };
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
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={result ? (result.ok ? `Cadena íntegra del ${result.first} al ${result.last}` : `Ruptura en seq ${result.breakAt}`) : "Cadena de la bitácora"}>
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

export function IntegrityPanel({ c, compact = false }: { c: IntegrityController; compact?: boolean }) {
  useLedgerVersion();
  const hub = getPanelStore().source === "hub";
  const r = c.result;
  const cp = checkpoint("sejuve");
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" className={`h-12 px-6 text-base font-semibold ${c.pressing ? "translate-y-px ring-3 ring-ring/50" : ""}`} onClick={() => void c.run()} disabled={c.running}>
          Verificar cadena
        </Button>
        {c.running && <Progress value={c.progress} className="w-48" aria-label="Recorriendo la cadena" />}
        {c.running && <span className="font-mono text-sm text-muted-foreground">recorriendo seq 1 → {ledgerEntries("sejuve").at(-1)?.seq ?? 0}</span>}
      </div>

      <section aria-label="Cadena de SEJUVE">
        <div className="mb-1 flex items-baseline justify-between">
          <h3 className="text-[15px] font-semibold">Bitácora de SEJUVE</h3>
          <span className="font-mono text-xs text-muted-foreground">últimos eslabones</span>
        </div>
        <ChainRibbon result={r} sweeping={c.running} max={compact ? 11 : 24} />
      </section>

      {r && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: ease.out }} role="status" className={`border-l-4 py-1 pl-5 ${r.ok ? "border-ok" : "border-blocked"}`}>
          {r.ok ? (
            <>
              <p className="text-2xl font-semibold tracking-tight text-ok">
                Cadena íntegra: {r.first}–{r.last}
              </p>
              <p className="mt-1 text-[15px]">{r.recomputed ? "Cada hash se recalculó y coincide con el anterior." : "Cada entrada apunta al hash de la anterior."}</p>
            </>
          ) : (
            <>
              <p className="text-2xl font-semibold tracking-tight text-blocked">Ruptura en seq {r.breakAt}</p>
              <p className="mt-1 text-[15px]">
                {r.by === "testigo"
                  ? `Falta la entrada ${r.missing.join(", ")}: el testigo externo la había atestiguado como cabeza de la cadena y la base ya no la tiene.`
                  : `${r.missing.length ? `Falta la entrada ${r.missing.join(", ")}: ` : ""}el hash de la ${r.breakAt} no coincide con el de la anterior. Lo que pasó después de la ${r.missing[0] ?? r.breakAt} ya no se puede dar por bueno.`}
              </p>
            </>
          )}
        </motion.div>
      )}

      {c.recon && (
        <section aria-label="Conciliación">
          <h3 className="mb-2 text-[15px] font-semibold">Conciliación con las otras dependencias</h3>
          {hub ? (
            <p className="text-sm text-muted-foreground">Desde la web solo se llega a la bitácora de SEJUVE. Falta el proxy del hub a las demás (DISENO §9.4).</p>
          ) : c.recon.length === 0 ? (
            <p className="text-[15px] text-muted-foreground">Cada transacción que registran Registro Civil, CEA y Finanzas también está en SEJUVE.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Quién la registra</TableHead>
                  <TableHead>tx_id</TableHead>
                  <TableHead>Qué registró</TableHead>
                  <TableHead>En SEJUVE</TableHead>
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
        <section aria-label="Testigo externo" className="grid gap-6 border-t pt-5 md:grid-cols-2">
          <div>
            <h3 className="text-[15px] font-semibold">Testigo externo</h3>
            {cp ? (
              <p className="mt-1 text-[15px]">
                Último punto de control: seq <span className="font-mono">{cp.seq}</span> · <span className="font-mono text-xs">{cp.head.slice(0, 16)}…</span> · {fmtHora(cp.ts)}.{" "}
                {cp.still ? <span className="text-ok">La bitácora todavía lo contiene.</span> : <span className="text-blocked">La bitácora ya no lo contiene.</span>}
              </p>
            ) : (
              <p className="mt-1 text-muted-foreground">Todavía no hay punto de control.</p>
            )}
          </div>
          <div className="text-sm text-muted-foreground">
            <h3 className="text-[15px] font-semibold text-foreground">Qué cubre cada mecanismo</h3>
            <p className="mt-1">Cadena y firmas: cualquier cambio o borrado dentro de una bitácora. Conciliación: lo que una dependencia tiene y la otra no. Testigo: que no se reescriba toda la cadena. Cualquier alteración se detecta.</p>
          </div>
        </section>
      )}
    </div>
  );
}
