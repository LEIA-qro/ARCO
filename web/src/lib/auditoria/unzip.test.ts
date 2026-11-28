import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { makeZip } from "@/components/panel/lib/zip";
import { ZipInvalido, leerZip } from "./unzip";

const enc = new TextEncoder();
const dec = new TextDecoder();

/** ZIP con deflate (método 8), como el que escribe `zipfile.ZIP_DEFLATED` en evidence/export.py. */
function zipDeflate(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const comp = new Uint8Array(deflateRawSync(f.data));
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(8, 8, true);
    h.setUint32(18, comp.length, true);
    h.setUint32(22, f.data.length, true);
    h.setUint16(26, name.length, true);
    parts.push(new Uint8Array(h.buffer), name, comp);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(10, 8, true);
    c.setUint32(20, comp.length, true);
    c.setUint32(24, f.data.length, true);
    c.setUint16(28, name.length, true);
    c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), name);
    offset += 30 + name.length + comp.length;
  }
  const size = central.reduce((a, b) => a + b.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0));
  let p = 0;
  for (const a of all) {
    out.set(a, p);
    p += a.length;
  }
  return out;
}

const archivos = [
  { name: "audit_log.jsonl", data: enc.encode('{"seq":1}\n{"seq":2}\n') },
  { name: "políticas/policy_snapshot.yaml", data: enc.encode("version: 1\n") },
  { name: "vacío.txt", data: new Uint8Array() },
];

describe("leerZip", () => {
  it("ida y vuelta con makeZip (sin compresión)", async () => {
    const leidos = await leerZip(makeZip(archivos));
    expect(leidos.map((a) => a.name)).toEqual(archivos.map((a) => a.name));
    leidos.forEach((a, i) => expect(dec.decode(a.data)).toBe(dec.decode(archivos[i].data)));
  });

  it("lee deflate (el zip de evidence/export.py)", async () => {
    const grande = enc.encode("x".repeat(5000) + "fin");
    const leidos = await leerZip(zipDeflate([...archivos, { name: "grande.txt", data: grande }]));
    expect(leidos).toHaveLength(4);
    expect(dec.decode(leidos[3].data)).toBe(dec.decode(grande));
  });

  it("rechaza lo que no es zip y el zip truncado", async () => {
    await expect(leerZip(enc.encode("no soy un zip, solo texto que no termina en EOCD"))).rejects.toBeInstanceOf(ZipInvalido);
    const z = makeZip(archivos);
    await expect(leerZip(z.slice(0, z.length - 30))).rejects.toBeInstanceOf(ZipInvalido);
  });
});
