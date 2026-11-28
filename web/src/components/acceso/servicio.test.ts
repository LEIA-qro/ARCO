import { describe, expect, it } from "vitest";
import { ArcoApiError } from "@/lib/arco/client";
import { elegirDemo } from "./eleccion-demo";
import { authErrorCode, createHubAcceso, createSimulacion, errorDeHub } from "./servicio";

const ok = { usuario: "sejuve_op01", contrasena: "verificar-sin-copiar", codigo: "135790" };
const code = (p: Promise<unknown>) => p.then(() => "OK", authErrorCode);

describe("simulación de acceso", () => {
  it("entra con usuario, contraseña y código correctos; usuarios con guion bajo", async () => {
    const s = createSimulacion({ latenciaMs: 0, captcha: false });
    await expect(s.login(ok)).resolves.toMatchObject({ rol: "operador", dependencia: "sejuve", origen: "backend", token: null });
    await expect(s.login({ ...ok, usuario: "rc_admin" })).resolves.toMatchObject({ rol: "admin", dependencia: "registro_civil" });
    expect(await code(s.login({ ...ok, usuario: "sejuve.op01" }))).toBe("CREDENCIALES");
  });

  it("contraseña mala y código malo responden igual", async () => {
    const s = createSimulacion({ latenciaMs: 0, captcha: false });
    expect(await code(s.login({ ...ok, contrasena: "x" }))).toBe("CREDENCIALES");
    expect(await code(s.login({ ...ok, codigo: "111111" }))).toBe("CREDENCIALES");
  });

  it("bloquea al quinto intento, exista o no el usuario, y no deja entrar mientras dura", async () => {
    let t = 0;
    for (const usuario of ["sejuve_op01", "nadie_existe"]) {
      const s = createSimulacion({ latenciaMs: 0, captcha: false, now: () => t });
      const r = [];
      for (let i = 0; i < 5; i++) r.push(await code(s.login({ ...ok, usuario, contrasena: "x" })));
      expect(r).toEqual(["CREDENCIALES", "CREDENCIALES", "CREDENCIALES", "CREDENCIALES", "BLOQUEADO"]);
      expect(await code(s.login({ ...ok, usuario }))).toBe("BLOQUEADO");
      t += 5 * 60_000 + 1;
      if (usuario === "sejuve_op01") expect(await code(s.login(ok))).toBe("OK");
    }
  });

  it("sin conexión, error genérico y demo apagado", async () => {
    expect(await code(createSimulacion({ latenciaMs: 0, captcha: false, hubCaido: true }).login(ok))).toBe("SIN_CONEXION");
    expect(await code(createSimulacion({ latenciaMs: 0, captcha: false }).login({ ...ok, codigo: "000000" }))).toBe("SIN_CONEXION");
    expect(await code(createSimulacion({ latenciaMs: 0, captcha: false }).login({ ...ok, codigo: "999999" }))).toBe("GENERICO");
    expect(await code(createSimulacion({ latenciaMs: 0, captcha: false, demo: false }).demo("dpo"))).toBe("DEMO_NO_DISPONIBLE");
  });

  it("demo: los 8 roles, con la dependencia o el firmante elegidos", async () => {
    const s = createSimulacion({ latenciaMs: 0, captcha: false });
    await expect(s.demo("supervisor")).resolves.toMatchObject({ rol: "supervisor", dependencia: "sejuve", origen: "demo" });
    elegirDemo("dpo", { dependencia: "registro_civil" });
    await expect(s.demo("dpo")).resolves.toMatchObject({ dependencia: "registro_civil" });
    await expect(s.demo("firmante", null, "dpo_cea")).resolves.toMatchObject({ firmante: "dpo_cea", dependencia: null });
    await expect(s.demo("auditor")).resolves.toMatchObject({ rol: "auditor", dependencia: null });
  });
});

describe("acceso con el hub", () => {
  const http = (status: number, detail: string, retry: number | null = null) =>
    new ArcoApiError("http", "x", { status, rejection: { detail }, retryAfterS: retry });

  it("traduce los errores del backend", () => {
    expect(errorDeHub(http(401, "LOGIN_FAILED")).code).toBe("CREDENCIALES");
    expect(errorDeHub(http(422, "validación")).code).toBe("CREDENCIALES");
    const b = errorDeHub(http(429, "LOGIN_LOCKED", 300));
    expect([b.code, b.retryAfterS]).toEqual(["BLOQUEADO", 300]);
    expect(errorDeHub(http(502, "UPSTREAM_UNAVAILABLE")).code).toBe("SIN_CONEXION");
    expect(errorDeHub(http(504, "UPSTREAM_TIMEOUT")).code).toBe("SIN_CONEXION");
    expect(errorDeHub(new ArcoApiError("red", "x")).code).toBe("SIN_CONEXION");
    expect(errorDeHub(new Error("x")).code).toBe("GENERICO");
  });

  it("sin modo demo", async () => {
    const s = createHubAcceso();
    await expect(s.config()).resolves.toEqual({ demo: false, validacion: "una" });
    expect(await code(s.demo("dpo"))).toBe("DEMO_NO_DISPONIBLE");
  });

  it("login: una sola petición con username/password/totp y la sesión del backend", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const real = globalThis.fetch;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const body = { access_token: "tok", token_type: "bearer", expires_in: 1800, officer_ref: "sejuve:op:ab", role: "dpo", purpose_codes: [], demo_label: null };
      return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    }) as typeof fetch;
    try {
      const s = await createHubAcceso({ now: () => 0 }).login({ usuario: " sejuve_dpo ", contrasena: "p", codigo: "123456" });
      expect(s).toMatchObject({ rol: "dpo", token: "tok", expira: 1_800_000, origen: "backend", dependencia: "sejuve" });
      expect(calls).toHaveLength(1);
      expect(calls[0].url).toBe("/api/officer/auth/login");
      expect(JSON.parse(String(calls[0].init.body))).toEqual({ username: "sejuve_dpo", password: "p", totp: "123456" });
      expect((calls[0].init.headers as Record<string, string>).authorization).toBeUndefined();
    } finally {
      globalThis.fetch = real;
    }
  });
});
