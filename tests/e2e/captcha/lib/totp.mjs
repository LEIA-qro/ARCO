// TOTP RFC 6238 (SHA-1, 6 dígitos, 30 s), igual que pyotp por omisión. Solo para las cuentas
// de prueba que el arnés crea al vuelo; el secreto nunca se escribe en disco ni en la salida.
import { createHmac } from "node:crypto";
import { sleep } from "./cdp.mjs";

function base32(s) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of s.replace(/=+$/, "").toUpperCase()) bits += abc.indexOf(c).toString(2).padStart(5, "0");
  const out = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
}

export function codigo(secreto, t = Date.now() / 1000) {
  const paso = Math.floor(t / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(paso));
  const h = createHmac("sha1", base32(secreto)).update(buf).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}

/** Un código con al menos `margen` segundos de vida (espera al siguiente paso si hace falta). */
export async function codigoFresco(secreto, margen = 6) {
  const resto = 30 - ((Date.now() / 1000) % 30);
  if (resto < margen) await sleep(resto * 1000 + 300);
  return codigo(secreto);
}
