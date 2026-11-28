import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { MUNICIPIOS } from "./municipios";
import { CONTORNO, LIMITES, URBANO } from "./queretaro";

/**
 * Un solo dibujante del estado: el login y el inicio comparten este módulo (decisión de Felipe: "no
 * hagas dos"). Estas pruebas fallan si alguien vuelve a dibujar Querétaro fuera de `components/mapa/`:
 * - importando sus partes internas (datos geográficos, placa, pintor…) en lugar de la API pública;
 * - copiando los trazos del estado, de sus límites o de un municipio a otro archivo;
 * - metiendo otro trazo geográfico largo (cientos de segmentos) en el código o en `public/`.
 */
const SRC = resolve(__dirname, "../..");
const MODULO = resolve(__dirname);
const PUBLICO = resolve(SRC, "../public");

function archivos(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return archivos(p, ext);
    return ext.test(f) ? [p] : [];
  });
}

const fuera = archivos(SRC, /\.(ts|tsx|js|mjs|css)$/).filter((p) => !p.startsWith(MODULO + "/"));
const IMPORT = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g;

function resolver(desde: string, spec: string): string | null {
  if (spec.startsWith("@/")) return resolve(SRC, spec.slice(2));
  if (spec.startsWith(".")) return resolve(dirname(desde), spec);
  return null;
}

/** trazo relativo largo: lo que deja un contorno geográfico, no un icono */
const TRAZO_LARGO = /M-?\d+(?:\.\d+)?[ ,]-?\d+(?:\.\d+)?(?:l-?\d+(?:\.\d+)?[ ,]-?\d+(?:\.\d+)?){150,}/;

describe("un solo mapa de Querétaro", () => {
  it("fuera del módulo solo se importa su API pública (@/components/mapa)", () => {
    const malos: string[] = [];
    for (const p of fuera) {
      const texto = readFileSync(p, "utf8");
      for (const m of texto.matchAll(IMPORT)) {
        const r = resolver(p, m[1]);
        if (r && r.startsWith(MODULO + "/")) malos.push(`${relative(SRC, p)} → ${m[1]}`);
      }
    }
    expect(malos).toEqual([]);
  });

  it("nadie más tiene los trazos del estado, sus límites ni sus municipios", () => {
    const firmas = [CONTORNO, LIMITES, URBANO, ...MUNICIPIOS.map((m) => m.d)].map((d) => d.slice(0, 48));
    const publicos = archivos(PUBLICO, /\.(js|mjs|json|svg|geojson)$/);
    for (const p of [...fuera, ...publicos]) {
      const texto = readFileSync(p, "utf8");
      for (const f of firmas) expect(texto.includes(f), `${relative(SRC, p)} copia un trazo del mapa`).toBe(false);
      expect(TRAZO_LARGO.test(texto), `${relative(SRC, p)} tiene un trazo geográfico largo`).toBe(false);
    }
  });

  it("el worker de la placa solo lo carga el módulo", () => {
    for (const p of fuera) expect(readFileSync(p, "utf8").includes("mapa-worker"), relative(SRC, p)).toBe(false);
  });

  it("la prueba sí detecta una copia (control)", () => {
    expect(TRAZO_LARGO.test(CONTORNO)).toBe(true);
    expect(TRAZO_LARGO.test(MUNICIPIOS.find((m) => m.nombre === "Corregidora")!.d)).toBe(false);
  });
});
