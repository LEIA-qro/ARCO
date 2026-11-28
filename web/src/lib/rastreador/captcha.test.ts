/**
 * /mis-datos con CAPTCHA (issue 91): la CURP y el folio nunca viajan en una petición del CAPTCHA, y
 * el pase de un solo uso no se guarda en ningún almacenamiento.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { CaptchaError, crearFuenteServidor } from "../arco/captcha";
import { consultarConCaptcha } from "./captcha";
import { EJEMPLOS } from "./simulado";

const id = { curp: EJEMPLOS.conConsultas.curp, folio: EJEMPLOS.conConsultas.folio };
const resuelto = { id: "d1", respuesta: " eyJjYXJnYSI6MX0= ", kind: "altcha" as const, vence: Date.now() + 60_000 };

function hub(status: number, body: unknown) {
  const pedidas: { url: string; cuerpo: string; headers: unknown }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    pedidas.push({ url, cuerpo: String(init.body ?? ""), headers: init.headers });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { fuente: crearFuenteServidor({ fetch: f }), pedidas };
}

function almacenEspia() {
  const escrituras: string[] = [];
  const s = { setItem: (k: string) => void escrituras.push(k), getItem: () => null, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 };
  return { s, escrituras };
}

afterEach(() => vi.unstubAllGlobals());

describe("identificación ciudadana con CAPTCHA", () => {
  it("verify lleva solo el desafío; ni la CURP ni el folio van en la petición, la URL o las cabeceras", async () => {
    const { fuente, pedidas } = hub(200, { pass: "pase-unico", expires_in: 120 });
    const buscar = vi.fn(async () => []);
    await consultarConCaptcha({ fuente, buscar }, id, resuelto);
    expect(pedidas).toHaveLength(1);
    expect(pedidas[0].url).toBe("/api/officer/captcha/verify");
    expect(JSON.parse(pedidas[0].cuerpo)).toEqual({ challenge_id: "d1", answer: "eyJjYXJnYSI6MX0=", purpose: "tracker" });
    const todo = JSON.stringify(pedidas);
    expect(todo).not.toContain(id.curp);
    expect(todo).not.toContain(id.folio);
    expect(buscar).toHaveBeenCalledWith(id, { pase: "pase-unico" });
  });

  it("el pase no se persiste en ningún almacenamiento del navegador", async () => {
    const local = almacenEspia();
    const sesion = almacenEspia();
    vi.stubGlobal("localStorage", local.s);
    vi.stubGlobal("sessionStorage", sesion.s);
    const { fuente } = hub(200, { pass: "pase-unico", expires_in: 120 });
    await consultarConCaptcha({ fuente, buscar: async () => [] }, id, resuelto);
    expect(local.escrituras).toEqual([]);
    expect(sesion.escrituras).toEqual([]);
  });

  it("si el CAPTCHA falla no se consulta", async () => {
    const { fuente } = hub(400, { detail: "CAPTCHA_INVALID" });
    const buscar = vi.fn(async () => []);
    await expect(consultarConCaptcha({ fuente, buscar }, id, resuelto)).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "CAPTCHA_INVALID");
    expect(buscar).not.toHaveBeenCalled();
  });
});
