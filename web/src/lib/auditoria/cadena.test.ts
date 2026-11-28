import { describe, expect, it } from "vitest";
import { sha256 } from "@/components/panel/lib/sha256";
import { makeZip } from "@/components/panel/lib/zip";
import { GENESIS, bitacorasDe, compararPunto, puntosDe, ultimoPunto, veredicto, verificarEncadenado, type Eslabon } from "./cadena";
import { leerZip } from "./unzip";

/** Cadena de n entradas con prev → hash real. */
function cadena(n: number, node = "sejuve") {
  const out: (Eslabon & { node: string; officer_ref: string })[] = [];
  let prev = GENESIS;
  for (let seq = 1; seq <= n; seq++) {
    const hash = sha256(`${prev}|${seq}`);
    out.push({ seq, prev, hash, node, officer_ref: "sejuve:op:7f3a" });
    prev = hash;
  }
  return out;
}

describe("verificarEncadenado", () => {
  it("íntegra", () => {
    expect(verificarEncadenado(cadena(10))).toEqual({ ok: true, primero: 1, ultimo: 10, revisadas: 10 });
  });

  it("vacía cuenta como íntegra sin entradas", () => {
    expect(verificarEncadenado([])).toMatchObject({ ok: true, revisadas: 0 });
  });

  it("borrar una entrada del medio rompe la siguiente", () => {
    const c = cadena(10).filter((e) => e.seq !== 6);
    expect(verificarEncadenado(c)).toMatchObject({ ok: false, ruptura: 7, motivo: "prev", faltan: [6] });
  });

  it("reescribir un hash rompe la siguiente", () => {
    const c = cadena(5);
    c[2] = { ...c[2], hash: "f".repeat(64) };
    expect(verificarEncadenado(c)).toMatchObject({ ok: false, ruptura: 4, motivo: "prev" });
  });

  it("la primera debe apuntar a 64 ceros", () => {
    expect(verificarEncadenado(cadena(5).slice(1))).toMatchObject({ ok: false, ruptura: 2, faltan: [1] });
  });

  it("seq repetido", () => {
    const c = cadena(3);
    expect(verificarEncadenado([...c, { ...c[2] }])).toMatchObject({ ok: false, ruptura: 3, motivo: "orden" });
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
    expect(veredicto(verificarEncadenado(truncada), r)).toEqual({ ok: false, ruptura: 8, por: "punto" });
  });

  it("coincide y cuenta las posteriores; hash distinto", () => {
    const c = cadena(8);
    expect(compararPunto(c, { node: null, seq: 5, head_hash: c[4].hash })).toMatchObject({ estado: "coincide", posteriores: 3 });
    expect(compararPunto(c, { node: null, seq: 5, head_hash: "0".repeat(64) })).toMatchObject({ estado: "distinto", ruptura: 5 });
  });
});

describe("paquete", () => {
  const enc = new TextEncoder();

  it("ida y vuelta: zip de la web íntegro, y roto tras borrar una entrada", async () => {
    const c = cadena(12);
    const zip = (entries: typeof c) =>
      makeZip([
        { name: "audit_log.jsonl", data: enc.encode(entries.map((e) => JSON.stringify(e)).join("\n") + "\n") },
        { name: "checkpoints.json", data: enc.encode(JSON.stringify([{ node: "sejuve", seq: 12, head_hash: c[11].hash, ts: 1 }])) },
      ]);
    const revisar = async (z: Uint8Array) => {
      const files = await leerZip(z);
      const [b] = bitacorasDe(files);
      const p = ultimoPunto(b, puntosDe(files), true);
      return veredicto(verificarEncadenado(b.entradas), p ? compararPunto(b.entradas, p) : null);
    };
    expect(await revisar(zip(c))).toEqual({ ok: true, primero: 1, ultimo: 12 });
    expect(await revisar(zip(c.filter((e) => e.seq !== 4)))).toEqual({ ok: false, ruptura: 5, por: "cadena" });
  });

  it("formato de evidence/export.py: una bitácora por nodo y testigo en JSONL", () => {
    const a = cadena(3, "sejuve");
    const b = cadena(2, "cea");
    const files = [
      { name: "audit_logs/sejuve.json", data: enc.encode(JSON.stringify({ node: "sejuve", entries: a })) },
      { name: "audit_logs/cea.json", data: enc.encode(JSON.stringify({ node: "cea", entries: b })) },
      { name: "audit_logs/cea.pub", data: new Uint8Array(32) },
      { name: "testigo/checkpoints.jsonl", data: enc.encode([{ node: "sejuve", seq: 2, head_hash: a[1].hash }, { node: "sejuve", seq: 3, head_hash: a[2].hash }].map((x) => JSON.stringify(x)).join("\n")) },
    ];
    const bs = bitacorasDe(files);
    expect(bs.map((x) => [x.nodo, x.entradas.length])).toEqual([["sejuve", 3], ["cea", 2]]);
    // solo seq, prev y hash: nada del contenido de la fila
    expect(Object.keys(bs[0].entradas[0]).sort()).toEqual(["hash", "prev", "seq"]);
    const pts = puntosDe(files);
    expect(ultimoPunto(bs[0], pts, false)?.seq).toBe(3);
    expect(ultimoPunto(bs[1], pts, false)).toBeNull();
  });

  it("sin bitácora o con una fila ilegible, error claro", () => {
    expect(() => bitacorasDe([{ name: "otra.txt", data: new Uint8Array() }])).toThrow(/no trae bitácora/);
    expect(() => bitacorasDe([{ name: "audit_log.jsonl", data: enc.encode('{"seq":1}\n') }])).toThrow(/seq, prev y hash/);
  });
});
