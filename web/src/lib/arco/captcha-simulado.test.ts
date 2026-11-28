import { describe, expect, it } from "vitest";
import { CaptchaError } from "./captcha";
import { ACIERTOS, CATEGORIAS, FIGURAS, crearSimuladorCaptcha, dibujarCasilla, nuevoReto } from "./captcha-simulado";

/** azar determinista para leer la respuesta desde la prueba */
function semilla(n = 7) {
  let s = n;
  return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}

/** el SVG dentro del data URI */
function svgDe(uri: string) {
  return atob(uri.replace("data:image/svg+xml;base64,", ""));
}

describe("CAPTCHA simulado (no es un control de seguridad)", () => {
  it("cada casilla es un SVG sin texto, scripts ni referencias, y no nombra lo que muestra", () => {
    const r = semilla();
    for (const c of CATEGORIAS) {
      const svg = dibujarCasilla(c, r);
      expect(svg.startsWith("<svg")).toBe(true);
      expect(svg).not.toMatch(/<text|<script|<foreignObject|href=|<image|url\((?!#[fg]\))/i);
      expect(svg).not.toContain(c);
      expect(svg).not.toMatch(/NaN|undefined/);
      expect(dibujarCasilla(c, r)).not.toBe(svg); // la misma figura nunca sale igual
    }
    expect(CATEGORIAS).toHaveLength(8);
    for (const f of Object.values(FIGURAS)) expect(f.nombre).toMatch(/^una? \S+$/);
  });

  it("reto: 2 a 4 casillas correctas de 9, y solo esas muestran lo que se pide", () => {
    const r = semilla(11);
    const tamanos = new Set<number>();
    for (let i = 0; i < 300; i++) {
      const reto = nuevoReto(r);
      const correctas = reto.respuesta.split(",").map(Number);
      expect(reto.casillas).toHaveLength(9);
      expect(reto.casillas.flatMap((c, k) => (c === reto.objetivo ? [k] : []))).toEqual(correctas);
      tamanos.add(correctas.length);
    }
    expect([...tamanos].sort()).toEqual([...ACIERTOS]);
  });

  it("imagen: 9 data URI SVG, vence en 120 s; pasa el conjunto exacto en cualquier orden", async () => {
    const t = 0;
    const sim = crearSimuladorCaptcha({ now: () => t, azar: semilla(3) });
    const espejo = semilla(3);
    for (let i = 0; i < 24; i++) espejo(); // el id usa 24 números antes del reto
    const esperado = nuevoReto(espejo);
    const d = await sim.pedir("login", "imagen");
    expect(d.images).toHaveLength(9);
    expect(new Set(d.images).size).toBe(9);
    for (const uri of d.images!) expect(svgDe(uri).startsWith("<svg")).toBe(true);
    expect(d.image).toBeNull();
    expect(d.expires_in).toBe(120);
    expect(d.target).toBe(FIGURAS[esperado.objetivo].nombre);
    expect(d.prompt).toBe(`Selecciona todas las imágenes con ${d.target}`);
    expect(JSON.stringify({ ...d, images: null })).not.toContain(esperado.respuesta);
    expect(sim.comprobar(d.challenge_id, ` ${esperado.respuesta.split(",").reverse().join(" , ")} `, "login")).toBeNull();
  });

  it("tolerancia cero: falta una, sobra una o basura → CAPTCHA_INVALID", async () => {
    for (const mal of [(r: string[]) => r.slice(1), (r: string[]) => [...r, [..."012345678"].find((x) => !r.includes(x))!], (r: string[]) => [...r, r[0]], () => ["x"], (r: string[]) => [...r, "9"]]) {
      const sim = crearSimuladorCaptcha({ azar: semilla(5) });
      const espejo = semilla(5);
      for (let i = 0; i < 24; i++) espejo();
      const bien = nuevoReto(espejo).respuesta.split(",");
      const d = await sim.pedir("login", "imagen");
      expect(sim.comprobar(d.challenge_id, mal(bien).join(","), "login")).toBe("CAPTCHA_INVALID");
    }
  });

  it("un solo uso: incorrecto lo gasta, reusar da CAPTCHA_USED", async () => {
    const sim = crearSimuladorCaptcha();
    const d = await sim.pedir("login", "imagen");
    expect(sim.comprobar(d.challenge_id, "0,1,2,3,4,5,6,7,8", "login")).toBe("CAPTCHA_INVALID");
    expect(sim.comprobar(d.challenge_id, "0,1,2,3,4,5,6,7,8", "login")).toBe("CAPTCHA_USED");
    expect(sim.comprobar("desconocido", "x", "login")).toBe("CAPTCHA_USED");
    expect(sim.comprobar(null, null, "login")).toBe("CAPTCHA_REQUIRED");
  });

  it("vencido y propósito cruzado", async () => {
    let t = 0;
    const sim = crearSimuladorCaptcha({ now: () => t });
    const d = await sim.pedir("login", "texto");
    t = 120_000;
    expect(sim.comprobar(d.challenge_id, "1", "login")).toBe("CAPTCHA_EXPIRED");
    t = 0;
    const d2 = await sim.pedir("tracker", "texto");
    expect(sim.comprobar(d2.challenge_id, "1", "login")).toBe("CAPTCHA_INVALID");
  });

  it("texto: pregunta de aritmética en palabras; acepta la cifra o la palabra", async () => {
    const sim = crearSimuladorCaptcha();
    for (let i = 0; i < 20; i++) {
      const d = await sim.pedir("tracker", "texto");
      expect(d.image).toBeNull();
      expect(d.images).toBeNull();
      const m = d.prompt.match(/^¿Cuánto es (\S+) (más|menos) (\S+)\?$/);
      expect(m).not.toBeNull();
      const n = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
      const [a, b] = [n.indexOf(m![1]), n.indexOf(m![3])];
      const res = m![2] === "más" ? a + b : a - b;
      expect(res).toBeGreaterThanOrEqual(0);
      expect(sim.comprobar(d.challenge_id, ` ${res} `, "tracker")).toBeNull();
    }
    const d = await sim.pedir("tracker", "texto");
    const [, a, op, b] = d.prompt.match(/^¿Cuánto es (\S+) (más|menos) (\S+)\?$/)!;
    const n = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho"];
    const res = op === "más" ? n.indexOf(a) + n.indexOf(b) : n.indexOf(a) - n.indexOf(b);
    expect(sim.comprobar(d.challenge_id, n[res].toUpperCase(), "tracker")).toBeNull();
  });

  it("verificar da un pase y gasta el desafío; si falla lanza CaptchaError", async () => {
    const sim = crearSimuladorCaptcha();
    const d = await sim.pedir("tracker", "imagen");
    await expect(sim.verificar(d.challenge_id, "0,1,2,3,4,5,6,7,8", "tracker")).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "CAPTCHA_INVALID");
    await expect(sim.verificar(d.challenge_id, "0,1,2,3,4,5,6,7,8", "tracker")).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "CAPTCHA_USED");
  });
});
