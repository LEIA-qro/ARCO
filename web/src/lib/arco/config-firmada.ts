/**
 * Copia tipada de `config/global_config.yaml` v1 y de `config/trust_roots.json`. El hub no expone la
 * configuración, así que la web trae esta copia: siempre se muestra con `<Desfase id="config-estatica">`.
 * Una sola fuente para Nodo, Políticas, Evidencia y la partitura (nada de cifras escritas a mano).
 * `config-firmada.test.ts` la compara con los archivos del repo.
 */
import type { NodeId, PredicateName } from "./types";

export interface PoliticaFirmada {
  policy_id: string;
  requester: NodeId;
  custodian: NodeId;
  purpose_code: string;
  legal_basis: string;
  predicates: { name: PredicateName; params: Record<string, unknown> }[];
  subject_fields: ("curp" | "cuenta_cea")[];
  roles: "operador_tramite"[];
  requires_folio: boolean;
  rate_limit: { per_officer_per_hour: number };
}

export interface NodoFirmado {
  peer_port: number;
  local_port: number;
  ed25519_vk: string;
  x_pub: string;
  kem_ek: string | null;
}

export type Firmante = "sti" | "dpo_sejuve" | "dpo_registro_civil" | "dpo_cea";

export interface ConfigFirmada {
  version: number;
  /** segundos epoch */
  issued_at: number;
  expires_at: number;
  nodes: Record<NodeId, NodoFirmado>;
  policies: PoliticaFirmada[];
  signatures: { signer: Firmante; alg: "Ed25519"; signature: string }[];
}

const MUNICIPIOS = [
  "Amealco de Bonfil",
  "Arroyo Seco",
  "Cadereyta de Montes",
  "Colón",
  "Corregidora",
  "El Marqués",
  "Ezequiel Montes",
  "Huimilpan",
  "Jalpan de Serra",
  "Landa de Matamoros",
  "Pedro Escobedo",
  "Peñamiller",
  "Pinal de Amoles",
  "Querétaro",
  "San Joaquín",
  "Tequisquiapan",
  "Tolimán",
];

export const CONFIG_FIRMADA: ConfigFirmada = {
  version: 1,
  issued_at: 1795819222,
  expires_at: 1796424022,
  nodes: {
    sejuve: { peer_port: 9001, local_port: 8001, ed25519_vk: "nkf_zwsYpKpDJQniCs0glLJG6cZGflDVLo7I_0cd7o8", x_pub: "DnXXMhk3nk9wddyBYn0t-qBJKUECSRSgLG8u2RpFEBk", kem_ek: null },
    registro_civil: { peer_port: 9002, local_port: 8002, ed25519_vk: "cELRPVokLF9ZAZf2QPF93flQ9_voZMU2SOypc2oLU74", x_pub: "y1dMj8iwG50wFluhEmnLPwjTn5d8v7in9OFG0UKRJlo", kem_ek: null },
    cea: { peer_port: 9003, local_port: 8003, ed25519_vk: "ykqpwwSGqcpxzymH-g9-M4UzNgLbZpB4MrozfvLoUPQ", x_pub: "os9ugpUtNhVTno3AC7YRkudyW0dSULAB5ThlpvCB0m0", kem_ek: null },
    finanzas: { peer_port: 9004, local_port: 8004, ed25519_vk: "ji3ItyPhkffGhZZxnfEm6u725wVi-rrJ5SAi6dfjcy4", x_pub: "VyjjgbGNxRNdmQkQvHRj7zik0edVLX5H7wgrnhCkB0A", kem_ek: null },
  },
  policies: [
    {
      policy_id: "POL-SEJUVE-RC-001",
      requester: "sejuve",
      custodian: "registro_civil",
      purpose_code: "SEJUVE-JUVENTUDES-2026",
      legal_basis: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II; Reglas de Operación Programa __; Convenio SEJUVE-RC __ (art. 60)",
      predicates: [{ name: "edad_en_rango", params: { min: 18, max: 29 } }],
      subject_fields: ["curp"],
      roles: ["operador_tramite"],
      requires_folio: true,
      rate_limit: { per_officer_per_hour: 30 },
    },
    {
      policy_id: "POL-SEJUVE-CEA-001",
      requester: "sejuve",
      custodian: "cea",
      purpose_code: "SEJUVE-JUVENTUDES-2026",
      legal_basis: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II; Reglas de Operación Programa __; Convenio SEJUVE-CEA __ (art. 60)",
      predicates: [{ name: "cuenta_activa_en_municipio", params: { municipios: MUNICIPIOS } }],
      subject_fields: ["cuenta_cea"],
      roles: ["operador_tramite"],
      requires_folio: true,
      rate_limit: { per_officer_per_hour: 30 },
    },
  ],
  signatures: [
    { signer: "sti", alg: "Ed25519", signature: "Z3XP9bAHQzDnmepXjV3jX3cIU2sakRsnCnoTla6aa39451R6C2xyZOCzv4bP4FfXsvQmHAnHOW0xJHCkVzobCg" },
    { signer: "dpo_sejuve", alg: "Ed25519", signature: "Ft6dph3JWGVqGBU6bmrMwONh2kjtcgz3fcf09m6BOO8eFaa4qnaTV8xTlfyl57FpFIDcG8RvIvrud3eO-kujAw" },
  ],
};

/**
 * Quórum 2 de 3 por par solicitante–custodio (`config/trust_roots.json` · quorums). Finanzas no
 * tiene grupo: cualquier política con custodio Finanzas se rechaza con CONFIG_QUORUM.
 */
export const QUORUM: Partial<Record<NodeId, readonly Firmante[]>> = {
  registro_civil: ["sti", "dpo_sejuve", "dpo_registro_civil"],
  cea: ["sti", "dpo_sejuve", "dpo_cea"],
};
export const QUORUM_MINIMO = 2;

/** Firmantes que firmaron la versión vigente. */
export function firmantesDeConfig(c: ConfigFirmada = CONFIG_FIRMADA): Firmante[] {
  return c.signatures.map((s) => s.signer);
}

/** Políticas donde la dependencia pregunta o responde. */
export function politicasDe(dep: NodeId, c: ConfigFirmada = CONFIG_FIRMADA): PoliticaFirmada[] {
  return c.policies.filter((p) => p.requester === dep || p.custodian === dep);
}

/** Programas (purpose_code) que puede usar un operador de la dependencia. */
export function propositosDe(dep: NodeId, c: ConfigFirmada = CONFIG_FIRMADA): string[] {
  return [...new Set(c.policies.filter((p) => p.requester === dep && p.roles.includes("operador_tramite")).map((p) => p.purpose_code))];
}
