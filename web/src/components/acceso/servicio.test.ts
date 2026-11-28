import { describe, expect, it } from "vitest";
import { destino } from "./roles";
import { authErrorCode, createSimAcceso } from "./servicio";

const ok = { usuario: "sejuve.op01", contrasena: "verificar-sin-copiar", codigo: "135790" };
const code = (p: Promise<unknown>) => p.then(() => "OK", authErrorCode);

describe("simulación de acceso", () => {
  it("entra con usuario, contraseña y código correctos", async () => {
    const s = createSimAcceso({ latenciaMs: 0 });
    await expect(s.login(ok)).resolves.toMatchObject({ rol: "operador", aterrizaje: "/panel/verificar" });
  });

  it("contraseña mala y código malo responden igual (una petición)", async () => {
    const s = createSimAcceso({ latenciaMs: 0 });
    expect(await code(s.login({ ...ok, contrasena: "x" }))).toBe("CREDENCIALES");
    expect(await code(s.login({ ...ok, codigo: "111111" }))).toBe("CREDENCIALES");
  });

  it("bloquea al quinto intento, exista o no el usuario, y no deja entrar mientras dura", async () => {
    let t = 0;
    for (const usuario of ["sejuve.op01", "nadie.existe"]) {
      const s = createSimAcceso({ latenciaMs: 0, now: () => t });
      const r = [];
      for (let i = 0; i < 5; i++) r.push(await code(s.login({ ...ok, usuario, contrasena: "x" })));
      expect(r).toEqual(["CREDENCIALES", "CREDENCIALES", "CREDENCIALES", "CREDENCIALES", "BLOQUEADO"]);
      expect(await code(s.login({ ...ok, usuario }))).toBe("BLOQUEADO");
      t += 5 * 60_000 + 1;
      if (usuario === "sejuve.op01") expect(await code(s.login(ok))).toBe("OK");
    }
  });

  it("variante de dos peticiones distingue el código", async () => {
    const s = createSimAcceso({ latenciaMs: 0, validacion: "dos" });
    expect(await code(s.loginPaso1({ usuario: "sejuve.op01", contrasena: "x" }))).toBe("CREDENCIALES");
    const { desafio } = await s.loginPaso1({ usuario: "rc.admin", contrasena: ok.contrasena });
    expect(await code(s.loginPaso2({ desafio, codigo: "111111" }))).toBe("CODIGO");
    await expect(s.loginPaso2({ desafio, codigo: ok.codigo })).resolves.toMatchObject({ rol: "admin", aterrizaje: "/panel/nodo" });
  });

  it("sin conexión, error genérico y demo apagado", async () => {
    expect(await code(createSimAcceso({ latenciaMs: 0, hubCaido: true }).login(ok))).toBe("SIN_CONEXION");
    expect(await code(createSimAcceso({ latenciaMs: 0 }).login({ ...ok, codigo: "000000" }))).toBe("SIN_CONEXION");
    expect(await code(createSimAcceso({ latenciaMs: 0 }).login({ ...ok, codigo: "999999" }))).toBe("GENERICO");
    expect(await code(createSimAcceso({ latenciaMs: 0, demo: false }).demo("dpo"))).toBe("DEMO_NO_DISPONIBLE");
    await expect(createSimAcceso({ latenciaMs: 0 }).demo("supervisor")).resolves.toMatchObject({ aterrizaje: "/panel/equipo", demo: true });
  });

  it("volver solo acepta rutas del panel que el rol puede ver", () => {
    expect(destino("dpo", "/panel/evidencia")).toBe("/panel/evidencia");
    expect(destino("operador", "/panel/evidencia")).toBe("/panel/verificar");
    expect(destino("operador", "//evil.com/panel/x")).toBe("/panel/verificar");
    expect(destino("admin", "/panel/nodo/incidentes/")).toBe("/panel/nodo/incidentes");
    expect(destino("admin", "https://x.y")).toBe("/panel/nodo");
  });
});
