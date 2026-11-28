/**
 * Revisión de una bitácora exportada (funciones puras). Cada entrada guarda el hash de la anterior
 * en `prev`; la primera apunta a 64 ceros (common/audit.py). Aquí se recalcula el hash de cada
 * entrada con su contenido, se revisa ese encadenado y la secuencia de `seq`. Las firmas Ed25519 no:
 * esas las revisa verify.py sobre la carpeta de datos de los nodos.
 *
 * Lee los dos formatos de paquete: el de la web (`audit_log.jsonl`, `checkpoints.json`) y el de
 * `evidence/export.py` (`audit_logs/<nodo>.json`, `testigo/checkpoints.jsonl`). Al leer cada fila se
 * recalcula su hash y luego solo se conservan `seq`, `prev`, `hash` y si el hash cuadró: el resto del
 * contenido nunca sale de aquí.
 */
import { sha256 } from "@/components/panel/lib/sha256";
import type { ArchivoZip } from "./unzip";

export const GENESIS = "0".repeat(64);

export interface Eslabon {
  seq: number;
  prev: string;
  hash: string;
  /** el hash guardado se reproduce con el contenido de la fila (ver `hashCuadra`) */
  cuadra: boolean;
}

// ---------------------------------------------------------------- hash de cada entrada

/** `sort_keys` de Python ordena por punto de código; `sort()` de JS, por unidades UTF-16. */
function porPuntoDeCodigo(a: string, b: string): number {
  const x = [...a];
  const y = [...b];
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const d = x[i].codePointAt(0)! - y[i].codePointAt(0)!;
    if (d) return d;
  }
  return x.length - y.length;
}

