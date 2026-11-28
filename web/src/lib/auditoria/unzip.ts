/**
 * Lector de ZIP en el navegador, sin dependencias. Lee el directorio central y extrae cada archivo:
 * método 0 (sin compresión, el zip que arma la web) y método 8 (deflate, el de `evidence/export.py`)
 * con `DecompressionStream("deflate-raw")`. Sin ZIP64 ni cifrado: un paquete de evidencia no los usa.
 */

export interface ArchivoZip {
  name: string;
  data: Uint8Array;
}

export class ZipInvalido extends Error {
  constructor(motivo: string) {
    super(motivo);
    this.name = "ZipInvalido";
  }
}

const FIN = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;

async function inflar(d: Uint8Array): Promise<Uint8Array> {
  const s = new Blob([d as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

export async function leerZip(buf: Uint8Array): Promise<ArchivoZip[]> {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const u32 = (o: number) => {
    if (o + 4 > buf.length) throw new ZipInvalido("El archivo está incompleto.");
    return v.getUint32(o, true);
  };
  const u16 = (o: number) => {
    if (o + 2 > buf.length) throw new ZipInvalido("El archivo está incompleto.");
    return v.getUint16(o, true);
  };

  // fin del directorio central: 22 bytes + comentario de hasta 64 KiB, al final del archivo
  let fin = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 0xffff); i--) {
    if (v.getUint32(i, true) === FIN) {
      fin = i;
      break;
    }
  }
  if (fin < 0) throw new ZipInvalido("No es un archivo .zip.");
  const total = u16(fin + 10);
  let p = u32(fin + 16);
  if (p === 0xffffffff || total === 0xffff) throw new ZipInvalido("ZIP64 no está soportado.");

  const out: ArchivoZip[] = [];
  const dec = new TextDecoder();
  for (let k = 0; k < total; k++) {
    if (u32(p) !== CENTRAL) throw new ZipInvalido("El directorio del zip está dañado.");
    const flags = u16(p + 8);
    const metodo = u16(p + 10);
    const comprimido = u32(p + 20);
    const tamano = u32(p + 24);
    const nLen = u16(p + 28);
    const eLen = u16(p + 30);
    const cLen = u16(p + 32);
    const local = u32(p + 42);
    const name = dec.decode(buf.subarray(p + 46, p + 46 + nLen));
    p += 46 + nLen + eLen + cLen;
    if (flags & 1) throw new ZipInvalido(`${name} está cifrado.`);
    if (name.endsWith("/")) continue;
    if (u32(local) !== LOCAL) throw new ZipInvalido(`La cabecera de ${name} está dañada.`);
    const ini = local + 30 + u16(local + 26) + u16(local + 28);
    if (ini + comprimido > buf.length) throw new ZipInvalido(`${name} está incompleto.`);
    const crudo = buf.subarray(ini, ini + comprimido);
    let data: Uint8Array;
    if (metodo === 0) data = crudo.slice();
    else if (metodo === 8) {
      try {
        data = await inflar(crudo);
      } catch {
        throw new ZipInvalido(`No se pudo descomprimir ${name}.`);
      }
    } else throw new ZipInvalido(`${name} usa una compresión no soportada (método ${metodo}).`);
    if (data.length !== tamano) throw new ZipInvalido(`${name} no tiene el tamaño que declara el zip.`);
    out.push({ name, data });
  }
  return out;
}
