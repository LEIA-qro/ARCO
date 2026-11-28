/**
 * Eventos capturados del stream real (`curl -N http://127.0.0.1:8787/events`, 2026-11-27)
 * tras llamar verify (elegible), verify (fuera de rango, sin cuenta CEA), demo/unauthorized y
 * verify con un purpose_code sin póliza (rechazo local). Orden de llegada tal cual: nótese el
 * `allow` de SEJUVE antes que el `query_in` del custodio, y cada deny con código de alerta
 * seguido de su `incident` (node/alerts.py). Solo para tests.
 */
import type { HubEvent } from "./types";

const T = 1795820715;
const P = "SEJUVE-JUVENTUDES-2026";
const RC1 = "0e1b1e07b3e74a91810f74646cb16c7e";
const CEA1 = "79a0a920e82d4b28b0eff007eacac1bf";
const RC2 = "76b16d7b3d764fefb73e6071dceab836";
const FIN = "836b9a5c8a7e4aceb00227ae74765486";
const LOCAL = "31c0441fefab436b89a2a796cc71a50a";
const ALERT_ISO = ["A.5.15", "A.8.16", "A.8.15"];

const e = (p: Partial<HubEvent> & Pick<HubEvent, "node" | "kind">): HubEvent => ({
  ts: T, peer: null, purpose_code: null, decision: null, reason: null, tx_id: null, iso: [], ...p,
});

export const REAL_STREAM: HubEvent[] = [
  e({ node: "sejuve", kind: "verify", purpose_code: P, iso: ["A.5.15"] }),
  e({ node: "sejuve", kind: "query_out", peer: "registro_civil", purpose_code: P, tx_id: RC1, iso: ["A.5.14"] }),
  e({ node: "sejuve", kind: "allow", peer: "registro_civil", purpose_code: P, decision: "allow", tx_id: RC1, iso: ["A.5.14", "A.8.15", "A.8.24"] }),
  e({ node: "sejuve", kind: "query_out", peer: "cea", purpose_code: P, tx_id: CEA1, iso: ["A.5.14"] }),
  e({ node: "sejuve", kind: "allow", peer: "cea", purpose_code: P, decision: "allow", tx_id: CEA1, iso: ["A.5.14", "A.8.15", "A.8.24"] }),
  e({ node: "sejuve", kind: "verify", purpose_code: P, iso: ["A.5.15"] }),
  e({ node: "sejuve", kind: "query_out", peer: "registro_civil", purpose_code: P, tx_id: RC2, iso: ["A.5.14"] }),
  e({ node: "registro_civil", kind: "query_in", peer: "sejuve", purpose_code: P, decision: "allow", tx_id: RC1, iso: ["A.5.14", "A.5.34", "A.8.15"] }),
  e({ node: "sejuve", kind: "allow", peer: "registro_civil", purpose_code: P, decision: "allow", tx_id: RC2, iso: ["A.5.14", "A.8.15", "A.8.24"] }),
  e({ node: "registro_civil", kind: "query_in", peer: "sejuve", purpose_code: P, decision: "allow", tx_id: RC2, iso: ["A.5.14", "A.5.34", "A.8.15"] }),
  e({ node: "cea", kind: "query_in", peer: "sejuve", purpose_code: P, decision: "allow", tx_id: CEA1, iso: ["A.5.14", "A.5.34", "A.8.15"] }),
  e({ node: "sejuve", kind: "attack", peer: "finanzas", reason: "unauthorized_purpose", iso: ["A.5.15"] }),
  e({ node: "sejuve", kind: "query_out", peer: "finanzas", purpose_code: P, tx_id: FIN, iso: ["A.5.14"] }),
  e({ node: "sejuve", kind: "deny", peer: "finanzas", purpose_code: P, decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id: FIN, iso: ["A.5.15", "A.8.15"] }),
  e({ node: "sejuve", kind: "incident", peer: "finanzas", purpose_code: P, decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id: FIN, iso: ALERT_ISO }),
  e({ node: "finanzas", kind: "deny", peer: "sejuve", purpose_code: P, decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id: FIN, iso: ["A.5.15", "A.8.15"] }),
  e({ node: "finanzas", kind: "incident", peer: "sejuve", purpose_code: P, decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id: FIN, iso: ALERT_ISO }),
  e({ node: "sejuve", kind: "deny", decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id: LOCAL, iso: ["A.5.15", "A.8.15"] }),
  e({ node: "sejuve", kind: "incident", decision: "deny", reason: "POLICY_NO_PURPOSE", tx_id: LOCAL, iso: ALERT_ISO }),
];

export const TX = { RC1, CEA1, RC2, FIN, LOCAL };
