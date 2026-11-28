/** La copia de la web no se desvía de config/global_config.yaml ni de config/trust_roots.json. */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CONFIG_FIRMADA, QUORUM, firmantesDeConfig, politicasDe, propositosDe } from "./config-firmada";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const yaml = readFileSync(ROOT + "config/global_config.yaml", "utf8");
const trust = JSON.parse(readFileSync(ROOT + "config/trust_roots.json", "utf8")) as { signers: Record<string, string>; quorums: string[][] };

const campo = (k: string) => Number(new RegExp(`^\\s+${k}: (\\d+)`, "m").exec(yaml)?.[1]);

describe("config firmada", () => {
  it("versión, emisión y vencimiento como en el YAML", () => {
    expect(CONFIG_FIRMADA.version).toBe(campo("version"));
    expect(CONFIG_FIRMADA.issued_at).toBe(campo("issued_at"));
    expect(CONFIG_FIRMADA.expires_at).toBe(campo("expires_at"));
  });

  it("la firman sti y dpo_sejuve, con las mismas firmas", () => {
    expect(firmantesDeConfig()).toEqual(["sti", "dpo_sejuve"]);
    for (const s of CONFIG_FIRMADA.signatures) expect(yaml).toContain(`signature: ${s.signature}`);
  });

  it("2 políticas, las del YAML", () => {
    const ids = [...yaml.matchAll(/policy_id: (\S+)/g)].map((m) => m[1]);
    expect(CONFIG_FIRMADA.policies.map((p) => p.policy_id)).toEqual(ids);
    expect(ids).toHaveLength(2);
    for (const p of CONFIG_FIRMADA.policies) {
      expect(yaml).toContain(`custodian: ${p.custodian}`);
      expect(yaml).toContain(`per_officer_per_hour: ${p.rate_limit.per_officer_per_hour}`);
    }
  });

  it("llaves públicas de los 4 nodos", () => {
    for (const n of Object.values(CONFIG_FIRMADA.nodes)) {
      expect(yaml).toContain(`ed25519_vk: ${n.ed25519_vk}`);
      expect(yaml).toContain(`x_pub: ${n.x_pub}`);
    }
  });

  it("QUORUM es el de trust_roots.json; Finanzas sin grupo", () => {
    expect(Object.values(QUORUM).map((g) => [...(g ?? [])])).toEqual(trust.quorums);
    expect(QUORUM.finanzas).toBeUndefined();
    for (const g of Object.values(QUORUM)) for (const f of g ?? []) expect(trust.signers[f]).toBeTruthy();
  });

  it("derivados: políticas por dependencia y programas del operador", () => {
    expect(politicasDe("finanzas")).toEqual([]);
    expect(politicasDe("registro_civil").map((p) => p.policy_id)).toEqual(["POL-SEJUVE-RC-001"]);
    expect(propositosDe("sejuve")).toEqual(["SEJUVE-JUVENTUDES-2026"]);
    expect(propositosDe("cea")).toEqual([]);
  });
});
