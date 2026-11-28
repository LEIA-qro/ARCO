/**
 * Bitácoras sintéticas y fijas para el momento «tamper» (datos de prueba, sin red, deterministas).
 *
 * Por qué no se usa `panel/lib/ledger.ts`: su bitácora se arma con el almacén de eventos del panel,
 * que en modo mock arranca tráfico de fondo aleatorio con la hora real al suscribirse (README del pitch,
 * límites de PuertoUI). Aquí se arma la misma forma de entrada (campos de `node/app.py`, sin el valor
 * del sí/no: la bitácora no lo guarda) con SHA-256 REAL (`panel/lib/sha256`, el mismo del panel), y la
 * verificación se recorre de verdad sobre estas entradas con la lógica de `verifyChain` / `reconcile`
 * (web) y de `verify.py` (backend).
 *
 * El guion que es cierto (common/audit.py):
 *   seq 21  SEJUVE → Finanzas (sale la consulta)
 *   seq 22  Finanzas la rechaza: POLICY_NO_PURPOSE          ← el registro que alguien borra
 *   seq 23  SEJUVE → Registro Civil (otra consulta, normal)
 *   seq 24  Registro Civil responde
 * Se borra la 22 cuando YA es intermedia: la 23 apunta a su hash y la cadena se rompe en la 23. Si se
 * borrara la última, la cadena no se rompería (`append` encadena a la que quede); la delatarían el
 * testigo externo (cada deny emite un punto de control) y la bitácora de Finanzas.
 */
import { sha256, shortHex } from "@/components/panel/lib/sha256";

export const GENESIS = "0".repeat(64);
export type Nodo = "sejuve" | "registro_civil" | "cea" | "finanzas";

export interface Entrada {
  seq: number;
  node: Nodo;
  ts: number;
  prev: string;
  hash: string;
  tx_id: string;
  peer: Nodo;
  direction: "out" | "in";
  decision: "sent" | "allow" | "deny";
  reason?: string;
}

/** seq de la escena */
export const SEQ = { sale: 21, rechazo: 22, despues: 23, ultima: 24 } as const;

const TS0 = 1764273600; // fijo: la escena no muestra horas
const POLICY: Partial<Record<Nodo, string>> = { registro_civil: "POL-SEJUVE-RC-001", cea: "POL-SEJUVE-CEA-001" };

function cuerpo(o: Record<string, unknown>): string {
  return JSON.stringify(Object.keys(o).sort().reduce<Record<string, unknown>>((a, k) => ((a[k] = o[k]), a), {}));
}

/** hash de una entrada tal como está (lo que recalcula el verificador) */
export function hashDe(e: Omit<Entrada, "hash">): string {
  return sha256(e.prev + cuerpo(e as unknown as Record<string, unknown>));
}

function cadena(node: Nodo, filas: Omit<Entrada, "seq" | "node" | "prev" | "hash">[]): Entrada[] {
  const out: Entrada[] = [];
  for (const f of filas) {
    const prev = out.at(-1)?.hash ?? GENESIS;
    const base = { ...f, seq: out.length + 1, node, prev, policy_id: POLICY[f.peer] ?? POLICY[node] ?? "—" } as unknown as Omit<Entrada, "hash">;
    out.push({ ...base, hash: hashDe(base) } as Entrada);
  }
  return out;
}

interface Tx {
  tx: string;
  peer: Nodo;
  decision: "allow" | "deny";
  reason?: string;
}
// diez consultas (la quinta, un intento anterior a Finanzas), el intento de la demo y una consulta normal después
const TXS: Tx[] = [
  ...Array.from({ length: 10 }, (_, i): Tx => (i === 4 ? { tx: shortHex(`tamper:tx:${i}`, 32), peer: "finanzas", decision: "deny", reason: "POLICY_NO_PURPOSE" } : { tx: shortHex(`tamper:tx:${i}`, 32), peer: i % 2 ? "cea" : "registro_civil", decision: "allow" })),
  { tx: shortHex("tamper:tx:ataque", 32), peer: "finanzas", decision: "deny", reason: "POLICY_NO_PURPOSE" },
  { tx: shortHex("tamper:tx:despues", 32), peer: "registro_civil", decision: "allow" },
];
export const TX_ATAQUE = TXS[10].tx;

export const SEJUVE: Entrada[] = cadena(
  "sejuve",
  TXS.flatMap((t, i) => [
    { ts: TS0 + i * 40, tx_id: t.tx, peer: t.peer, direction: "out" as const, decision: "sent" as const },
    { ts: TS0 + i * 40 + 2, tx_id: t.tx, peer: t.peer, direction: "in" as const, decision: t.decision, ...(t.reason ? { reason: t.reason } : {}) },
  ]),
);

function custodio(node: Nodo): Entrada[] {
  return cadena(
    node,
    TXS.flatMap((t, i) => (t.peer === node ? [{ ts: TS0 + i * 40 + 1, tx_id: t.tx, peer: "sejuve" as const, direction: "in" as const, decision: t.decision, ...(t.reason ? { reason: t.reason } : {}) }] : [])),
  );
}
export const OTRAS: Record<Exclude<Nodo, "sejuve">, Entrada[]> = { registro_civil: custodio("registro_civil"), cea: custodio("cea"), finanzas: custodio("finanzas") };
export const FINANZAS = OTRAS.finanzas;

