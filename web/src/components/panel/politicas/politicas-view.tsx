"use client";
import { Check, CircleDashed } from "lucide-react";
import { nodeLabel } from "@/lib/arco/labels";

// ---------------------------------------------------------------- políticas

/** config/global_config.yaml v1. Quórum por custodio: lo firman STI y DPO SEJUVE; falta el DPO del custodio. */
const POLICIES = [
  {
    id: "POL-SEJUVE-RC-001",
    custodian: "registro_civil",
    pregunta: "¿Tiene entre 18 y 29 años?",
    campos: "CURP",
    fundamento: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II; Convenio SEJUVE-RC (art. 60)",
    firmas: [
      { quien: "STI", ok: true },
      { quien: "DPO SEJUVE", ok: true },
      { quien: "DPO Registro Civil", ok: false },
    ],
  },
  {
    id: "POL-SEJUVE-CEA-001",
    custodian: "cea",
    pregunta: "¿Su cuenta está activa en un municipio de Querétaro?",
    campos: "Cuenta CEA",
    fundamento: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II; Convenio SEJUVE-CEA (art. 60)",
    firmas: [
      { quien: "STI", ok: true },
      { quien: "DPO SEJUVE", ok: true },
      { quien: "DPO CEA", ok: false },
    ],
  },
];

function Firmas({ firmas }: { firmas: { quien: string; ok: boolean }[] }) {
  const n = firmas.filter((f) => f.ok).length;
  return (
    <div className="space-y-2">
      <p className="text-[15px] font-semibold">
        {n} de {firmas.length} · {n >= 2 ? <span className="text-ok">válida</span> : <span className="text-blocked">sin quórum</span>}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {firmas.map((f) => (
          <li key={f.quien} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-sm ${f.ok ? "border-ok/40 text-ok" : "border-dashed text-muted-foreground"}`}>
            {f.ok ? <Check className="size-3.5" /> : <CircleDashed className="size-3.5" />}
            {f.quien}
            {!f.ok && " · falta"}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PoliticasView() {
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <ul className="space-y-4">
        {POLICIES.map((p) => (
          <li key={p.id} className="grid gap-x-8 gap-y-4 rounded-xl border p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_21rem]">
            <div className="space-y-1">
              <p className="font-mono text-xs text-muted-foreground">{p.id}</p>
              <p className="text-xl font-semibold">SEJUVE → {nodeLabel(p.custodian)}</p>
              <p className="text-[15px] font-medium">{p.pregunta}</p>
            </div>
            <dl className="grid grid-cols-[7rem_1fr] content-start gap-x-3 gap-y-1.5 text-[15px]">
              <dt className="text-muted-foreground">Recibe</dt>
              <dd>Solo {p.campos}</dd>
              <dt className="text-muted-foreground">Cuota</dt>
              <dd>30/h por persona</dd>
              <dt className="text-muted-foreground">Fundamento</dt>
              <dd className="text-sm text-muted-foreground">{p.fundamento}</dd>
            </dl>
            <Firmas firmas={p.firmas} />
          </li>
        ))}
        <li className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-dashed p-5 text-[15px]">
          <span className="font-medium">¿Debe predial?</span>
          <span>Finanzas</span>
          <span className="font-medium text-blocked">Sin política: se bloquea y queda registrada.</span>
        </li>
      </ul>
      <p className="mt-3 text-sm text-muted-foreground">Vigencia: 27-nov-2026 → 4-dic-2026</p>
    </div>
  );
}
