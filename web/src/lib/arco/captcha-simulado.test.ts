import { describe, expect, it } from "vitest";
import { CaptchaError } from "./captcha";
import { ALFABETO, crearSimuladorCaptcha, dibujar, respuestaAleatoria } from "./captcha-simulado";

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
  it("dibuja trazos, sin <text> ni la respuesta en el marcado", () => {
    const r = semilla();
    const texto = respuestaAleatoria(r);
    expect(texto).toMatch(new RegExp(`^[${ALFABETO}]{5}$`));
    const svg = dibujar(texto, r);
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).not.toMatch(/<text|<script|<foreignObject|href=/i);
    expect(svg).not.toContain(texto);
    expect(ALFABETO).not.toMatch(/[0O1IL2Z5S8B6G]/);
  });

  it("imagen: data URI SVG, vence en 120 s; respuesta correcta sin distinguir mayúsculas", async () => {
    let t = 0;
    const azar = semilla(3);
    const sim = crearSimuladorCaptcha({ now: () => t, azar });
    const espejo = semilla(3);
    for (let i = 0; i < 24; i++) espejo(); // el id usa 24 números antes de la respuesta
    const esperado = respuestaAleatoria(espejo);
    const d = await sim.pedir("login", "imagen");
    expect(d.image?.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(svgDe(d.image!)).not.toContain(esperado);
    expect(d.expires_in).toBe(120);
    expect(d.prompt).toBe("Escribe los 5 caracteres");
    expect(sim.comprobar(d.challenge_id, esperado.toLowerCase(), "login")).toBeNull();
  });

  it("un solo uso: incorrecto lo gasta, reusar da CAPTCHA_USED", async () => {
    const sim = crearSimuladorCaptcha();
    const d = await sim.pedir("login", "imagen");
    expect(sim.comprobar(d.challenge_id, "ZZZZZ", "login")).toBe("CAPTCHA_INVALID");
    expect(sim.comprobar(d.challenge_id, "ZZZZZ", "login")).toBe("CAPTCHA_USED");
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
    await expect(sim.verificar(d.challenge_id, "ZZZZZ", "tracker")).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "CAPTCHA_INVALID");
    await expect(sim.verificar(d.challenge_id, "ZZZZZ", "tracker")).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "CAPTCHA_USED");
  });
});
