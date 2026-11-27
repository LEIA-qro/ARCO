import { describe, expect, it } from "vitest";

import { activityByNode, activityByPair, countEvents, groupOperations, groupTransactions, pairKey } from "./derive";
import { REAL_STREAM, TX } from "./fixtures.test-data";
import { generateMockEvents } from "./mock";
import type { HubEvent } from "./types";

describe("countEvents", () => {
  it("cuenta el stream real", () => {
    expect(countEvents(REAL_STREAM)).toEqual({
      total: 19,
      consultas: 5,
      permitidas: 3,
      bloqueadas: 2,
      incidentes: 0,
      alertas: 2,
      ataques: 1,
      verificaciones: 2,
    });
  });

  it("no cuenta dos veces una consulta que ambos lados reportan", () => {
    const fin = REAL_STREAM.filter((e) => e.tx_id === TX.FIN);
    expect(countEvents(fin).bloqueadas).toBe(1);
  });

  it("cuenta permitida aunque solo llegue el lado del custodio", () => {
    const soloCustodio = REAL_STREAM.filter((e) => e.kind === "query_in");
    expect(countEvents(soloCustodio).permitidas).toBe(3);
  });

  it("cuenta incidentes de seguridad (sin tx_id) aparte de las alertas", () => {
    const inc: HubEvent = { ts: 1, node: "cea", kind: "incident", peer: "sejuve", purpose_code: null, decision: null, reason: "BAD_SIGNATURE", tx_id: null, iso: ["A.5.24", "A.8.15"] };
    const reg: HubEvent = { ...inc, node: "sejuve", peer: "registry", reason: "CONFIG_EXPIRED", iso: ["A.5.15", "A.8.15"] };
    expect(countEvents([inc, inc, reg])).toMatchObject({ incidentes: 3, alertas: 0, bloqueadas: 0 });
    expect(countEvents([])).toMatchObject({ total: 0, consultas: 0, permitidas: 0 });
  });
});

describe("groupTransactions", () => {
  const txs = groupTransactions(REAL_STREAM);

  it("agrupa por tx_id en orden de llegada", () => {
    expect(txs.map((t) => t.tx_id)).toEqual([TX.RC1, TX.CEA1, TX.RC2, TX.FIN, TX.LOCAL]);
  });

  it("reordena la secuencia lógica aunque llegue desordenada", () => {
    const rc1 = txs[0];
    expect(rc1.events.map((e) => e.kind)).toEqual(["query_out", "query_in", "allow"]);
    expect(rc1).toMatchObject({ requester: "sejuve", custodian: "registro_civil", outcome: "permitida", complete: true, reason: null });
  });

  it("pone el lado del custodio antes que el del solicitante, cada alerta tras su deny", () => {
    const fin = txs[3];
    expect(fin.events.map((e) => `${e.kind}@${e.node}`)).toEqual([
      "query_out@sejuve",
      "deny@finanzas",
      "incident@finanzas",
      "deny@sejuve",
      "incident@sejuve",
    ]);
    expect(fin).toMatchObject({ outcome: "bloqueada", reason: "POLICY_NO_PURPOSE", custodian: "finanzas", alert: true, local: false, complete: true });
    expect(fin.iso).toEqual(["A.5.14", "A.5.15", "A.8.15", "A.8.16"]);
  });

  it("reconoce el rechazo local de SEJUVE (deny sin peer)", () => {
    const local = txs[4];
    expect(local).toMatchObject({ local: true, requester: "sejuve", custodian: null, outcome: "bloqueada", complete: true, alert: true });
    expect(local.events.map((e) => e.kind)).toEqual(["deny", "incident"]);
  });

  it("marca pendiente e incompleta una consulta sin respuesta", () => {
    const [t] = groupTransactions(REAL_STREAM.slice(1, 2));
    expect(t).toMatchObject({ outcome: "pendiente", complete: false });
  });

  it("deduce solicitante y custodio sin query_out", () => {
    const [t] = groupTransactions(REAL_STREAM.filter((e) => e.kind === "query_in" && e.tx_id === TX.CEA1));
    expect(t).toMatchObject({ requester: "sejuve", custodian: "cea", complete: false, outcome: "permitida" });
  });

  it("no muta la entrada", () => {
    const copy = structuredClone(REAL_STREAM);
    groupTransactions(REAL_STREAM);
    expect(REAL_STREAM).toEqual(copy);
  });
});

