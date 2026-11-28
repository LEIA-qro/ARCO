import { describe, expect, it } from "vitest";
import { sha256 } from "@/components/panel/lib/sha256";
import { makeZip } from "@/components/panel/lib/zip";
import { GENESIS, bitacorasDe, compararPunto, hashCuadra, puntosDe, ultimoPunto, veredicto, verificarEncadenado, type Eslabon } from "./cadena";
import { leerZip } from "./unzip";
import { NODO_JSON, NODO_TESTIGO, WEB_JSONL } from "./vectores.fixture";

const enc = new TextEncoder();

/** Hash del modo demo, como `append` de panel/lib/ledger.ts: sha256(prev + JSON con claves de primer nivel ordenadas). */
function hashWeb(fila: Record<string, unknown>): string {
  const ordenado = Object.keys(fila)
    .sort()
    .reduce<Record<string, unknown>>((a, k) => ((a[k] = fila[k]), a), {});
  return sha256(String(fila.prev) + JSON.stringify(ordenado));
}

/** Filas de n entradas con hash real del formato de la web. */
function filas(n: number, node = "sejuve") {
  const out: Record<string, unknown>[] = [];
  let prev = GENESIS;
  for (let seq = 1; seq <= n; seq++) {
    const fila = { ts: 1795841414 + seq, node, seq, prev, officer_ref: "sejuve:op:7f3a", decision: "sent" };
    const hash = hashWeb(fila);
    out.push({ ...fila, hash });
    prev = hash;
  }
  return out;
}

const eslabones = (fs: Record<string, unknown>[]): Eslabon[] => fs.map((f) => ({ seq: f.seq as number, prev: f.prev as string, hash: f.hash as string, cuadra: hashCuadra(f) }));
const cadena = (n: number, node = "sejuve") => eslabones(filas(n, node));
const jsonl = (fs: Record<string, unknown>[]) => enc.encode(fs.map((e) => JSON.stringify(e)).join("\n") + "\n");

/** Revisión completa de un zip de una sola bitácora, como la hace la vista. */
async function revisarZip(z: Uint8Array) {
  const files = await leerZip(z);
  const bs = bitacorasDe(files);
  const pts = puntosDe(files);
  return bs.map((b) => {
    const cad = verificarEncadenado(b.entradas);
    const p = ultimoPunto(b, pts, bs.length === 1);
    return veredicto(cad, p ? compararPunto(b.entradas, p) : null);
  });
}

describe("verificarEncadenado", () => {
  it("íntegra", () => {
    expect(verificarEncadenado(cadena(10))).toEqual({ ok: true, primero: 1, ultimo: 10, revisadas: 10 });
  });

  it("vacía no tiene ruptura", () => {
    expect(verificarEncadenado([])).toMatchObject({ ok: true, revisadas: 0 });
  });

  it("borrar una entrada del medio rompe la siguiente", () => {
    const c = cadena(10).filter((e) => e.seq !== 6);
    expect(verificarEncadenado(c)).toMatchObject({ ok: false, ruptura: 7, motivo: "prev", faltan: [6] });
  });

  it("reescribir una entrada con su hash recalculado rompe la siguiente", () => {
    const c = cadena(5);
    c[2] = { ...c[2], hash: "f".repeat(64), cuadra: true };
    expect(verificarEncadenado(c)).toMatchObject({ ok: false, ruptura: 4, motivo: "prev" });
  });

  it("un hash que no sale del contenido rompe esa misma entrada", () => {
    const c = cadena(5);
    c[2] = { ...c[2], cuadra: false };
    expect(verificarEncadenado(c)).toMatchObject({ ok: false, ruptura: 3, motivo: "contenido", faltan: [] });
  });

  it("la primera debe apuntar a 64 ceros", () => {
    expect(verificarEncadenado(cadena(5).slice(1))).toMatchObject({ ok: false, ruptura: 2, faltan: [1] });
  });

  it("seq repetido", () => {
    const c = cadena(3);
    expect(verificarEncadenado([...c, { ...c[2] }])).toMatchObject({ ok: false, ruptura: 3, motivo: "orden" });
  });
});

