import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { crearCliente } from "./cliente";
import { CONTACTOS } from "./contactos";
import { EJEMPLOS, PREGUNTAS, PREGUNTA_GENERICA, preguntaDe, proyectar } from "./simulado";
import { ErrorRastreador } from "./tipos";
import { T, curpVisible, curpValida, desenlaceTexto, fechaLegible, fraseTexto, ordenarConsultas, referenciaLegible } from "./textos";

const buscar = crearCliente({ latenciaMs: 0 });
const todos = () => Promise.all(Object.values(EJEMPLOS).map((e) => buscar(e)));

describe("rastreador simulado", () => {
  it("ninguna salida lleva tx_id completo, officer_ref, seudónimo ni la CURP sin enmascarar", async () => {
    const src = readFileSync(join(__dirname, "simulado.ts"), "utf8");
    const txIds = [...src.matchAll(/tx_id: "([0-9a-f]{32})"/g)].map((m) => m[1]);
    expect(txIds.length).toBeGreaterThan(0);
    const salida = JSON.stringify(await todos());
    for (const tx of txIds) expect(salida.toLowerCase()).not.toContain(tx);
    expect(salida).not.toMatch(/officer|pseudonym|sejuve:op|rc:|cea:|fin:/);
    for (const e of Object.values(EJEMPLOS)) expect(salida).not.toContain(e.curp);
  });

  it("CURP desconocida y folio equivocado dan el mismo error", async () => {
    const err = (p: Promise<unknown>) => p.then(() => "OK", (e: ErrorRastreador) => e.codigo);
    expect(await err(buscar({ curp: "XXZZ010101HQTXXXZ9", folio: "JUV26-00412" }))).toBe("IDENTIFICACION");
    expect(await err(buscar({ curp: EJEMPLOS.conBloqueo.curp, folio: "JUV26-99999" }))).toBe("IDENTIFICACION");
    expect(await err(crearCliente({ latenciaMs: 0, fallar: true })(EJEMPLOS.conBloqueo))).toBe("CONEXION");
  });

  it("acepta la CURP con espacios y minúsculas", async () => {
    const r = await buscar({ curp: ` ${EJEMPLOS.conConsultas.curp.toLowerCase()} `, folio: "juv26-00413" });
    expect(r).toHaveLength(2);
  });

  it("devuelve de reciente a antigua, con el vacío y el bloqueo", async () => {
    const [bloqueo, consultas, vacio] = await todos();
    expect(vacio).toEqual([]);
    expect(consultas.every((c) => c.desenlace === "respondio")).toBe(true);
    expect(bloqueo[0].desenlace).toBe("bloqueada");
    expect(bloqueo[0].fundamento).toBeNull();
    const fechas = bloqueo.map((c) => Date.parse(c.fecha));
    expect(fechas).toEqual([...fechas].sort((a, b) => b - a));
  });

  it("no guarda nada en el almacenamiento del navegador", async () => {
    const espia = () => ({ setItem: vi.fn(), getItem: vi.fn(), removeItem: vi.fn(), clear: vi.fn(), key: vi.fn(), length: 0 });
    const local = espia();
    const session = espia();
    vi.stubGlobal("localStorage", local);
    vi.stubGlobal("sessionStorage", session);
    await todos();
    expect(local.setItem).not.toHaveBeenCalled();
    expect(session.setItem).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("formato para la persona", () => {
  it("frase de una fila y desenlace sin decir sí ni no", async () => {
    const [bloqueo] = await todos();
    const rc = bloqueo.find((c) => c.custodio === "registro_civil")!;
    expect(fraseTexto(rc)).toBe("SEJUVE preguntó a Registro Civil si cumples la edad del programa, para Juventudes 2026.");
    expect(desenlaceTexto(rc)).toEqual({ titulo: "Respondió sí o no", detalle: "No envió tu acta." });
    expect(fraseTexto(bloqueo[0])).toBe("SEJUVE intentó preguntar a Secretaría de Finanzas si debes el refrendo vehicular, para Juventudes 2026.");
    expect(desenlaceTexto(bloqueo[0]).titulo).toBe("Se bloqueó");
  });

  it("la pregunta sale de la lista cerrada, igual si se respondió o se bloqueó", () => {
    const base = { tx_id: "0".repeat(32), ts: "2026-11-27T10:42:00-06:00", requester: "sejuve", custodian: "finanzas", officer_ref: "x", subject_pseudonym: "x", purpose_code: "SEJUVE-JUVENTUDES-2026" } as const;
    for (const predicate of Object.keys(PREGUNTAS)) {
      const si = proyectar({ ...base, predicate, legal_basis: "x", decision: "allow" });
      const no = proyectar({ ...base, predicate, legal_basis: null, decision: "deny" });
      expect(si.pregunta).toBe(PREGUNTAS[predicate]);
      expect(no.pregunta).toBe(si.pregunta);
    }
  });

  it("un predicado desconocido usa el texto genérico, nunca lo que venga en la petición", () => {
    expect(preguntaDe("<b>lo que sea</b>")).toBe(PREGUNTA_GENERICA);
    expect(preguntaDe("constructor")).toBe(PREGUNTA_GENERICA);
    expect(preguntaDe("otro")).toBe(PREGUNTA_GENERICA);
  });

  it("fecha en hora de Querétaro", () => {
    expect(fechaLegible("2026-11-27T10:42:00-06:00")).toBe("27 nov 2026, 10:42");
    expect(fechaLegible("2026-01-05T16:07:00Z")).toBe("5 ene 2026, 10:07");
  });

  it("máscara de CURP y referencia de 8 caracteres", async () => {
    expect(curpVisible("XXAA050312HQTXXXA1")).toBe("XX····A1");
    expect(curpVisible("xxaa050312hqtxxxa1")).not.toMatch(/050312/);
    const [bloqueo] = await todos();
    for (const c of bloqueo) expect(c.referencia).toMatch(/^[0-9A-F]{8}$/);
    expect(referenciaLegible("4F2A9C1B")).toBe("4F2A 9C1B");
  });

  it("valida el formato de CURP", () => {
    expect(curpValida("XXAA050312HQTXXXA1")).toBe(true);
    expect(curpValida("xxaa 050312 hqtxxxa1")).toBe(true);
    expect(curpValida("XXAA05031")).toBe(false);
  });

  it("ordena sin mutar", async () => {
    const [bloqueo] = await todos();
    const al = [...bloqueo].reverse();
    const copia = [...al];
    expect(ordenarConsultas(al)).toEqual(bloqueo);
    expect(al).toEqual(copia);
  });

  it("no inventa contactos", () => {
    for (const c of Object.values(CONTACTOS)) {
      expect(c.contacto).toBeNull();
      expect(c.plazo).toBeNull();
    }
  });
});

describe("privacidad y lenguaje del portal", () => {
  const raiz = join(__dirname, "..", "..");
  const fuentes = [
    ...readdirSync(join(raiz, "components", "mis-datos")).map((f) => join(raiz, "components", "mis-datos", f)),
    ...readdirSync(join(raiz, "app", "mis-datos")).map((f) => join(raiz, "app", "mis-datos", f)),
    ...readdirSync(__dirname).filter((f) => !f.endsWith(".test.ts")).map((f) => join(__dirname, f)),
  ].filter((f) => /\.tsx?$/.test(f));

  it("el portal no usa almacenamiento ni la URL para la CURP", () => {
    expect(fuentes.length).toBeGreaterThan(6);
    for (const f of fuentes) {
      const s = readFileSync(f, "utf8");
      expect(s, f).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie|router\.(push|replace)/);
    }
  });

  it("solo historial.ts escribe en el historial (con escribirEstado: el nombre del paso, nada más)", () => {
    for (const f of fuentes) {
      if (f.endsWith("historial.ts") || f.endsWith(".test.ts")) continue;
      const s = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      expect(s, f).not.toMatch(/pushState|replaceState/);
    }
  });

  it("los textos visibles no tienen jerga", async () => {
    const visibles = [...Object.values(T), ...(await todos()).flat().flatMap((c) => [fraseTexto(c), c.fundamento ?? "", desenlaceTexto(c).detalle])].join(" ");
    expect(visibles).not.toMatch(/\b(hash|JWS|nodo|pol[ií]tica|purpose|tx_id|ISO|seud[oó]nimo)\b/i);
  });
});
