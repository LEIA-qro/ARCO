import { describe, expect, it } from "vitest";
import { destino } from "@/lib/permisos/derivar";
import { rutaCambioRol } from "./navegacion";
import { sesionDemo } from "./sesion";

describe("cambiar de rol entre superficies (#74)", () => {
  it("en demo, desde el panel, /mis-datos/ y /auditoria/ lleva al selector con el rol actual", () => {
    expect(rutaCambioRol(sesionDemo("operador", null))).toBe("/acceso/?demo=operador");
    expect(rutaCambioRol(sesionDemo("ciudadano", null))).toBe("/acceso/?demo=ciudadano");
    expect(rutaCambioRol(sesionDemo("auditor", null))).toBe("/acceso/?demo=auditor");
  });

  it("sin sesión (portal público) o con sesión real no hay cambio de rol", () => {
    expect(rutaCambioRol(null)).toBeNull();
    expect(rutaCambioRol({ ...sesionDemo("dpo", "sejuve"), origen: "backend" })).toBeNull();
  });

  it("cada rol aterriza en su superficie al entrar", () => {
    expect(destino("ciudadano", null, "demo")).toBe("/mis-datos");
    expect(destino("auditor", null, "demo")).toBe("/auditoria");
    expect(destino("operador", null, "demo")).toBe("/panel/verificar");
    // un volver ajeno no cruza superficies
    expect(destino("ciudadano", "/panel/bitacora", "demo")).toBe("/mis-datos");
  });
});
