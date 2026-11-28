import { describe, expect, it } from "vitest";
import type { LoginResponse } from "@/lib/arco/client";
import { ROL_DEL_BACKEND, dependenciaDeOfficerRef, desdeLogin, sesionDeRevision, sesionDemo } from "./sesion";

const login = (role: LoginResponse["role"], officer_ref = "sejuve:op:3f9a1c7e5b2d"): LoginResponse => ({
  access_token: "t",
  token_type: "bearer",
  expires_in: 1800,
  officer_ref,
  role,
  purpose_codes: role === "operador_tramite" ? ["SEJUVE-JUVENTUDES-2026"] : [],
  demo_label: null,
});

describe("sesión desde el login del backend", () => {
  it("mapea los 4 roles del backend", () => {
    expect(ROL_DEL_BACKEND).toEqual({ operador_tramite: "operador", supervisor_area: "supervisor", dpo: "dpo", admin_nodo: "admin" });
    for (const [b, r] of Object.entries(ROL_DEL_BACKEND)) expect(desdeLogin(login(b as LoginResponse["role"]), 0).rol).toBe(r);
  });

  it("token, propósitos y vencimiento (expires_in en segundos)", () => {
    const s = desdeLogin(login("operador_tramite"), 1_000);
    expect(s).toMatchObject({ origen: "backend", token: "t", expira: 1_000 + 1_800_000, purpose_codes: ["SEJUVE-JUVENTUDES-2026"], officer_ref: "sejuve:op:3f9a1c7e5b2d" });
  });

  it("la dependencia sale del prefijo de officer_ref", () => {
    expect(dependenciaDeOfficerRef("registro_civil:op:ab12")).toBe("registro_civil");
    expect(dependenciaDeOfficerRef("sejuve:op:ab12")).toBe("sejuve");
    expect(dependenciaDeOfficerRef("otro:op:ab12")).toBeNull();
    expect(desdeLogin(login("dpo", "cea:op:x"), 0).dependencia).toBe("cea");
    // sin prefijo legible: el proxy solo llega a SEJUVE
    expect(desdeLogin(login("dpo", "x"), 0).dependencia).toBe("sejuve");
  });

  it("un rol desconocido es un error", () => {
    expect(() => desdeLogin({ ...login("dpo"), role: "root" as LoginResponse["role"] }, 0)).toThrow();
  });
});

describe("sesión demo y revisión por URL", () => {
  it("?rol= crea una sesión demo", () => {
    const s = sesionDeRevision("?rol=dpo&dep=registro_civil", "mock");
    expect(s).toMatchObject({ rol: "dpo", dependencia: "registro_civil", origen: "demo", token: null });
  });

  it("?demo=0 deja la misma sesión sin modo demo", () => {
    expect(sesionDeRevision("?rol=dpo&demo=0", "mock")).toMatchObject({ rol: "dpo", origen: "backend", etiquetaDemo: null });
  });

  it("con hub no hay sesión por URL, y un rol inválido tampoco", () => {
    expect(sesionDeRevision("?rol=dpo", "hub")).toBeNull();
    expect(sesionDeRevision("?rol=root", "mock")).toBeNull();
  });

  it("dependencia según el rol", () => {
    expect(sesionDemo("operador", "cea").dependencia).toBe("sejuve");
    expect(sesionDemo("admin", "finanzas").dependencia).toBe("finanzas");
    expect(sesionDemo("ciberseguridad", "cea").dependencia).toBeNull();
    expect(sesionDemo("firmante", null, "dpo_cea")).toMatchObject({ dependencia: null, firmante: "dpo_cea" });
    expect(sesionDemo("operador", null).purpose_codes).toEqual(["SEJUVE-JUVENTUDES-2026"]);
    expect(sesionDemo("ciudadano", null).officer_ref).toBeNull();
  });
});