describe("groupOperations (heurística)", () => {
  it("liga verify y attack con sus consultas", () => {
    const ops = groupOperations(REAL_STREAM);
    expect(ops.map((o) => [o.kind, o.transactions.map((t) => t.tx_id), o.outcome])).toEqual([
      ["verify", [TX.RC1, TX.CEA1], "permitida"],
      ["verify", [TX.RC2], "permitida"],
      ["attack", [TX.FIN], "bloqueada"],
    ]);
  });

  it("aguanta un query_out que llega antes que su verify (visto en el stream real)", () => {
    const [verify, out, ...rest] = REAL_STREAM;
    const ops = groupOperations([out, verify, ...rest]);
    expect(ops[0].transactions.map((t) => t.tx_id)).toEqual([TX.RC1, TX.CEA1]);
  });

  it("no le da a un verify dos consultas al mismo custodio", () => {
    // el query_out de la segunda verificación llega antes que su verify
    const s = REAL_STREAM;
    const reordered = [s[0], s[1], s[2], s[3], s[4], s[6], s[5], ...s.slice(7)];
    const ops = groupOperations(reordered);
    expect(ops[0].transactions.map((t) => t.tx_id)).toEqual([TX.RC1, TX.CEA1]);
    expect(ops[1].transactions.map((t) => t.tx_id)).toEqual([TX.RC2]);
  });

  it("deja fuera los rechazos locales (no hay verify ni query_out)", () => {
    const ids = groupOperations(REAL_STREAM).flatMap((o) => o.transactions.map((t) => t.tx_id));
    expect(ids).not.toContain(TX.LOCAL);
  });
});

describe("actividad", () => {
  it("último evento por nodo", () => {
    const a = activityByNode(REAL_STREAM);
    expect(Object.keys(a).sort()).toEqual(["cea", "finanzas", "registro_civil", "sejuve"]);
    expect(a.sejuve.count).toBe(14);
    expect(a.sejuve.last.kind).toBe("incident");
    expect(a.cea).toMatchObject({ count: 1, lastTs: 1795820715 });
  });

  it("último evento por par, sin importar la dirección", () => {
    const p = activityByPair(REAL_STREAM);
    expect(Object.keys(p).sort()).toEqual([pairKey("sejuve", "cea"), pairKey("sejuve", "finanzas"), pairKey("registro_civil", "sejuve")].sort());
    expect(p[pairKey("finanzas", "sejuve")]).toMatchObject({ a: "finanzas", b: "sejuve", lastFrom: "finanzas", lastTo: "sejuve", lastDecision: "deny", count: 6 });
    expect(p[pairKey("sejuve", "registro_civil")].count).toBe(6);
  });

  it("gana el ts mayor aunque llegue antes", () => {
    const late: HubEvent = { ...REAL_STREAM[0], ts: 10 };
    const early: HubEvent = { ...REAL_STREAM[0], ts: 5, kind: "attack" };
    expect(activityByNode([late, early]).sejuve.last.ts).toBe(10);
  });
});

describe("con datos de mock", () => {
  it("cuadra con los escenarios por defecto", () => {
    const evs = generateMockEvents({ count: 3 });
    expect(countEvents(evs)).toMatchObject({ verificaciones: 2, ataques: 1, consultas: 4, permitidas: 3, bloqueadas: 1, alertas: 1, incidentes: 0 });
    expect(groupTransactions(evs).every((t) => t.complete)).toBe(true);
  });
});
