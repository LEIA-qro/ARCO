import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * El hub sirve la web con `script-src 'self' 'unsafe-inline'` y sin `worker-src`: un Worker desde un
 * Blob o data: URL, `eval` o `new Function` quedan bloqueados y el mapa se queda sin placa (pasó en
 * producción). Esta prueba revisa el código del mapa y el worker por archivo.
 */
const PROHIBIDO = [/createObjectURL/, /["'`]blob:/, /["'`]data:(?!image)/, /\beval\s*\(/, /new\s+Function\s*\(/, /import\.meta\.url/];

function archivos(): [string, string][] {
  const dir = __dirname;
  // el módulo completo, incluido neon/ (el motor del inicio, el pitch y Acceso)
  const propios = (readdirSync(dir, { recursive: true }) as string[])
    .filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith(".test.ts"))
    .map((f) => join(dir, f));
  return [...propios, join(dir, "../../../public/mapa-worker.js")].map((p) => [p, readFileSync(p, "utf8")]);
}

describe("mapa del acceso y la CSP del hub", () => {
  it("no crea workers ni scripts desde blob:, data:, eval o new Function", () => {
    for (const [ruta, texto] of archivos()) for (const re of PROHIBIDO) expect(re.test(texto), `${ruta} contiene ${re}`).toBe(false);
  });

  it("el worker se carga por URL del mismo origen", () => {
    const lienzo = readFileSync(join(__dirname, "lienzo.ts"), "utf8");
    const raster = readFileSync(join(__dirname, "placa-raster.ts"), "utf8");
    expect(lienzo).toMatch(/new Worker\(RUTA_WORKER\)/);
    expect(raster).toMatch(/RUTA_WORKER = "\/mapa-worker\.js"/);
  });
});
