/**
 * Textos de una entrada de la bitácora: la decisión como la dice la tabla y la ficha en español
 * (en vez del registro crudo). Los identificadores (tx_id, hashes) van aparte, en "Datos técnicos".
 */
import { nodeLabel, predicateLabel, purposeLabel, reasonLabel } from "@/lib/arco/labels";
import type { AuditEntry } from "@/lib/arco/types";
import { fmtHora } from "../lib/hooks";

export type Tono = "ok" | "blocked" | "neutral" | "incident";

/** `allow` con `assertion_hash`: la contestación lleva la firma del custodio. */
export function decisionOf(e: AuditEntry): { label: string; tone: Tono } {
  if (e.decision === "allow") return { label: "assertion_hash" in e && e.assertion_hash ? "Respuesta firmada" : "Permitida", tone: "ok" };
  if (e.decision === "deny") return { label: "Bloqueada", tone: "blocked" };
  if (e.decision === "incident") return { label: "Incidente", tone: "incident" };
  return { label: "Enviada", tone: "neutral" };
}

export function direccionOf(e: AuditEntry): string {
  return e.direction === "out" ? "Salida" : e.direction === "local" ? "Local" : "Entrada";
}

/** El registro firmado no es una dependencia: `nodeLabel` lo dejaría como "registry". */
export function contraparteOf(e: AuditEntry): string | null {
  const p = "peer" in e ? e.peer : null;
  if (!p) return null;
  return p === "registry" ? "Registro de configuración" : nodeLabel(p);
}

export type Campo = { k: string; v: string; mono?: boolean };

/** Campos legibles de la ficha, en el orden de la tabla. Lo que la entrada no trae no se lista. */
export function camposLegibles(e: AuditEntry): Campo[] {
  const c: Campo[] = [
    { k: "Hora", v: fmtHora(e.ts), mono: true },
    { k: "Seq", v: String(e.seq), mono: true },
    { k: "Dirección", v: direccionOf(e) },
  ];
  const peer = contraparteOf(e);
  if (peer) c.push({ k: "Contraparte", v: peer });
  c.push({ k: "Decisión", v: decisionOf(e).label });
  if ("reason" in e && e.reason) c.push({ k: "Motivo", v: reasonLabel(e.reason) });
  if ("purpose_code" in e && e.purpose_code) c.push({ k: "Propósito", v: purposeLabel(e.purpose_code) });
  if ("officer_ref" in e && e.officer_ref) c.push({ k: "Funcionario", v: e.officer_ref, mono: true });
  if ("subject_pseudonym" in e && e.subject_pseudonym) c.push({ k: "Seudónimo", v: e.subject_pseudonym, mono: true });
  if ("predicates" in e && e.predicates?.length) c.push({ k: "Pregunta", v: e.predicates.map(predicateLabel).join(" · ") });
  if ("policy_id" in e && e.policy_id) c.push({ k: "Política", v: e.policy_id, mono: true });
  return c;
}

/** Identificadores para conciliar o citar: van plegados y en mono, con botón Copiar. */
export function camposTecnicos(e: AuditEntry): Campo[] {
  const c: Campo[] = [];
  if ("tx_id" in e && e.tx_id) c.push({ k: "tx_id", v: e.tx_id, mono: true });
  if ("req_hash" in e && e.req_hash) c.push({ k: "req_hash", v: e.req_hash, mono: true });
  if ("assertion_hash" in e && e.assertion_hash) c.push({ k: "assertion_hash", v: e.assertion_hash, mono: true });
  c.push({ k: "prev", v: e.prev, mono: true }, { k: "hash", v: e.hash, mono: true });
  return c;
}
