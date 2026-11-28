import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { CATALOGO } from "./catalogo";
import { ESCENAS, POR_MOMENTO } from "./registro";
import { MOMENTOS_PITCH } from "./tipos";

// el mapa empaqueta Poppins con next/font/local, que solo existe dentro de Next
vi.mock("next/font/local", () => ({ default: () => ({ className: "", style: {}, variable: "" }) }));

const RAIZ = resolve(__dirname, "../../../..");
const ideas = JSON.parse(readFileSync(join(RAIZ, "web/src/components/pitch/escenas.json"), "utf8"));

describe("registro de escenas del pitch", () => {
  it("el catálogo de la web es el de escenas.json (regenera con node scripts/pitch-catalogo.mjs)", () => {
    const esperado = ideas.momentos.map((m: { id: string; titulo: string; ventana_guion: string; opciones: Record<string, unknown>[] }) => ({
      id: m.id,
      titulo: m.titulo,
      ventana: m.ventana_guion,
      opciones: m.opciones.map((o) => ({ id: o.id, nombre: o.nombre, tipo: o.tipo, se_ve: o.se_ve, recomendada: Boolean(o.recomendada) })),
    }));
    expect(CATALOGO).toEqual(esperado);
    expect(CATALOGO.map((m) => m.id)).toEqual([...MOMENTOS_PITCH]);
  });

  it("hay una carpeta con index.ts por momento, y nada más", () => {
    const dir = join(__dirname, "escenas");
    // `panel-real` no es un momento: es el arnés compartido para montar páginas completas del producto
    const carpetas = readdirSync(dir).filter((f) => !f.includes(".") && f !== "panel-real");
    expect(carpetas.sort()).toEqual([...MOMENTOS_PITCH].sort());
  });

  it("cada escena registrada existe en escenas.json, está en la carpeta de su momento y no se repite", () => {
    const ids = new Map<string, string>();
    for (const m of ideas.momentos) for (const o of m.opciones) ids.set(o.id, m.id);
    const vistos = new Set<string>();
    for (const [carpeta, lista] of Object.entries(POR_MOMENTO)) {
      for (const e of lista) {
        expect(ids.has(e.id), `${e.id} no está en escenas.json`).toBe(true);
        expect(e.momento, `${e.id} está en escenas/${carpeta}/ pero dice momento ${e.momento}`).toBe(carpeta);
        expect(ids.get(e.id), `${e.id} es del momento ${ids.get(e.id)} en escenas.json`).toBe(carpeta);
        expect(vistos.has(e.id), `${e.id} registrado dos veces`).toBe(false);
        vistos.add(e.id);
      }
    }
    expect(vistos.size).toBe(ESCENAS.length);
  });

  it("cada escena tiene beats válidos y el tipo de escenas.json", () => {
    const tipos = new Map<string, string>();
    for (const m of ideas.momentos) for (const o of m.opciones) tipos.set(o.id, o.tipo);
    for (const e of ESCENAS) {
      expect(e.beats.length, e.id).toBeGreaterThan(0);
      for (const b of e.beats) {
        expect(b.dur >= 0 && Number.isFinite(b.dur), `${e.id}: dur`).toBe(true);
        if (b.hold !== undefined) expect(b.hold >= 0, `${e.id}: hold`).toBe(true);
      }
      expect(e.tipo, `${e.id}: tipo`).toBe(tipos.get(e.id));
      if (e.notas) expect(e.notas.length, `${e.id}: una nota por beat`).toBe(e.beats.length);
    }
  });
});
