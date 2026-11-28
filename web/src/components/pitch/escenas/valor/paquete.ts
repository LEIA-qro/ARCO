/**
 * Paquete de evidencia guionizado para las escenas del momento «valor» (sin red, sin el store del panel).
 *
 * - Los nombres y el orden de los archivos son los REALES (`ARCHIVOS` de panel/evidencia/evidence.tsx);
 *   `pentest_report.html` sale «no incluido» con el motivo real, como en el panel (6 de 7 incluidos).
 * - `policy_snapshot.yaml` es el real (`policySnapshot()`, de la copia firmada). Lo demás es contenido
 *   sintético con la forma real (ChainResult, eventos de incidente), y sus SHA-256 son de ese contenido.
 * - El zip es el de `makeZip` (el del panel) y su SHA-256 es el de esos bytes: el mismo día, el mismo hash.
 * - La ruptura (seq 24) es la del momento anterior (tamper). Si ese equipo fija otro seq, cambia `SEQ_RUPTURA`.
 *
 * No usa `useEvidence` (su `generate` escribe `usePanelState` y lee el store, que arranca tráfico aleatorio)
 * ni `buildFiles` (pone la hora real en `chain_verification.json`).
 */
import type { Built, EvidenceController } from "@/components/panel/evidencia/evidence";
import { ARCHIVOS, policySnapshot } from "@/components/panel/evidencia/evidence";
import type { ChainResult } from "@/components/panel/lib/ledger";
import { sha256, sha256Bytes } from "@/components/panel/lib/sha256";
import { makeZip } from "@/components/panel/lib/zip";
import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";

export const SEQ_RUPTURA = 24;
const ULTIMO_SEQ = 31;

export const CADENA_ROTA: ChainResult = {
  node: "sejuve",
  ok: false,
  checked: ULTIMO_SEQ - 1,
  first: 1,
  last: ULTIMO_SEQ,
  breakAt: SEQ_RUPTURA,
  missing: [SEQ_RUPTURA - 1],
  recomputed: true,
  by: "cadena",
  breakTs: null,
};

/** fecha local AAAA-MM-DD de un epoch en ms */
export function dia(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** el nombre que pone el panel real: `evidencia_<nodo>_AAAA-MM-DD.zip` */
export const nombreZip = (ms: number) => `evidencia_sejuve_${dia(ms)}.zip`;

/** fundamento legal tal como lo cita la política firmada (la parte de la ley, sin reglas ni convenio) */
export const FUNDAMENTO = CONFIG_FIRMADA.policies[0].legal_basis.split(";")[0].trim();

const MOTIVO_PENTEST = "sale de python -m attacks.run";

function contenido(diaIso: string): Record<(typeof ARCHIVOS)[number], string | null> {
  const lineas: string[] = [];
  for (let s = 1; s <= ULTIMO_SEQ; s++) if (s !== SEQ_RUPTURA - 1) lineas.push(JSON.stringify({ seq: s, node: "sejuve", synthetic: true }));
  return {
    "audit_log.jsonl": lineas.join("\n") + "\n",
    "chain_verification.json": JSON.stringify({ ...CADENA_ROTA, verified_at: `${diaIso}T12:00:00.000Z`, signature: null }, null, 2),
    "reconciliation.json": JSON.stringify({ node: "sejuve", against: ["registro_civil", "cea", "finanzas"], differences: [{ seq: SEQ_RUPTURA - 1, has: "finanzas", lacks: "sejuve" }] }, null, 2),
    "checkpoints.json": JSON.stringify([{ node: "sejuve", seq: ULTIMO_SEQ, synthetic: true }], null, 2),
    "policy_snapshot.yaml": policySnapshot(),
    "incidentes.json": JSON.stringify([{ node: "finanzas", kind: "incident", peer: "sejuve", decision: "deny", reason: "POLICY_NO_PURPOSE" }], null, 2),
    "pentest_report.html": null,
  };
}

export interface Paquete {
  files: Built[];
  zipSha: string;
  zipName: string;
}

export function armarPaquete(ms: number): Paquete {
  const enc = new TextEncoder();
  const c = contenido(dia(ms));
  const files: Built[] = ARCHIVOS.map((name) => {
    const txt = c[name];
    if (txt === null) return { name, sha: "", bytes: 0, included: false, motivo: MOTIVO_PENTEST };
    const data = enc.encode(txt);
    return { name, sha: sha256(data), bytes: data.length, included: true, data };
  });
  const zip = makeZip(files.filter((f) => f.included).map((f) => ({ name: f.name, data: f.data! })));
  const zipSha = Array.from(sha256Bytes(zip), (b) => b.toString(16).padStart(2, "0")).join("");
  return { files, zipSha, zipName: nombreZip(ms) };
}

const nada = async () => {};

/** controlador fijo para `EvidencePanel`: la fase la dice el guion; ningún manejador hace nada */
export function controladorEvidencia(fase: EvidenceController["phase"], oprimido: boolean, paquete: Paquete): EvidenceController {
  const orden = ["listo", "punto", "cadena", "empacando", "hecho"];
  const at = orden.indexOf(fase);
  return {
    phase: fase,
    node: "sejuve",
    files: fase === "hecho" ? paquete.files : null,
    chain: at >= 2 ? CADENA_ROTA : null,
    zipSha: fase === "hecho" ? paquete.zipSha : null,
    zipName: paquete.zipName,
    pressing: oprimido,
    generate: nada,
    press: nada,
    download: () => {},
  };
}

/**
 * Control del Anexo A que respalda cada archivo (BLUEPRINT.md §4, tabla de evidencia viva): A.8.15 es la
 * bitácora encadenada, firmada y de dos lados (bitácora, verificación, conciliación y testigo); A.5.15 el
 * snapshot de políticas; A.8.29 el reporte de ataques. `incidentes.json` no tiene control en esa tabla:
 * BLUEPRINT §4 lo llama la bitácora de vulneraciones del art. 33 (ver `LEY`).
 */
export const CONTROL: Partial<Record<(typeof ARCHIVOS)[number], string>> = {
  "audit_log.jsonl": "A.8.15",
  "chain_verification.json": "A.8.15",
  "reconciliation.json": "A.8.15",
  "checkpoints.json": "A.8.15",
  "policy_snapshot.yaml": "A.5.15",
  "pentest_report.html": "A.8.29",
};

/** la única cifra externa del momento (doc/pitch-analytics.md) y su fuente */
export const FUENTE_IBM = "IBM y Ponemon Institute, Cost of a Data Breach Report 2024";

/** lo que la tabla de controles no cubre: incidentes.json es la bitácora de vulneraciones (BLUEPRINT §4) */
export const LEY: Partial<Record<(typeof ARCHIVOS)[number], string>> = { "incidentes.json": "art. 33 · vulneraciones" };
