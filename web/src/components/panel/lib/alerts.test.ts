import { describe, expect, it } from "vitest";
import { alertTitle, groupAlerts, nextPendingKey, nombreDe, RAFAGA_MS } from "./alerts";
import type { AlertItem } from "./panel-state";

const alerta = (id: string, at: number, extra: Partial<AlertItem> = {}): AlertItem => ({
  id,
  at,
  node: "sejuve",
  peer: null,
  code: "RATE_LIMIT",
  tx_id: id,
  iso: [],
  type: "alerta",
  attended: false,
  ...extra,
});
const demo = () => "sejuve:op:demo";

describe("ráfaga agrupada", () => {
  it("siete alertas iguales en el mismo segundo son una fila ×7", () => {
    const items = Array.from({ length: 7 }, (_, i) => alerta(`t${i}`, 1000 + i));
    const rows = groupAlerts(items, demo);
    expect(rows).toHaveLength(1);
    expect(rows[0].items).toHaveLength(7);
    expect(rows[0].officer).toBe("sejuve:op:demo");
    expect(nombreDe(rows[0])).toBe("las 7 alertas");
  });
  it("la clave es la más vieja: no cambia si la ráfaga crece", () => {
    const antes = groupAlerts([alerta("b", 2000), alerta("a", 1000)], demo);
    const despues = groupAlerts([alerta("c", 3000), alerta("b", 2000), alerta("a", 1000)], demo);
    expect(antes[0].key).toBe("a");
    expect(despues[0].key).toBe("a");
  });
  it("no junta funcionarios, motivos, estados ni alertas lejanas en el tiempo", () => {
    const officerOf = (tx: string | null) => (tx === "x" ? "sejuve:op:7f3a" : "sejuve:op:2c91");
    expect(groupAlerts([alerta("x", 1000), alerta("y", 1000)], officerOf)).toHaveLength(2);
    expect(groupAlerts([alerta("a", 1000), alerta("b", 1000, { code: "POLICY_NO_PURPOSE" })], demo)).toHaveLength(2);
    expect(groupAlerts([alerta("a", 1000), alerta("b", 1000, { attended: true })], demo)).toHaveLength(2);
    expect(groupAlerts([alerta("a", 1000 + RAFAGA_MS + 1), alerta("b", 1000)], demo)).toHaveLength(2);
  });
});

describe("foco tras atender", () => {
  const rows = groupAlerts([alerta("c", 9e6, { code: "A" }), alerta("b", 6e6, { code: "B", attended: true }), alerta("a", 3e6, { code: "C" })], demo);
  it("pasa a la siguiente pendiente, saltando las atendidas", () => {
    expect(nextPendingKey(rows, "c")).toBe("a");
  });
  it("si es la última, vuelve a la anterior pendiente", () => {
    expect(nextPendingKey(rows, "a")).toBe("c");
  });
  it("null si no queda ninguna", () => {
    expect(nextPendingKey(rows.slice(0, 1), "c")).toBeNull();
  });
});

describe("un solo nombre para el bloqueo sin política", () => {
  it("custodio y local dicen 'sin política'", () => {
    expect(alertTitle({ code: "POLICY_NO_PURPOSE", node: "finanzas", peer: "sejuve", type: "alerta" })).toBe("Secretaría de Finanzas bloqueó una consulta sin política");
    expect(alertTitle({ code: "POLICY_NO_PURPOSE", node: "sejuve", peer: null, type: "alerta" })).toMatch(/sin política$/);
  });
});
