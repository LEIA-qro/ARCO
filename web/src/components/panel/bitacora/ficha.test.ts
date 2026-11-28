import { describe, expect, it } from "vitest";
import type { AuditEntry } from "@/lib/arco/types";
import { camposLegibles, camposTecnicos, decisionOf } from "./ficha";

const base = { ts: 1795819300, node: "sejuve", seq: 7, prev: "0".repeat(64), hash: "a".repeat(64) };
const req = { tx_id: "tx-1", peer: "finanzas", purpose_code: "SEJUVE-JUVENTUDES-2026", policy_id: "POL-SEJUVE-RC-001", officer_ref: "sejuve:op:demo", subject_pseudonym: "ps:abc", predicates: ["adeudo_refrendo_vehicular" as const], req_hash: "b".repeat(64) };

const respuesta: AuditEntry = { ...base, ...req, direction: "in", decision: "allow", assertion_hash: "c".repeat(64) };
const bloqueo: AuditEntry = { ...base, tx_id: "tx-2", direction: "local", scope: "local", officer_ref: "sejuve:op:demo", purpose_code: null, decision: "deny", reason: "POLICY_NO_PURPOSE", alert: true };
const registro: AuditEntry = { ...base, direction: "in", decision: "incident", reason: "CONFIG_EXPIRED", peer: "registry" };

const mapa = (e: AuditEntry) => Object.fromEntries(camposLegibles(e).map((c) => [c.k, c.v]));

describe("ficha de la bitácora", () => {
  it("una entrada allow con assertion_hash se lee como respuesta firmada", () => {
    expect(decisionOf(respuesta)).toEqual({ label: "Respuesta firmada", tone: "ok" });
    expect(decisionOf(bloqueo).label).toBe("Bloqueada");
  });

  it("los campos legibles están en español y sin identificadores crudos", () => {
    const m = mapa(respuesta);
    expect(Object.keys(m)).toEqual(["Hora", "Seq", "Dirección", "Contraparte", "Decisión", "Propósito", "Funcionario", "Seudónimo", "Pregunta", "Política"]);
    expect(m.Contraparte).toBe("Secretaría de Finanzas");
    expect(m.Propósito).toBe("SEJUVE · Juventudes 2026");
    expect(m.Pregunta).not.toContain("_");
    const todo = camposLegibles(respuesta).map((c) => c.v).join(" ");
    for (const crudo of ["tx-1", "adeudo_", "allow", "SEJUVE-JUVENTUDES"]) expect(todo).not.toContain(crudo);
  });

  it("lo que la entrada no trae no se lista; el motivo va legible", () => {
    const m = mapa(bloqueo);
    expect(m.Contraparte).toBeUndefined();
    expect(m.Propósito).toBeUndefined();
    expect(m.Motivo).not.toBe("POLICY_NO_PURPOSE");
    expect(mapa(registro).Contraparte).toBe("Registro de configuración");
  });

  it("los datos técnicos traen tx_id, hashes y prev", () => {
    expect(camposTecnicos(respuesta).map((c) => c.k)).toEqual(["tx_id", "req_hash", "assertion_hash", "prev", "hash"]);
    expect(camposTecnicos(registro).map((c) => c.k)).toEqual(["prev", "hash"]);
  });
});
