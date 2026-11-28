"use client";
import { motion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import { Check, Download, Minus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";
import { isoLabel, nodeLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { fadeUp, stagger } from "@/lib/motion";
import { conciliar } from "../integridad/integrity";
import { LEDGER_NODES, checkpoint, ledgerEntries, verifyChain, type ChainResult, type LedgerNode } from "../lib/ledger";
import { usePanelEvents } from "../lib/hooks";
import { setPanelState, usePanelState } from "../lib/panel-state";
import { sha256, sha256Bytes } from "../lib/sha256";
import { getPanelStore, type DataSource } from "../lib/source";
import { makeZip } from "../lib/zip";

/** Archivos del paquete, en orden. Los que no se pueden armar en el navegador salen "no incluido". */
export const ARCHIVOS = ["audit_log.jsonl", "chain_verification.json", "reconciliation.json", "checkpoints.json", "policy_snapshot.yaml", "incidentes.json", "pentest_report.html"] as const;

export type Built = { name: string; sha: string; bytes: number; included: boolean; data?: Uint8Array; motivo?: string };

const yamlEscalar = (v: unknown) => (typeof v === "string" ? JSON.stringify(v) : v === null || v === undefined ? "null" : String(v));

/** YAML mínimo (objetos, listas y escalares) para `policy_snapshot.yaml`. Las cadenas van entre comillas dobles. */
export function aYaml(v: unknown, sangria = ""): string {
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    if (v.every((x) => x === null || typeof x !== "object")) return `[${v.map(yamlEscalar).join(", ")}]`;
    return "\n" + v.map((x) => `${sangria}- ${aYaml(x, `${sangria}  `).trimStart()}`).join("\n");
  }
  if (v && typeof v === "object") {
    const pares = Object.entries(v);
    if (!pares.length) return "{}";
    return (
      "\n" +
      pares
        .map(([k, x]) => {
          const y = aYaml(x, `${sangria}  `);
          return `${sangria}${k}:${y.startsWith("\n") ? y : ` ${y}`}`;
        })
        .join("\n")
    );
  }
  return yamlEscalar(v);
}

/** Políticas vigentes y sus firmas, de la copia firmada (no a mano). */
export function policySnapshot(): string {
  const { version, issued_at, expires_at, policies, signatures } = CONFIG_FIRMADA;
  return aYaml({ version, issued_at, expires_at, policies, signatures }).trimStart() + "\n";
}

/** Contenido del paquete de un nodo. Con hub no hay otras bitácoras ni testigo: esos archivos no se incluyen. */
export function buildFiles(events: readonly HubEvent[], node: LedgerNode, fuente: DataSource = getPanelStore().source): Built[] {
  const enc = new TextEncoder();
  const hub = fuente === "hub";
  const entries = ledgerEntries(node);
  const chain = verifyChain(node);
  const cp = checkpoint(node);
  const content: Record<(typeof ARCHIVOS)[number], string | { motivo: string }> = {
    "audit_log.jsonl": entries.map((e) => JSON.stringify(e)).join("\n") + (entries.length ? "\n" : ""),
    "chain_verification.json": JSON.stringify({ ...chain, verified_at: new Date().toISOString(), signature: null }, null, 2),
    "reconciliation.json": hub ? { motivo: "desde la web solo se lee la bitácora de SEJUVE" } : JSON.stringify({ node, against: LEDGER_NODES.filter((n) => n !== node), differences: conciliar(node) }, null, 2),
    "checkpoints.json": hub ? { motivo: "la web no puede leer el testigo del nodo" } : JSON.stringify(cp ? [{ node, seq: cp.seq, head_hash: cp.head, ts: cp.ts }] : [], null, 2),
    "policy_snapshot.yaml": policySnapshot(),
    "incidentes.json": JSON.stringify(events.filter((e) => e.kind === "incident" && (e.node === node || e.peer === node)), null, 2),
    "pentest_report.html": { motivo: "lo entrega el equipo de pruebas" },
  };
  return ARCHIVOS.map((name) => {
    const c = content[name];
    if (typeof c !== "string") return { name, sha: "", bytes: 0, included: false, motivo: c.motivo };
    const data = enc.encode(c);
    return { name, sha: sha256(data), bytes: data.length, included: true, data };
  });
}

export interface EvidenceController {
  phase: "listo" | "punto" | "cadena" | "empacando" | "hecho";
  node: LedgerNode;
  files: Built[] | null;
  /** resultado de recorrer la cadena al armar el paquete */
  chain: ChainResult | null;
  zipSha: string | null;
  zipName: string;
  pressing: boolean;
  generate(fast?: boolean): Promise<void>;
  press(fast?: boolean): Promise<void>;
  download(): void;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * `ritmo` (por omisión, el del escenario): cada paso se ve en el proyector. Sin ritmo (la vista de
 * trabajo), se arma directo.
 */
export function useEvidence({ node = "sejuve", ritmo = true }: { node?: LedgerNode; ritmo?: boolean } = {}): EvidenceController {
  const events = usePanelEvents();
  const [phase, setPhase] = useState<EvidenceController["phase"]>("listo");
  const [files, setFiles] = useState<Built[] | null>(null);
  const [chain, setChain] = useState<ChainResult | null>(null);
  const [zip, setZip] = useState<Uint8Array | null>(null);
  const [pressing, setPressing] = useState(false);
  const d = new Date();
  const zipName = `evidencia_${node}_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.zip`;
  const generate = useCallback(
    async (fast = false) => {
      const pausa = (ms: number) => (ritmo ? sleep(fast ? 50 : ms) : Promise.resolve());
      setFiles(null);
      setChain(null);
      setPhase("punto");
      await pausa(700);
      setPhase("cadena");
      const r = verifyChain(node);
      setChain(r);
      if (node === "sejuve") setPanelState((s) => ({ chainChecks: [...s.chainChecks, { at: Date.now(), ok: r.ok, checked: r.checked, breakAt: r.breakAt }] }));
      await pausa(800);
      setPhase("empacando");
      const built = buildFiles(events, node);
      const z = makeZip(built.filter((b) => b.included).map((b) => ({ name: b.name, data: b.data! })));
      await pausa(400);
      setFiles(built);
      setZip(z);
      setPhase("hecho");
    },
    [events, node, ritmo],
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
    node,
    files,
    chain,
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

/** `roto`: el paso terminó con ruptura (rojo, no la palomita verde de lo que salió bien) */
function StepLine({ on, done, roto = false, label }: { on: boolean; done: boolean; roto?: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2.5 text-[15px]">
      {done && roto ? <X className="size-5 text-blocked" /> : done ? <Check className="size-5 text-ok" /> : on ? <Spinner className="size-5" /> : <span className="size-5 rounded-full border border-border" />}
      <span className={done || on ? "" : "text-muted-foreground"}>{label}</span>
    </li>
  );
}

/**
 * Paquete de evidencia de un nodo. `compact` es el escenario: los pasos se ven avanzar. En la vista
 * de trabajo, antes de generar solo está el botón; después, la cadena, el SHA-256 del zip y cada
 * archivo con el suyo.
 */
export function EvidencePanel({ c, compact = false }: { c: EvidenceController; compact?: boolean }) {
  const order = ["listo", "punto", "cadena", "empacando", "hecho"];
  const at = order.indexOf(c.phase);
  const hub = getPanelStore().source === "hub";
  const chain = c.chain;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Button size="lg" className={`h-12 px-6 text-base font-semibold ${c.pressing ? "translate-y-px ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`} disabled={at > 0 && at < 4} onClick={() => void c.generate()}>
          Generar paquete de evidencia
        </Button>
        {c.phase === "hecho" && (
          <Button variant="outline" size="lg" className="h-12" onClick={c.download}>
            <Download /> {c.zipName}
          </Button>
        )}
      </div>
      {compact && at > 0 && (
        <ol className="space-y-1.5">
          {!hub && <StepLine on={at === 1} done={at > 1} label="Emitir un punto de control" />}
          <StepLine on={at === 2} done={at > 2} roto={Boolean(chain && !chain.ok)} label={at > 2 && chain && !chain.ok ? `Verificar la cadena: ruptura en seq ${chain.breakAt}` : "Verificar la cadena"} />
          <StepLine on={at === 3} done={at > 3} label="Empacar y calcular SHA-256" />
        </ol>
      )}
      {!compact && c.files && chain && (
        <p role="status" className={`border-l-4 py-1 pl-4 text-[15px] ${chain.ok ? "border-ok" : "border-blocked"}`}>
          {chain.ok ? (
            <>
              <span className="font-semibold text-ok">Cadena íntegra</span> en {nodeLabel(c.node)}: seq {chain.first}–{chain.last}.
            </>
          ) : (
            <>
              <span className="font-semibold text-blocked">Ruptura en seq {chain.breakAt}</span> en {nodeLabel(c.node)}. El paquete la incluye tal cual.
            </>
          )}
        </p>
      )}
      {c.files && (
        <div>
          <p className="mb-2 font-mono text-xs break-all text-muted-foreground">
            SHA-256 del zip: <span className="text-foreground">{c.zipSha}</span>
          </p>
          <motion.ul className="divide-y border-y" variants={stagger(0.05)} initial="hidden" animate="show">
            {c.files.map((f) => (
              <motion.li key={f.name} variants={fadeUp} className="grid gap-x-4 gap-y-0.5 py-2 md:grid-cols-[14rem_1fr]">
                <span className="flex items-center gap-2 font-mono text-sm font-medium">
                  {f.included ? <Check className="size-4 text-ok" /> : <Minus className="size-4 text-muted-foreground" />}
                  {f.name}
                </span>
                <span className={`min-w-0 pl-6 font-mono text-[11px] md:self-center md:pl-0 ${f.included ? "break-all text-muted-foreground" : "text-signal-ink"} ${compact ? "md:col-span-2 md:pl-6" : ""}`}>
                  {f.included ? `${f.sha.slice(0, compact ? 32 : 64)}${compact ? "…" : ""}` : `no incluido: ${f.motivo}`}
                </span>
              </motion.li>
            ))}
          </motion.ul>
        </div>
      )}
    </div>
  );
}
