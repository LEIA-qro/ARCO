import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { lucesGuion } from "./guion-neon";
import { CICLO } from "../../guion";
import { renglonesLegacy, siglaLegacy } from "./rotulos-legacy";
import { SEDES_VUELO } from "./sedes-vuelo";
import { SEDES } from "../../sedes";

/**
 * El mapa no escribe estados bajo los rótulos ("FIRMADO", "RECHAZÓ", "NO · FIRMADO", "BLOQUEADA"…): el
 * resultado se entiende por color, forma y movimiento. Esta prueba falla si vuelve un subtítulo.
 */
// en mayúsculas (los rótulos) o con mayúscula inicial (una frase visible); los identificadores en minúscula
// ("rechazo", "firma") son nombres internos, no texto en pantalla
const ESTADO = /(FIRMAD|RECHAZ|BLOQUEAD|FALL[OÓ]|NEGAD|BIT[AÁ]CORA|\bS[IÍ] ·|\bNO ·)|\b(Firmad|Rechaz|Bloquead|Fall[oó]|Negad)/;
const sinComentarios = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
const cadenas = (s: string) => [...sinComentarios(s).matchAll(/"([^"\n]*)"|'([^'\n]*)'|`([^`\n]*)`/g)].map((m) => m[1] ?? m[2] ?? m[3]);

describe("mapa sin subtítulos de estado", () => {
  it("ningún archivo del motor neon ni de los rótulos tiene textos de estado", () => {
    const dir = __dirname;
    const fuentes = readdirSync(dir).filter((f) => /\.ts$/.test(f) && !f.endsWith(".test.ts")).map((f) => join(dir, f));
    fuentes.push(join(dir, "../escenario.tsx"));
    for (const ruta of fuentes) {
      for (const texto of cadenas(readFileSync(ruta, "utf8"))) expect(ESTADO.test(texto), `${ruta}: "${texto}"`).toBe(false);
    }
  });

  it("la marca del mapa (escena.ts) ya no acepta segunda línea", () => {
    const escena = sinComentarios(readFileSync(join(__dirname, "escena.ts"), "utf8"));
    const marca = escena.slice(escena.indexOf("export interface Marca"), escena.indexOf("}", escena.indexOf("export interface Marca")));
    expect(marca).not.toMatch(/\bsub\??:/);
  });

  it("las luces del guion de portada y pitch no traen texto", () => {
    for (let t = 0; t < CICLO; t += 0.25) for (const l of lucesGuion(t)) expect(Object.keys(l).sort()).toEqual(["color", "fuerza", "signo", "tenue"]);
  });

  it("la Secretaría de Finanzas se nombra completa en todos los catálogos del mapa", () => {
    expect(siglaLegacy("finanzas")).toBe("SECRETARÍA DE FINANZAS");
    expect(renglonesLegacy("finanzas")).toEqual(["SECRETARÍA DE", "FINANZAS"]);
    expect(SEDES_VUELO.finanzas.rotulo).toBe("SECRETARÍA DE FINANZAS");
    expect(SEDES.find((s) => s.id === "finanzas")!.siglas).toBe("SECRETARÍA DE FINANZAS");
  });
});
