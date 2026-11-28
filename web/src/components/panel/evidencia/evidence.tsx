"use client";
import { motion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { Check, Download, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { isoLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { fadeUp, stagger } from "@/lib/motion";
import { checkpoint, ledgerEntries, reconcile, verifyChain } from "../lib/ledger";
import { usePanelEvents } from "../lib/hooks";
import { getPanelState, setPanelState, usePanelState } from "../lib/panel-state";
import { sha256, sha256Bytes } from "../lib/sha256";
import { makeZip } from "../lib/zip";

interface FileSpec {
  name: string;
  proves: string;
  control: string;
}

export const FILES: FileSpec[] = [
  { name: "audit_log.jsonl", proves: "Cada consulta, con su hash y el de la anterior", control: "A.8.15" },
  { name: "chain_verification.json", proves: "Resultado firmado de recorrer la cadena", control: "A.8.15" },
  { name: "reconciliation.json", proves: "Lo que registra cada lado del mismo tx_id", control: "A.8.15" },
  { name: "checkpoints.json", proves: "Puntos de control atestiguados", control: "C21" },
  { name: "policy_snapshot.yaml", proves: "Políticas vigentes y sus firmas (2 de 3)", control: "A.5.15 · A.5.31" },
  { name: "access_review.csv", proves: "Quién tuvo qué rol y cuándo", control: "A.5.18" },
  { name: "soa_extract.html", proves: "Declaración de aplicabilidad, extracto", control: "6.1.3" },
  { name: "incidentes.json", proves: "Bitácora de vulneraciones", control: "art. 33" },
  { name: "pentest_report.html", proves: "Reporte de pruebas de seguridad (lo genera Robótica)", control: "A.8.29" },
];

type Built = { name: string; sha: string; bytes: number; included: boolean; data?: Uint8Array };

function buildFiles(events: readonly HubEvent[]): Built[] {
  const enc = new TextEncoder();
  const entries = ledgerEntries("sejuve");
  const chain = verifyChain("sejuve");
  const cp = checkpoint("sejuve");
  const content: Record<string, string | null> = {
    "audit_log.jsonl": entries.map((e) => JSON.stringify(e)).join("\n") + "\n",
    "chain_verification.json": JSON.stringify({ ...chain, verified_at: new Date().toISOString(), sha256: sha256(JSON.stringify(chain)), signature: null }, null, 2),
    "reconciliation.json": JSON.stringify({ against: ["registro_civil", "cea", "finanzas"], differences: reconcile() }, null, 2),
    "checkpoints.json": JSON.stringify(cp ? [cp] : [], null, 2),
    "policy_snapshot.yaml": "version: 1\npolicies:\n  - id: POL-SEJUVE-RC-001\n    signed_by: [sti, dpo_sejuve]\n    pending: [dpo_registro_civil]\n  - id: POL-SEJUVE-CEA-001\n    signed_by: [sti, dpo_sejuve]\n    pending: [dpo_cea]\n",
    "access_review.csv": "officer_ref,role,node,desde\nsejuve:op:demo,operador_tramite,sejuve,sesión de demo\n",
    "soa_extract.html": `<!doctype html><meta charset="utf-8"><title>SoA ARCO</title><h1>Extracto de la declaración de aplicabilidad</h1><ul>${Array.from(new Set(events.flatMap((e) => e.iso))).sort().map((c) => `<li>${c} ${isoLabel(c)}</li>`).join("")}</ul>`,
    "incidentes.json": JSON.stringify(events.filter((e) => e.kind === "incident"), null, 2),
    "pentest_report.html": null,
  };
  return FILES.map((f) => {
    const c = content[f.name];
    if (c === null || c === undefined) return { name: f.name, sha: "", bytes: 0, included: false };
    const data = enc.encode(c);
    return { name: f.name, sha: sha256(data), bytes: data.length, included: true, data };
  });
}

export interface EvidenceController {
  phase: "listo" | "punto" | "cadena" | "empacando" | "hecho";
  files: Built[] | null;
  zipSha: string | null;
  zipName: string;
  pressing: boolean;
  generate(fast?: boolean): Promise<void>;
  press(fast?: boolean): Promise<void>;
  download(): void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useEvidence(): EvidenceController {
  const events = usePanelEvents();
  const [phase, setPhase] = useState<EvidenceController["phase"]>("listo");
  const [files, setFiles] = useState<Built[] | null>(null);
  const [zip, setZip] = useState<Uint8Array | null>(null);
  const [pressing, setPressing] = useState(false);
  const d = new Date();
  const zipName = `evidencia_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.zip`;
  const generate = useCallback(
    async (fast = false) => {
      setFiles(null);
      setPhase("punto");
      await sleep(fast ? 50 : 700);
      setPhase("cadena");
      const r = verifyChain("sejuve");
      setPanelState((s) => ({ chainChecks: [...s.chainChecks, { at: Date.now(), ok: r.ok, checked: r.checked, breakAt: r.breakAt }] }));
      await sleep(fast ? 50 : 800);
      setPhase("empacando");
      const built = buildFiles(events);
      const z = makeZip(built.filter((b) => b.included).map((b) => ({ name: b.name, data: b.data! })));
      await sleep(fast ? 50 : 400);
      setFiles(built);
      setZip(z);
      setPhase("hecho");
    },
    [events],
  );
  const press = useCallback(
    async (fast = false) => {
      setPressing(true);
      await sleep(180);
      setPressing(false);
      await generate(fast);
    },
    [generate],
  );
  const zipSha = useMemo(() => (zip ? Array.from(sha256Bytes(zip), (b) => b.toString(16).padStart(2, "0")).join("") : null), [zip]);
  return {
    phase,
    files,
    zipSha,
    zipName,
    pressing,
    generate,
    press,
    download() {
      if (!zip) return;
      const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: "application/zip" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = zipName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    },
  };
}

/** Controles con evidencia en esta sesión: una línea por control, no tarjetas. */
export function IsoControlList({ events, limit, onPick, active }: { events: readonly HubEvent[]; limit?: number; onPick?: (c: string) => void; active?: string | null }) {
  const s = usePanelState();
  const since = s.sessionStart ? s.sessionStart / 1000 - 1 : 0;
  const rows = useMemo(() => {
    const m = new Map<string, { n: number; last: number }>();
    for (const e of events) {
      if (e.ts < since) continue;
      for (const c of e.iso) {
        const x = m.get(c) ?? { n: 0, last: 0 };
        x.n++;
        x.last = Math.max(x.last, e.ts);
        m.set(c, x);
      }
    }
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, limit);
  }, [events, since, limit]);
  if (!rows.length) return <p className="text-sm text-muted-foreground">Todavía no hay evidencia en esta sesión.</p>;
  return (
    <ul className="divide-y">
      {rows.map(([c, x]) => (
        <li key={c}>
          <button type="button" disabled={!onPick} onClick={() => onPick?.(c)} className={`grid w-full grid-cols-[4.5rem_1fr_auto] items-baseline gap-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring ${active === c ? "bg-muted" : ""} ${onPick ? "hover:bg-muted" : ""}`}>
            <span className="font-mono text-sm font-semibold">{c}</span>
            <span className="truncate text-[15px]">{isoLabel(c)}</span>
            <span className="font-mono text-xs text-muted-foreground tabular">
              {x.n} · {new Date(x.last * 1000).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false })}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function StepLine({ on, done, label }: { on: boolean; done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2.5 text-[15px]">
      {done ? <Check className="size-5 text-ok" /> : on ? <Spinner className="size-5" /> : <span className="size-5 rounded-full border border-border" />}
      <span className={done || on ? "" : "text-muted-foreground"}>{label}</span>
    </li>
  );
}

export function EvidencePanel({ c, compact = false }: { c: EvidenceController; compact?: boolean }) {
  const order = ["listo", "punto", "cadena", "empacando", "hecho"];
  const at = order.indexOf(c.phase);
  const chain = getPanelState().chainChecks.at(-1);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" className={`h-12 px-6 text-base font-semibold ${c.pressing ? "translate-y-px ring-3 ring-ring/50" : ""}`} disabled={at > 0 && at < 4} onClick={() => void c.generate()}>
          Generar Paquete de Evidencia
        </Button>
        {c.phase === "hecho" && (
          <Button variant="outline" size="lg" className="h-12" onClick={c.download}>
            <Download /> {c.zipName}
          </Button>
        )}
      </div>
      {at > 0 && (
        <ol className="space-y-1.5">
          <StepLine on={at === 1} done={at > 1} label="Emitir un punto de control" />
          <StepLine on={at === 2} done={at > 2} label={at > 2 && chain && !chain.ok ? `Verificar la cadena: ruptura en seq ${chain.breakAt}` : "Verificar la cadena"} />
          <StepLine on={at === 3} done={at > 3} label="Empacar y calcular SHA-256" />
        </ol>
      )}
      {c.files && (
        <div>
          <p className="mb-2 font-mono text-xs break-all text-muted-foreground">
            SHA-256 del zip: <span className="text-foreground">{c.zipSha}</span>
          </p>
          <motion.ul className="divide-y border-y" variants={stagger(0.05)} initial="hidden" animate="show">
            {c.files.map((f) => {
              const spec = FILES.find((x) => x.name === f.name)!;
              return (
                <motion.li key={f.name} variants={fadeUp} className={`grid gap-x-4 py-2 ${compact ? "grid-cols-[1fr_auto]" : "grid-cols-[14rem_1fr_7rem]"}`}>
                  <span className="flex items-center gap-2 font-mono text-sm font-medium">
                    {f.included ? <Check className="size-4 text-ok" /> : <Minus className="size-4 text-muted-foreground" />}
                    {f.name}
                  </span>
                  {!compact && <span className="text-sm text-muted-foreground">{spec.proves}</span>}
                  <span className="text-right font-mono text-xs text-muted-foreground">{spec.control}</span>
                  <span className={`col-span-full pl-6 font-mono text-[11px] ${f.included ? "text-muted-foreground" : "text-signal-ink"}`}>{f.included ? `${f.sha.slice(0, compact ? 32 : 64)}${compact ? "…" : ""}` : "no incluido: lo genera Robótica"}</span>
                </motion.li>
              );
            })}
          </motion.ul>
        </div>
      )}
      {!c.files && !compact && (
        <ul className="divide-y border-y">
          {FILES.map((f) => (
            <li key={f.name} className="grid grid-cols-[14rem_1fr_7rem] gap-x-4 py-2.5">
              <span className="font-mono text-sm font-medium">{f.name}</span>
              <span className="text-sm text-muted-foreground">{f.proves}</span>
              <span className="text-right font-mono text-xs text-muted-foreground">{f.control}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
