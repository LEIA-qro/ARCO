import { describe, expect, it } from "vitest";
import { fromResult } from "./api";

describe("fromResult: lo que contesta el nodo por custodio", () => {
  it("un custodio caído llega como unavailable y no truena (antes se leía como allow sin result)", () => {
    expect(fromResult({ status: "unavailable", reason: "CUSTODIAN_UNAVAILABLE", tx_id: "t1" })).toEqual({ status: "unavailable" });
    expect(fromResult({ status: "unavailable", reason: "CUSTODIAN_ERROR", tx_id: "t2" })).toEqual({ status: "unavailable" });
  });

  it("los demás estados no cambian", () => {
    expect(fromResult(undefined)).toEqual({ status: "skipped" });
    expect(fromResult({ status: "skipped", reason: "missing input" })).toEqual({ status: "skipped" });
    expect(fromResult({ status: "deny", code: "POLICY_NO_PURPOSE", tx_id: "t3" })).toEqual({ status: "deny", code: "POLICY_NO_PURPOSE", tx_id: "t3" });
    const allow = fromResult({ status: "allow", result: { edad_en_rango_18_29: true }, tx_id: "t4", assertion: "a.b.c", iss: "registro_civil", iat: 10, exp: 20 });
    expect(allow).toMatchObject({ status: "allow", key: "edad_en_rango_18_29", value: true, signedAt: 10_000, expiresAt: 20_000 });
  });
});