describe("hashCuadra", () => {
  it("formato de la web: el paquete real de Evidencia cuadra entrada por entrada", () => {
    const fs = WEB_JSONL.trim().split("\n").map((l) => JSON.parse(l) as Record<string, unknown>);
    expect(fs.map(hashCuadra)).toEqual([true, true, true]);
  });

  it("formato del nodo: lo que escribió evidence/export.py cuadra entrada por entrada", () => {
    const { entries } = JSON.parse(NODO_JSON) as { entries: Record<string, unknown>[] };
    expect(entries.map(hashCuadra)).toEqual([true, true, true]);
  });

  it("formato del nodo replicado aquí: canon con claves ordenadas en todos los niveles, sin hash ni sig", () => {
    // common/audit.py append(): body = {ts, node, **entry, seq, prev}; hash = sha256(canon(body))
    const canon = '{"a":[true,null],"extra":{"10":"b","9":"a","z":1},"nota":"Querétaro ñ","prev":"' + GENESIS + '","seq":1}';
    const fila = { seq: 1, prev: GENESIS, nota: "Querétaro ñ", extra: { z: 1, 9: "a", "10": "b" }, a: [true, null], hash: sha256(canon), sig: "ab" };
    expect(hashCuadra(fila)).toBe(true);
    // sin sig también (la firma no entra en el hash)
    const { sig: _, ...sinFirma } = fila;
    expect(hashCuadra(sinFirma)).toBe(true);
  });

  it("cambiar un campo sin tocar el hash no cuadra en ningún formato", () => {
    const web = JSON.parse(WEB_JSONL.split("\n")[1]) as Record<string, unknown>;
    expect(hashCuadra({ ...web, officer_ref: "sejuve:op:FALSO" })).toBe(false);
    const nodo = (JSON.parse(NODO_JSON) as { entries: Record<string, unknown>[] }).entries[1];
    expect(hashCuadra({ ...nodo, peer: "cea" })).toBe(false);
    expect(hashCuadra({ ...nodo, extra: { z: 1, a: [true, null], "10": "b", "9": "A" } })).toBe(false);
    const { reason: _, ...sinCampo } = nodo;
    expect(hashCuadra(sinCampo)).toBe(false);
  });
});

describe("punto de control", () => {
  it("borrar la última entrada solo lo nota el punto de control", () => {
    const c = cadena(8);
    const p = { node: "sejuve", seq: 8, head_hash: c[7].hash };
    const truncada = c.slice(0, 7);
    expect(verificarEncadenado(truncada).ok).toBe(true);
    const r = compararPunto(truncada, p);
    expect(r).toMatchObject({ estado: "falta", ruptura: 8 });
    expect(veredicto(verificarEncadenado(truncada), r)).toEqual({ estado: "ruptura", ruptura: 8, por: "punto" });
  });

  it("coincide y cuenta las posteriores; hash distinto", () => {
    const c = cadena(8);
    expect(compararPunto(c, { node: null, seq: 5, head_hash: c[4].hash })).toMatchObject({ estado: "coincide", posteriores: 3 });
    expect(compararPunto(c, { node: null, seq: 5, head_hash: "0".repeat(64) })).toMatchObject({ estado: "distinto", ruptura: 5 });
  });
});

describe("veredicto", () => {
  it("íntegra solo con punto de control que coincide; sin él, encadenada", () => {
    const c = cadena(6);
    const cad = verificarEncadenado(c);
    expect(veredicto(cad, compararPunto(c, { node: null, seq: 6, head_hash: c[5].hash }))).toEqual({ estado: "integra", primero: 1, ultimo: 6 });
    expect(veredicto(cad, null)).toEqual({ estado: "encadenada", primero: 1, ultimo: 6 });
  });

  it("vacía: encadenada sin punto; con punto, ruptura", () => {
    const cad = verificarEncadenado([]);
    expect(veredicto(cad, null)).toEqual({ estado: "encadenada", primero: 0, ultimo: 0 });
    expect(veredicto(cad, compararPunto([], { node: null, seq: 4, head_hash: "a".repeat(64) }))).toEqual({ estado: "ruptura", ruptura: 1, por: "punto" });
  });
});

