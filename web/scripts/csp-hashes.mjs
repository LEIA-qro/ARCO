/**
 * postbuild (issue #97, ARCO-LIVE-02): hashes de los <script> inline del export estático.
 *
 * Recorre out/**\/*.html, calcula sha256 en base64 del contenido exacto entre <script> y </script>
 * de cada script inline y escribe out/csp-hashes.txt: un 'sha256-…' por línea, sin repetir.
 * common/headers.py (hub_csp) lo lee y pone `script-src 'self' 'sha256-…'` sin 'unsafe-inline'.
 *
 * Se saltan los <script src=…> (los cubre 'self') y los bloques de datos JSON, que el navegador no
 * ejecuta. Uso: node scripts/csp-hashes.mjs [carpeta]   (default: out)
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const DATA_TYPES = new Set(["application/json", "application/ld+json"]);

/** Contenido de cada <script> inline ejecutable del HTML, tal cual (sin decodificar ni recortar). */
export function inlineScripts(html) {
  const out = [];
  for (const [, attrs, body] of html.matchAll(SCRIPT_RE)) {
    if (/\ssrc\s*=/i.test(" " + attrs)) continue;
    const type = /\stype\s*=\s*["']?([^"'\s>]+)/i.exec(" " + attrs)?.[1]?.toLowerCase();
    if (type && DATA_TYPES.has(type)) continue;
    if (body === "") continue;
    out.push(body);
  }
  return out;
}

/** Fuente CSP de un script: 'sha256-<base64>' del UTF-8 exacto. */
export function cspHash(body) {
  return `'sha256-${createHash("sha256").update(body, "utf8").digest("base64")}'`;
}

function* htmlFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(p);
    else if (entry.name.endsWith(".html")) yield p;
  }
}

/** Unión ordenada de los hashes de todos los HTML de `dir`. */
export function collectHashes(dir) {
  const hashes = new Set();
  let files = 0;
  for (const file of htmlFiles(dir)) {
    files++;
    for (const body of inlineScripts(readFileSync(file, "utf8"))) hashes.add(cspHash(body));
  }
  return { hashes: [...hashes].sort(), files };
}

export function writeHashes(dir) {
  const { hashes, files } = collectHashes(dir);
  writeFileSync(join(dir, "csp-hashes.txt"), hashes.join("\n") + "\n", "utf8");
  return { hashes, files };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = resolve(process.argv[2] ?? "out");
  const { hashes, files } = writeHashes(dir);
  if (files === 0) {
    console.error(`csp-hashes: no hay .html en ${dir}`);
    process.exit(1);
  }
  console.log(`csp-hashes: ${hashes.length} hashes de ${files} páginas → ${join(dir, "csp-hashes.txt")}`);
}