/** la bitácora de SEJUVE sin la entrada `seq` (DELETE FROM log WHERE seq = …) */
export const sinEntrada = (seq: number): Entrada[] => SEJUVE.filter((e) => e.seq !== seq);

/** la bitácora de SEJUVE con la decisión de `seq` cambiada sin recalcular su hash (UPDATE …) */
export const alterada = (seq: number): Entrada[] =>
  SEJUVE.map((e) => {
    if (e.seq !== seq) return e;
    const { reason: _quitado, ...resto } = e;
    void _quitado;
    return { ...resto, decision: "allow" as const };
  });

export interface Resultado {
  ok: boolean;
  /** primera entrada cuyo prev o hash ya no cuadra */
  breakAt: number | null;
  /** seq que faltan antes de la rota */
  missing: number[];
  motivo: "prev" | "hash" | null;
}

/** El recorrido de `verifyChain` (panel/lib/ledger.ts, modo mock): prev y hash recalculado. */
export function verificar(entradas: Entrada[]): Resultado {
  let prevHash = GENESIS;
  let prevSeq = 0;
  for (const e of entradas) {
    const { hash, ...resto } = e;
    const prevMal = e.prev !== prevHash;
    if (prevMal || hashDe(resto) !== hash) {
      const missing: number[] = [];
      for (let s = prevSeq + 1; s < e.seq; s++) missing.push(s);
      return { ok: false, breakAt: e.seq, missing, motivo: prevMal ? "prev" : "hash" };
    }
    prevHash = hash;
    prevSeq = e.seq;
  }
  return { ok: true, breakAt: null, missing: [], motivo: null };
}

export interface Conciliacion {
  tx_id: string;
  has: Nodo;
  decision: Entrada["decision"];
  reason: string | null;
}

/** `reconcile()` del panel: lo que un custodio registró con SEJUVE y SEJUVE ya no tiene (su respuesta). */
export function conciliar(sejuve: Entrada[]): Conciliacion[] {
  const final = new Set(sejuve.filter((e) => e.decision !== "sent").map((e) => e.tx_id));
  const out: Conciliacion[] = [];
  for (const [n, filas] of Object.entries(OTRAS) as [Nodo, Entrada[]][])
    for (const e of filas) if (!final.has(e.tx_id)) out.push({ tx_id: e.tx_id, has: n, decision: e.decision, reason: e.reason ?? null });
  return out;
}

/**
 * Salida de `python verify.py` (texto, el formato de su `main`) sobre estas bitácoras: cadena con hueco
 * de seq, prev y hash; conciliación de `reconcile_logs` con las entradas que pasaron; puntos de control
 * del testigo (uno por cada deny, C25). No se verifican firmas Ed25519 (aquí no hay llaves).
 */
export function salidaVerifyPy(sejuve: Entrada[]): string[] {
  const nodos: [Nodo, Entrada[]][] = [["sejuve", sejuve], ...(Object.entries(OTRAS) as [Nodo, Entrada[]][])];
  const lineas: string[] = [];
  const pasaron: Entrada[] = [];
  for (const [n, filas] of nodos) {
    let esperado = 1;
    let prev = GENESIS;
    let rota: string | null = null;
    for (const e of filas) {
      const { hash, ...resto } = e;
      const motivo = e.seq !== esperado ? `SEQ_GAP (expected ${esperado})` : e.prev !== prev ? "PREV_HASH_MISMATCH" : hashDe(resto) !== hash ? "HASH_MISMATCH" : null;
      if (motivo) {
        rota = `[BREAK] ${n}: BREAK at seq ${e.seq} (${motivo})`;
        break;
      }
      pasaron.push(e);
      prev = hash;
      esperado++;
    }
    const buenas = pasaron.filter((e) => e.node === n);
    lineas.push(rota ?? `[OK]    ${n}: ${buenas.length} entries (head seq=${buenas.at(-1)?.seq ?? 0})`);
  }
  // reconcile_logs
  const porTx = new Map<string, Entrada[]>();
  for (const e of pasaron) porTx.set(e.tx_id, [...(porTx.get(e.tx_id) ?? []), e]);
  let issues = 0;
  for (const recs of porTx.values()) {
    const out = recs.find((r) => r.direction === "out");
    if (!out) {
      issues++;
      continue;
    }
    const cust = recs.filter((r) => r.node === out.peer && r.direction === "in");
    if (!cust.length) {
      issues++;
      continue;
    }
    const fin = recs.filter((r) => r.node === out.node && r.direction === "in");
    if (fin.length && fin.at(-1)!.decision !== cust.at(-1)!.decision) issues++;
  }
  lineas.push(`[${(issues ? "FAIL" : "OK").padEnd(5)}] reconciliation: ${porTx.size} tx, ${issues} issues`);
  // testigo: un punto de control con la cabeza tras cada deny original
  let vistos = 0;
  let malos = 0;
  for (const [n, filas] of [["sejuve", SEJUVE], ...Object.entries(OTRAS)] as [Nodo, Entrada[]][])
    for (const e of filas) {
      if (e.decision !== "deny") continue;
      vistos++;
      const hoy = pasaron.find((x) => x.node === n && x.seq === e.seq);
      if (!hoy || hoy.hash !== e.hash) malos++;
    }
  lineas.push(`[${(malos ? "FAIL" : "OK").padEnd(5)}] checkpoints: ${vistos} witnessed, ${malos} issues`);
  return lineas;
}