describe("paquete", () => {
  it("ida y vuelta: zip de la web íntegro, y roto tras borrar una entrada", async () => {
    const f = filas(12);
    const zip = (entries: typeof f) =>
      makeZip([
        { name: "audit_log.jsonl", data: jsonl(entries) },
        { name: "checkpoints.json", data: enc.encode(JSON.stringify([{ node: "sejuve", seq: 12, head_hash: f[11].hash, ts: 1 }])) },
      ]);
    expect(await revisarZip(zip(f))).toEqual([{ estado: "integra", primero: 1, ultimo: 12 }]);
    expect(await revisarZip(zip(f.filter((e) => e.seq !== 4)))).toEqual([{ estado: "ruptura", ruptura: 5, por: "cadena" }]);
  });

  it("paquete real de Evidencia (web): íntegro; con un campo cambiado y el hash intacto, ruptura en esa entrada", async () => {
    const fs = WEB_JSONL.trim().split("\n").map((l) => JSON.parse(l) as Record<string, unknown>);
    const punto = enc.encode(JSON.stringify([{ node: "sejuve", seq: 3, head_hash: fs[2].hash, ts: 1795841420 }], null, 2));
    const zip = (x: Record<string, unknown>[]) => makeZip([{ name: "audit_log.jsonl", data: jsonl(x) }, { name: "checkpoints.json", data: punto }]);
    expect(await revisarZip(zip(fs))).toEqual([{ estado: "integra", primero: 1, ultimo: 3 }]);
    // el caso del tester (v-contenido-alterado.zip): otro peer y otro officer_ref, mismos prev y hash
    const alterado = fs.map((f) => (f.seq === 2 ? { ...f, peer: "cea", officer_ref: "sejuve:op:FALSO" } : f));
    const files = await leerZip(zip(alterado));
    const [b] = bitacorasDe(files);
    expect(verificarEncadenado(b.entradas)).toMatchObject({ ok: false, ruptura: 2, motivo: "contenido" });
    expect(await revisarZip(zip(alterado))).toEqual([{ estado: "ruptura", ruptura: 2, por: "cadena" }]);
  });

  it("paquete real de evidence/export.py: íntegro con el testigo; con un campo cambiado, ruptura", async () => {
    const files = [
      { name: "audit_logs/sejuve.json", data: enc.encode(NODO_JSON) },
      { name: "audit_logs/sejuve.pub", data: new Uint8Array(32) },
      { name: "testigo/checkpoints.jsonl", data: enc.encode(NODO_TESTIGO) },
    ];
    expect(await revisarZip(makeZip(files))).toEqual([{ estado: "integra", primero: 1, ultimo: 3 }]);
    const doc = JSON.parse(NODO_JSON) as { node: string; entries: Record<string, unknown>[] };
    doc.entries[0] = { ...doc.entries[0], peer: "cea" };
    const alterado = [{ name: "audit_logs/sejuve.json", data: enc.encode(JSON.stringify(doc, null, 2)) }, ...files.slice(1)];
    expect(await revisarZip(makeZip(alterado))).toEqual([{ estado: "ruptura", ruptura: 1, por: "cadena" }]);
  });

  it("formato de evidence/export.py: una bitácora por nodo y testigo en JSONL", () => {
    const a = filas(3, "sejuve");
    const b = filas(2, "cea");
    const files = [
      { name: "audit_logs/sejuve.json", data: enc.encode(JSON.stringify({ node: "sejuve", entries: a })) },
      { name: "audit_logs/cea.json", data: enc.encode(JSON.stringify({ node: "cea", entries: b })) },
      { name: "audit_logs/cea.pub", data: new Uint8Array(32) },
      { name: "testigo/checkpoints.jsonl", data: enc.encode([{ node: "sejuve", seq: 2, head_hash: a[1].hash }, { node: "sejuve", seq: 3, head_hash: a[2].hash }].map((x) => JSON.stringify(x)).join("\n")) },
    ];
    const bs = bitacorasDe(files);
    expect(bs.map((x) => [x.nodo, x.entradas.length])).toEqual([["sejuve", 3], ["cea", 2]]);
    // solo seq, prev, hash y si cuadró: nada del contenido de la fila
    expect(Object.keys(bs[0].entradas[0]).sort()).toEqual(["cuadra", "hash", "prev", "seq"]);
    expect(bs[0].entradas.every((e) => e.cuadra)).toBe(true);
    const pts = puntosDe(files);
    expect(ultimoPunto(bs[0], pts, false)?.seq).toBe(3);
    expect(ultimoPunto(bs[1], pts, false)).toBeNull();
  });

  it("sin bitácora o con una fila ilegible, error claro", () => {
    expect(() => bitacorasDe([{ name: "otra.txt", data: new Uint8Array() }])).toThrow(/no trae bitácora/);
    expect(() => bitacorasDe([{ name: "audit_log.jsonl", data: enc.encode('{"seq":1}\n') }])).toThrow(/seq, prev y hash/);
  });
});
