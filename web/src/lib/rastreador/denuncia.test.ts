import { describe, expect, it } from "vitest";
import { crearPresentarDenuncia } from "./cliente";
import { CONTACTOS } from "./contactos";
import { DESCRIPCION_MAX, aDenuncia, acuseTexto, borradorNuevo, correoValido, nombreAcuse, normalizarTelefono, primerError, telefonoValido, validarDenuncia, type BorradorDenuncia } from "./denuncia";
import { EJEMPLOS, crearSimulado } from "./simulado";
import { ErrorRastreador } from "./tipos";

const listo = (p: Partial<BorradorDenuncia> = {}): BorradorDenuncia => ({
  ...borradorNuevo("abc123"),
  motivo: "no_hice_tramite",
  contacto: "ana@correo.mx",
  declaro: true,
  ...p,
});

async function unaConsulta() {
  const cs = await crearSimulado({ latenciaMs: 0 })(EJEMPLOS.conBloqueo);
  return cs[0];
}

describe("validación de la denuncia", () => {
  it("un borrador nuevo pide motivo, contacto y la declaración, en ese orden", () => {
    const e = validarDenuncia(borradorNuevo("x"));
    expect(Object.keys(e).sort()).toEqual(["contacto", "declaro", "motivo"]);
    expect(primerError(e)).toBe("motivo");
  });

  it("completo no tiene errores; la descripción es opcional salvo con 'Otro'", () => {
    expect(validarDenuncia(listo())).toEqual({});
    expect(validarDenuncia(listo({ motivo: "otro" })).descripcion).toBeTruthy();
    expect(validarDenuncia(listo({ motivo: "otro", descripcion: "No vivo ahí" }))).toEqual({});
    expect(validarDenuncia(listo({ descripcion: "x".repeat(DESCRIPCION_MAX + 1) })).descripcion).toBeTruthy();
  });

  it("correo y teléfono", () => {
    expect(correoValido("ana@correo.mx")).toBe(true);
    expect(correoValido("ana@correo")).toBe(false);
    expect(correoValido("ana correo.mx")).toBe(false);
    expect(telefonoValido("442 123 4567")).toBe(true);
    expect(telefonoValido("+52 (442) 123-4567")).toBe(true);
    expect(telefonoValido("44212345")).toBe(false);
    expect(telefonoValido("442abc4567")).toBe(false);
    expect(normalizarTelefono("+52 442 123 4567")).toBe("4421234567");
    expect(validarDenuncia(listo({ via: "telefono", contacto: "ana@correo.mx" })).contacto).toMatch(/10 dígitos/);
  });
});

describe("envío y acuse", () => {
  it("lo que se envía no lleva la CURP: la consulta va por su referencia", async () => {
    const c = await unaConsulta();
    const d = aDenuncia(listo({ clave: c.clave, via: "telefono", contacto: "442 123 4567" }), c);
    expect(d.referencia).toBe(c.referencia);
    expect(d.contacto).toEqual({ via: "telefono", valor: "4421234567" });
    expect(JSON.stringify(d)).not.toContain(EJEMPLOS.conBloqueo.curp);
  });

  it("el simulado contesta un acuse marcado como demostración, turnado a la unidad de quien preguntó", async () => {
    const c = await unaConsulta();
    const a = await crearPresentarDenuncia({ latenciaMs: 0 })(aDenuncia(listo({ clave: c.clave }), c), c.solicitante);
    expect(a.simulada).toBe(true);
    expect(a.folio).toMatch(/^DEMO-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(a.turnadaA).toBe("Unidad de Transparencia de SEJUVE");
    expect(nombreAcuse(a)).toBe(`acuse-${a.folio}.txt`);
  });

  it("puede fallar una vez y aceptar el reintento", async () => {
    const c = await unaConsulta();
    const p = crearPresentarDenuncia({ latenciaMs: 0, fallos: 1 });
    const d = aDenuncia(listo({ clave: c.clave }), c);
    await expect(p(d, c.solicitante)).rejects.toBeInstanceOf(ErrorRastreador);
    await expect(p(d, c.solicitante)).resolves.toMatchObject({ simulada: true });
  });

  it("el texto del acuse dice que es demostración, no inventa contacto ni plazo y no trae la CURP", async () => {
    const c = await unaConsulta();
    const b = listo({ clave: c.clave });
    const a = await crearPresentarDenuncia({ latenciaMs: 0 })(aDenuncia(b, c), c.solicitante);
    const t = acuseTexto(a, c, b);
    expect(t).toContain("NO se envió a ninguna autoridad");
    // mismos nombres que la pantalla: folio de la denuncia, número de referencia de la consulta
    expect(t).toContain(`Folio de tu denuncia: ${a.folio}`);
    expect(t).toMatch(/Número de referencia: [0-9A-F]{4} [0-9A-F]{4}/);
    expect(t).toContain("Resultado: Se bloqueó");
    // sin datos confirmados no hay filas de contacto ni plazo (ni "pendiente")
    expect(t).not.toMatch(/Contacto de la unidad|Plazo|pendiente/i);
    expect(t).not.toContain(EJEMPLOS.conBloqueo.curp);
    expect(t).not.toMatch(/XX[A-Z]{2}\d{6}/);
  });

  it("cuando contactos.ts trae contacto y plazo, el acuse los muestra solo", async () => {
    const c = await unaConsulta();
    const b = listo({ clave: c.clave });
    const a = await crearPresentarDenuncia({ latenciaMs: 0 })(aDenuncia(b, c), c.solicitante);
    const unidad = CONTACTOS[c.solicitante];
    const antes = { ...unidad };
    try {
      unidad.contacto = "ventanilla de prueba";
      unidad.plazo = "plazo de prueba";
      const t = acuseTexto(a, c, b);
      expect(t).toContain("Contacto de la unidad: ventanilla de prueba");
      expect(t).toContain("Plazo de respuesta: plazo de prueba");
    } finally {
      Object.assign(unidad, antes);
    }
  });
});