/**
 * `canon` de common/util.py: `json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False)`.
 * Se arma el texto a mano en vez de pasar un objeto ordenado a JSON.stringify, porque JS pone primero
 * las claves que parecen números ("9" antes que "10") y Python no. Las cadenas escapan igual en los
 * dos con ensure_ascii=False. Los números que escribe el nodo son enteros (`ts` sale de `int(time.time())`);
 * un flotante con exponente (1e-07 en Python, 1e-7 en JS) no reproduciría el hash.
 */
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (v !== null && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort(porPuntoDeCodigo)
      .map((k) => `${JSON.stringify(k)}:${canon(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(v);
}

/** `body()` de web/src/components/panel/lib/ledger.ts: claves de primer nivel ordenadas y JSON.stringify. */
function cuerpoWeb(o: Record<string, unknown>): string {
  return JSON.stringify(Object.keys(o).sort().reduce<Record<string, unknown>>((a, k) => ((a[k] = o[k]), a), {}));
}

/**
 * ¿El hash guardado sale del contenido de la fila? Se prueba con los dos formatos que existen:
 * - nodo (common/audit.py `append`, verify.py `verify_node_log`): `sha256(canon(cuerpo))`, con el
 *   cuerpo sin `hash` ni `sig`. Es el de `audit_logs/<nodo>.json` y el de `audit_log.jsonl` en modo hub.
 * - web en modo demo (ledger.ts `append`): `sha256(prev + cuerpoWeb(fila sin hash))`.
 * Si ninguno lo reproduce, el contenido no es el que se encadenó.
 *
 * evidence/export.py quita `FORBIDDEN_AUDIT_KEYS` (curp, cuenta_cea, subject, subject_salt, result)
 * del cuerpo antes de exportarlo, y el hash se calculó con el cuerpo completo. Hoy no cambia nada:
 * el nodo nunca escribe esas claves (node/app.py y node/client.py arman las entradas campo por campo,
 * y tests/test_flow.py y tests/test_assertion_validation.py lo comprueban). Si algún día una entrada las
 * trajera, el paquete ya no tendría el contenido con que se calculó su hash y aquí saldría como
 * ruptura; desde el .zip no se distingue de un campo borrado a mano.
 */
export function hashCuadra(fila: Record<string, unknown>): boolean {
  const { hash, ...web } = fila;
  if (typeof hash !== "string") return false;
  const nodo = { ...web };
  delete nodo.sig;
  return sha256(canon(nodo)) === hash || sha256(String(fila.prev) + cuerpoWeb(web)) === hash;
}

// ---------------------------------------------------------------- encadenado

export type ResultadoCadena =
  | { ok: true; primero: number; ultimo: number; revisadas: number }
  | {
      ok: false;
      /** seq de la primera entrada que no encadena con la anterior o cuyo hash no cuadra */
      ruptura: number;
      /** prev: apunta a otro hash · hueco: falta un seq · orden: seq repetido o hacia atrás · contenido: su hash no sale de su contenido */
      motivo: "prev" | "hueco" | "orden" | "contenido";
      /** seq que faltan antes de la ruptura */
      faltan: number[];
      primero: number;
      ultimo: number;
      revisadas: number;
    };

export function verificarEncadenado(entries: readonly Eslabon[]): ResultadoCadena {
  const primero = entries[0]?.seq ?? 0;
  const ultimo = entries.at(-1)?.seq ?? 0;
  const revisadas = entries.length;
  let prevHash = GENESIS;
  let esperado = 1;
  for (const e of entries) {
    const faltan: number[] = [];
    for (let s = esperado; s < e.seq; s++) faltan.push(s);
    if (e.seq < esperado) return { ok: false, ruptura: e.seq, motivo: "orden", faltan, primero, ultimo, revisadas };
    if (e.prev !== prevHash) return { ok: false, ruptura: e.seq, motivo: "prev", faltan, primero, ultimo, revisadas };
    if (faltan.length) return { ok: false, ruptura: e.seq, motivo: "hueco", faltan, primero, ultimo, revisadas };
    if (!e.cuadra) return { ok: false, ruptura: e.seq, motivo: "contenido", faltan, primero, ultimo, revisadas };
    prevHash = e.hash;
    esperado = e.seq + 1;
  }
  return { ok: true, primero, ultimo, revisadas };
}

export interface PuntoControl {
  node: string | null;
  seq: number;
  head_hash: string;
}

export type ResultadoPunto =
  /** la bitácora tiene la entrada del punto de control con el mismo hash */
  | { estado: "coincide"; punto: PuntoControl; posteriores: number }
  /** la bitácora ya no tiene esa entrada: se borró o se truncó */
  | { estado: "falta"; punto: PuntoControl; ruptura: number }
  /** la entrada existe pero con otro hash: se reescribió */
  | { estado: "distinto"; punto: PuntoControl; ruptura: number };

/** Último punto de control contra la bitácora. */
export function compararPunto(entries: readonly Eslabon[], punto: PuntoControl): ResultadoPunto {
  const e = entries.find((x) => x.seq === punto.seq);
  if (!e) {
    const ultimo = entries.at(-1)?.seq ?? 0;
    // si se truncó el final, la ruptura es la primera entrada que falta
    return { estado: "falta", punto, ruptura: punto.seq > ultimo ? ultimo + 1 : punto.seq };
  }
  if (e.hash !== punto.head_hash) return { estado: "distinto", punto, ruptura: punto.seq };
  return { estado: "coincide", punto, posteriores: entries.filter((x) => x.seq > punto.seq).length };
}

// ---------------------------------------------------------------- lectura del paquete

export class PaqueteInvalido extends Error {
  constructor(motivo: string) {
    super(motivo);
    this.name = "PaqueteInvalido";
  }
}

export interface Bitacora {
  /** nodo de la bitácora, si el archivo lo dice */
  nodo: string | null;
  archivo: string;
  entradas: Eslabon[];
}

function eslabon(o: unknown, archivo: string, i: number): Eslabon & { node: string | null } {
  const x = o as Record<string, unknown>;
  if (!x || typeof x !== "object" || Array.isArray(x) || typeof x.seq !== "number" || typeof x.prev !== "string" || typeof x.hash !== "string") throw new PaqueteInvalido(`La entrada ${i + 1} de ${archivo} no trae seq, prev y hash.`);
  return { seq: x.seq, prev: x.prev, hash: x.hash, cuadra: hashCuadra(x), node: typeof x.node === "string" ? x.node : null };
}

const sinContenido = ({ seq, prev, hash, cuadra }: Eslabon): Eslabon => ({ seq, prev, hash, cuadra });

function lineas(texto: string): string[] {
  return texto.split("\n").map((l) => l.trim()).filter(Boolean);
}

function json(texto: string, archivo: string): unknown {
  try {
    return JSON.parse(texto);
  } catch {
    throw new PaqueteInvalido(`${archivo} no es JSON válido.`);
  }
}

const dec = new TextDecoder();

/** Bitácoras del paquete. Lanza `PaqueteInvalido` si no trae ninguna o si una entrada no se puede leer. */
export function bitacorasDe(archivos: readonly ArchivoZip[]): Bitacora[] {
  const out: Bitacora[] = [];
  for (const a of archivos) {
    if (a.name === "audit_log.jsonl" || a.name.endsWith("/audit_log.jsonl")) {
      const filas = lineas(dec.decode(a.data)).map((l, i) => eslabon(json(l, a.name), a.name, i));
      out.push({ nodo: filas[0]?.node ?? null, archivo: a.name, entradas: filas.map(sinContenido) });
    } else if (/^audit_logs\/[^/]+\.json$/.test(a.name)) {
      const doc = json(dec.decode(a.data), a.name) as { node?: unknown; entries?: unknown };
      if (!Array.isArray(doc?.entries)) throw new PaqueteInvalido(`${a.name} no trae la lista de entradas.`);
      const filas = doc.entries.map((x, i) => eslabon(x, a.name, i));
      out.push({ nodo: typeof doc.node === "string" ? doc.node : (filas[0]?.node ?? null), archivo: a.name, entradas: filas.map(sinContenido) });
    }
  }
  if (!out.length) throw new PaqueteInvalido("El paquete no trae bitácora (audit_log.jsonl o audit_logs/).");
  return out;
}

/** Puntos de control del paquete, en el orden del archivo. */
export function puntosDe(archivos: readonly ArchivoZip[]): PuntoControl[] {
  const out: PuntoControl[] = [];
  const tomar = (o: unknown) => {
    const x = o as Record<string, unknown>;
    if (x && typeof x.seq === "number" && typeof x.head_hash === "string") out.push({ node: typeof x.node === "string" ? x.node : null, seq: x.seq, head_hash: x.head_hash });
  };
  for (const a of archivos) {
    if (a.name === "checkpoints.json" || a.name.endsWith("/checkpoints.json")) {
      const doc = json(dec.decode(a.data), a.name);
      if (Array.isArray(doc)) doc.forEach(tomar);
    } else if (a.name === "testigo/checkpoints.jsonl") {
      for (const l of lineas(dec.decode(a.data))) tomar(json(l, a.name));
    }
  }
  return out;
}

/** El último punto de control de una bitácora (por nodo; sin nodo, si el paquete trae una sola). */
export function ultimoPunto(b: Bitacora, puntos: readonly PuntoControl[], unaSola: boolean): PuntoControl | null {
  const suyos = puntos.filter((p) => (p.node && b.nodo ? p.node === b.nodo : unaSola));
  return suyos.length ? suyos.reduce((a, x) => (x.seq >= a.seq ? x : a)) : null;
}

export type Veredicto =
  /** encadenada, cada hash cuadra y el último punto de control coincide */
  | { estado: "integra"; primero: number; ultimo: number }
  /** encadenada y cada hash cuadra, pero sin punto de control (o vacía): un corte del final no se notaría */
  | { estado: "encadenada"; primero: number; ultimo: number }
  | { estado: "ruptura"; ruptura: number; por: "cadena" | "punto" };

/** Veredicto de una bitácora: la cadena y, si hay, el último punto de control. */
export function veredicto(cadena: ResultadoCadena, punto: ResultadoPunto | null): Veredicto {
  if (!cadena.ok) return { estado: "ruptura", ruptura: cadena.ruptura, por: "cadena" };
  if (punto && punto.estado !== "coincide") return { estado: "ruptura", ruptura: punto.ruptura, por: "punto" };
  return { estado: punto ? "integra" : "encadenada", primero: cadena.primero, ultimo: cadena.ultimo };
}
