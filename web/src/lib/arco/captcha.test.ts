import { describe, expect, it } from "vitest";
import { CaptchaError, captchaListo, crearFuenteServidor, falloCaptcha, pedirDesafio, verificar } from "./captcha";
import { ArcoApiError, login } from "./client";

function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit; body: unknown }[] = [];
  const f = (async (url: string, init: RequestInit) => {
    calls.push({ url, init, body: init.body ? JSON.parse(String(init.body)) : undefined });
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { f, calls };
}
const DESAFIO = {
  challenge_id: "abc",
  kind: "altcha",
  challenge: { parameters: { algorithm: "PBKDF2/SHA-256", nonce: "n", salt: "s", cost: 20000, keyLength: 32, keyPrefix: "00", data: { purpose: "login" } }, signature: "f1" },
  expires_in: 120,
};
const CARGA = "eyJjaGFsbGVuZ2UiOnt9LCJzb2x1dGlvbiI6e319"; // base64 de lo que manda <altcha-widget>

describe("cliente del CAPTCHA", () => {
  it("pedirDesafio: POST al proxy con {purpose, kind: altcha} y sin Authorization", async () => {
    const { f, calls } = fakeFetch(200, DESAFIO);
    await expect(pedirDesafio("login", { fetch: f })).resolves.toEqual(DESAFIO);
    expect(calls[0].url).toBe("/api/officer/captcha/challenge");
    expect(calls[0].init.method).toBe("POST");
    expect(calls[0].body).toEqual({ purpose: "login", kind: "altcha" });
    expect((calls[0].init.headers as Record<string, string>).authorization).toBeUndefined();
    await pedirDesafio("tracker", { fetch: f });
    expect(calls[1].body).toEqual({ purpose: "tracker", kind: "altcha" });
  });

  it("verificar: solo challenge_id, answer y purpose", async () => {
    const { f, calls } = fakeFetch(200, { pass: "p1", expires_in: 120 });
    await expect(verificar("abc", CARGA, "tracker", { fetch: f })).resolves.toEqual({ pass: "p1", expires_in: 120 });
    expect(calls[0].url).toBe("/api/officer/captcha/verify");
    expect(calls[0].body).toEqual({ challenge_id: "abc", answer: CARGA, purpose: "tracker" });
  });

  it("login con captcha agrega captcha_id y captcha_answer; sin captcha, el cuerpo de siempre", async () => {
    const { f, calls } = fakeFetch(200, { access_token: "t" });
    await login({ username: "sejuve_op01", password: "x", totp: "123456", captcha: { id: "abc", respuesta: CARGA } }, { fetch: f });
    expect(calls[0].url).toBe("/api/officer/auth/login");
    expect(calls[0].body).toEqual({ username: "sejuve_op01", password: "x", totp: "123456", captcha_id: "abc", captcha_answer: CARGA });
    await login({ username: "sejuve_op01", password: "x", totp: "123456" }, { fetch: f });
    expect(calls[1].body).toEqual({ username: "sejuve_op01", password: "x", totp: "123456" });
  });

  it("traduce los errores: 400 con código, 429, red", async () => {
    for (const c of ["CAPTCHA_REQUIRED", "CAPTCHA_INVALID", "CAPTCHA_EXPIRED", "CAPTCHA_USED"]) {
      expect(falloCaptcha(new ArcoApiError("http", "x", { status: 400, rejection: { detail: c } }))).toBe(c);
    }
    expect(falloCaptcha(new ArcoApiError("http", "x", { status: 429, rejection: { detail: "RATE_LIMIT" } }))).toBe("RATE_LIMIT");
    expect(falloCaptcha(new ArcoApiError("red", "x"))).toBe("SIN_CONEXION");
    expect(falloCaptcha(new ArcoApiError("http", "x", { status: 422, rejection: { detail: [] } }))).toBe("GENERICO");
    expect(falloCaptcha(new Error("x"))).toBe("GENERICO");
  });

  it("la fuente del servidor lanza CaptchaError con el código", async () => {
    const { f } = fakeFetch(400, { detail: "CAPTCHA_EXPIRED" });
    const fuente = crearFuenteServidor({ fetch: f });
    expect(fuente.modo).toBe("servidor");
    await expect(fuente.verificar("abc", "x", "tracker")).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "CAPTCHA_EXPIRED");
    const lleno = fakeFetch(429, { detail: "RATE_LIMIT" });
    await expect(crearFuenteServidor({ fetch: lleno.f }).pedir("login")).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "RATE_LIMIT");
  });

  it("captchaListo: hay respuesta y no venció", () => {
    const c = { id: "a", respuesta: " x ", kind: "altcha" as const, vence: 1000 };
    expect(captchaListo(c, 999)).toBe(true);
    expect(captchaListo(c, 1000)).toBe(false);
    expect(captchaListo({ ...c, respuesta: "  " }, 0)).toBe(false);
    expect(captchaListo(null)).toBe(false);
  });
});
