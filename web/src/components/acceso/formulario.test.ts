/**
 * Flujo del CAPTCHA en /acceso (issue 91), sin DOM: el reductor del formulario y el servicio
 * simulado con su CAPTCHA, más el mapeo de los 400 del nodo.
 */
import { pbkdf2, solveChallenge } from "altcha/lib";
import { describe, expect, it } from "vitest";
import { ArcoApiError } from "@/lib/arco/client";
import { crearSimuladorCaptcha } from "@/lib/arco/captcha-simulado";
import { INICIAL, reducer } from "./formulario";
import { AuthError, createSimulacion, errorDeHub } from "./servicio";

const captcha = { id: "d1", respuesta: "eyJjaGFsbGVuZ2UiOnt9fQ==", kind: "altcha" as const, vence: Date.now() + 120_000 };
const credenciales = (s = INICIAL) =>
  [
    { type: "set", campo: "usuario", valor: "sejuve_op01" },
    { type: "set", campo: "contrasena", valor: "secreta" },
    { type: "captcha", valor: { ...captcha, respuesta: "" } },
    { type: "captcha", valor: captcha },
  ].reduce((acc, a) => reducer(acc, a as Parameters<typeof reducer>[1]), s);

describe("formulario de acceso con CAPTCHA", () => {
  it("el aviso de sin conexión se va cuando llega un desafío nuevo (la conexión volvió)", () => {
    let s = reducer(credenciales(), { type: "fallo", error: "SIN_CONEXION" });
    expect(s.error).toBe("SIN_CONEXION");
    s = reducer(s, { type: "captcha", valor: null });
    expect(s.error).toBe("SIN_CONEXION");
    s = reducer(s, { type: "captcha", valor: { ...captcha, id: "d2", respuesta: "" } });
    expect(s.error).toBeNull();
    const otro = reducer(reducer(credenciales(), { type: "fallo", error: "CREDENCIALES" }), { type: "captcha", valor: { ...captcha, id: "d3", respuesta: "" } });
    expect(otro.error).toBe("CREDENCIALES"); // los demás avisos se quedan
  });

  it("el CAPTCHA resuelto en el paso 1 se conserva en el paso del código (no se pide dos veces)", () => {
    const s = reducer(credenciales(), { type: "paso", paso: "codigo" });
    expect(s.paso).toBe("codigo");
    expect(s.captcha).toEqual(captcha);
  });

  it("login fallido: regresa al paso 1 con desafío nuevo y conserva el usuario", () => {
    let s = reducer(credenciales(), { type: "paso", paso: "codigo" });
    s = reducer(s, { type: "set", campo: "codigo", valor: "111111" });
    s = reducer(s, { type: "enviar" });
    s = reducer(s, { type: "fallo", error: "CREDENCIALES" });
    expect(s).toMatchObject({ paso: "credenciales", usuario: "sejuve_op01", captcha: null, error: "CREDENCIALES", codigo: "", enfocarCaptcha: true });
  });

  it("CAPTCHA rechazado o vencido en el paso del código: paso 1 sin perder nada de lo escrito", () => {
    let s = reducer(credenciales(), { type: "paso", paso: "codigo" });
    s = reducer(s, { type: "set", campo: "codigo", valor: "135790" });
    s = reducer(s, { type: "captchaFallo", fallo: "CAPTCHA_EXPIRED" });
    expect(s).toMatchObject({ paso: "credenciales", usuario: "sejuve_op01", contrasena: "secreta", codigo: "135790", captcha: null, captchaFallo: "CAPTCHA_EXPIRED", error: null });
    // al llegar el nuevo, el error sigue a la vista hasta que la persona escriba
    s = reducer(s, { type: "captcha", valor: { ...captcha, id: "d2", respuesta: "" } });
    expect(s.captchaFallo).toBe("CAPTCHA_EXPIRED");
    s = reducer(s, { type: "captcha", valor: { ...captcha, id: "d2", respuesta: "A" } });
    expect(s.captchaFallo).toBeNull();
    // de vuelta al paso 2, el código escrito sigue ahí
    expect(reducer(s, { type: "paso", paso: "codigo" }).codigo).toBe("135790");
  });

  it("el tipo del CAPTCHA es ALTCHA y se conserva al perder el desafío", () => {
    const s = reducer(INICIAL, { type: "captcha", valor: captcha });
    expect(reducer(s, { type: "captcha", valor: null }).captchaTipo).toBe("altcha");
  });
});

describe("servicio simulado con CAPTCHA", () => {
  const ok = { usuario: "sejuve_op01", contrasena: "verificar-sin-copiar", codigo: "135790" };

  /** Lo que hace `<altcha-widget>` al marcar la casilla. */
  async function resolver(sim: ReturnType<typeof crearSimuladorCaptcha>) {
    const d = await sim.pedir("login");
    const solution = await solveChallenge({ challenge: d.challenge, deriveKey: pbkdf2.deriveKey });
    return { id: d.challenge_id, respuesta: btoa(JSON.stringify({ challenge: d.challenge, solution })) };
  }

  it("exige el CAPTCHA, lo gasta en cada intento y no cuenta el fallo de CAPTCHA como intento de contraseña", async () => {
    const sim = crearSimuladorCaptcha({ costo: 50 });
    const s = createSimulacion({ latenciaMs: 0, captcha: sim });
    expect(s.captcha?.modo).toBe("simulado");
    const motivo = (p: Promise<unknown>) => p.then(() => "OK", (e: AuthError) => (e.code === "CAPTCHA" ? e.captcha : e.code));

    expect(await motivo(s.login(ok))).toBe("CAPTCHA_REQUIRED");
    // 6 CAPTCHA malos seguidos no bloquean la cuenta (no se evaluaron las credenciales)
    for (let i = 0; i < 6; i++) {
      const d = await sim.pedir("login");
      expect(await motivo(s.login({ ...ok, captcha: { id: d.challenge_id, respuesta: "e30=" } }))).toBe("CAPTCHA_INVALID");
    }
    const bueno = await resolver(sim);
    expect(await motivo(s.login({ ...ok, captcha: bueno }))).toBe("OK");
    // reutilizar el mismo desafío
    expect(await motivo(s.login({ ...ok, captcha: bueno }))).toBe("CAPTCHA_USED");
    // un desafío del rastreador no sirve para el login
    const ajeno = await sim.pedir("tracker");
    const resuelto = btoa(JSON.stringify({ challenge: ajeno.challenge, solution: await solveChallenge({ challenge: ajeno.challenge, deriveKey: pbkdf2.deriveKey }) }));
    expect(await motivo(s.login({ ...ok, captcha: { id: ajeno.challenge_id, respuesta: resuelto } }))).toBe("CAPTCHA_USED");
  });

  it("con el hub: los 400 del CAPTCHA llegan como AuthError CAPTCHA con su código", () => {
    for (const c of ["CAPTCHA_REQUIRED", "CAPTCHA_INVALID", "CAPTCHA_EXPIRED", "CAPTCHA_USED"] as const) {
      const e = errorDeHub(new ArcoApiError("http", "x", { status: 400, rejection: { detail: c } }));
      expect(e.code).toBe("CAPTCHA");
      expect(e.captcha).toBe(c);
    }
    expect(errorDeHub(new ArcoApiError("http", "x", { status: 400, rejection: { detail: "OTRO" } })).code).toBe("GENERICO");
  });
});
