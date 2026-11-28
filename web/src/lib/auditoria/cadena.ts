/**
 * Revisión del encadenado de una bitácora exportada (funciones puras). Cada entrada guarda el hash
 * de la anterior en `prev`; la primera apunta a 64 ceros (common/audit.py). Aquí solo se revisa ese
 * encadenado y la secuencia de `seq`, no las firmas Ed25519: eso lo hace verify.py.
 *
 * Lee los dos formatos de paquete: el de la web (`audit_log.jsonl`, `checkpoints.json`) y el de
 * `evidence/export.py` (`audit_logs/<nodo>.json`, `testigo/checkpoints.jsonl`). De cada entrada solo
 * se conservan `seq`, `prev` y `hash`: el resto del contenido nunca sale de aquí.
 */
import type { ArchivoZip } from "./unzip";

export const GENESIS = "0".repeat(64);

export interface Eslabon {
  seq: number;
  prev: string;
  hash: string;
}

export type ResultadoCadena =
  | { ok: true; primero: number; ultimo: number; revisadas: number }
  | {
      ok: false;
      /** seq de la primera entrada que no encadena con la anterior */
      ruptura: number;
      /** prev: apunta a otro hash · hueco: falta un seq · orden: seq repetido o hacia atrás */
      motivo: "prev" | "hueco" | "orden";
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
  if (!x || typeof x.seq !== "number" || typeof x.prev !== "string" || typeof x.hash !== "string") throw new PaqueteInvalido(`La entrada ${i + 1} de ${archivo} no trae seq, prev y hash.`);
  return { seq: x.seq, prev: x.prev, hash: x.hash, node: typeof x.node === "string" ? x.node : null };
}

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
      out.push({ nodo: filas[0]?.node ?? null, archivo: a.name, entradas: filas.map(({ seq, prev, hash }) => ({ seq, prev, hash })) });
    } else if (/^audit_logs\/[^/]+\.json$/.test(a.name)) {
      const doc = json(dec.decode(a.data), a.name) as { node?: unknown; entries?: unknown };
      if (!Array.isArray(doc?.entries)) throw new PaqueteInvalido(`${a.name} no trae la lista de entradas.`);
      const filas = doc.entries.map((x, i) => eslabon(x, a.name, i));
      out.push({ nodo: typeof doc.node === "string" ? doc.node : (filas[0]?.node ?? null), archivo: a.name, entradas: filas.map(({ seq, prev, hash }) => ({ seq, prev, hash })) });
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

export type Veredicto = { ok: true; primero: number; ultimo: number } | { ok: false; ruptura: number; por: "cadena" | "punto" };

/** Veredicto de una bitácora: la cadena y, si hay, el último punto de control. */
export function veredicto(cadena: ResultadoCadena, punto: ResultadoPunto | null): Veredicto {
  if (!cadena.ok) return { ok: false, ruptura: cadena.ruptura, por: "cadena" };
  if (punto && punto.estado !== "coincide") return { ok: false, ruptura: punto.ruptura, por: "punto" };
  return { ok: true, primero: cadena.primero, ultimo: cadena.ultimo };
}
