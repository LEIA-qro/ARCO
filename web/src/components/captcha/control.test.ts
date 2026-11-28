import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptchaError, type Desafio, type FuenteCaptcha } from "@/lib/arco/captcha";
import { crearControlCaptcha } from "./control";

const RETO = { parameters: { algorithm: "PBKDF2/SHA-256", nonce: "n", salt: "s", cost: 20000, keyLength: 32, keyPrefix: "00" }, signature: "f" };
const desafio = (id: string): Desafio => ({ challenge_id: id, kind: "altcha", challenge: RETO, expires_in: 120 });

function fuenteFalsa(opts: { fallar?: CaptchaError } = {}) {
  let n = 0;
  const pedidos: string[] = [];
  const fuente: FuenteCaptcha = {
    modo: "servidor",
    pedir: async (purpose) => {
      pedidos.push(purpose);
      if (opts.fallar) throw opts.fallar;
      n++;
      return desafio(`d${n}`);
    },
    verificar: async () => ({ pass: "p", expires_in: 120 }),
  };
  return { fuente, pedidos };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("control del CAPTCHA", () => {
  it("carga: pide un desafío de ALTCHA, avisa al formulario y no anuncia el primero", async () => {
    const { fuente, pedidos } = fuenteFalsa();
    const vistos: (string | null)[] = [];
    const c = crearControlCaptcha({ fuente, purpose: "login", onDesafio: (d) => vistos.push(d?.desafio.challenge_id ?? null), now: () => 0 });
    c.iniciar();
    expect(c.get().fase).toBe("cargando");
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get()).toMatchObject({ fase: "listo", kind: "altcha", anuncio: "", vence: 120_000 });
    expect(c.get().desafio?.challenge.parameters.algorithm).toBe("PBKDF2/SHA-256");
    expect(pedidos).toEqual(["login"]);
    expect(vistos).toEqual([null, "d1"]);
  });

  it("recarga: otro desafío y lo anuncia", async () => {
    const { fuente } = fuenteFalsa();
    const c = crearControlCaptcha({ fuente, purpose: "login" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    c.recargar();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get().desafio?.challenge_id).toBe("d2");
    expect(c.get().anuncio).toBe("Nueva verificación.");
  });

  it("expiración: antes de vencer pide otro solo y lo anuncia, sin reloj", async () => {
    const { fuente } = fuenteFalsa();
    const c = crearControlCaptcha({ fuente, purpose: "login", margenMs: 3000 });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(116_999);
    expect(c.get().desafio?.challenge_id).toBe("d1");
    await vi.advanceTimersByTimeAsync(1);
    expect(c.get()).toMatchObject({ fase: "listo", vencio: true, anuncio: "Venció. Vuelve a marcar la casilla." });
    expect(c.get().desafio?.challenge_id).toBe("d2");
  });

  it("una respuesta vieja no pisa a la nueva", async () => {
    let resolver: ((d: Desafio) => void)[] = [];
    const fuente: FuenteCaptcha = {
      modo: "servidor",
      pedir: () => new Promise((r) => resolver.push(r)),
      verificar: async () => ({ pass: "p", expires_in: 1 }),
    };
    const c = crearControlCaptcha({ fuente, purpose: "login" });
    c.iniciar();
    c.recargar();
    resolver[1](desafio("nuevo"));
    await vi.advanceTimersByTimeAsync(0);
    resolver[0](desafio("viejo"));
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get().desafio?.challenge_id).toBe("nuevo");
    resolver = [];
  });

  it("si no se puede pedir, queda en error con el código (límite o red)", async () => {
    const { fuente } = fuenteFalsa({ fallar: new CaptchaError("SIN_CONEXION") });
    const c = crearControlCaptcha({ fuente, purpose: "login" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get()).toMatchObject({ fase: "error", fallo: "SIN_CONEXION", desafio: null, esperaS: null });
  });

  it("destruir para el temporizador de vencimiento", async () => {
    const { fuente, pedidos } = fuenteFalsa();
    const c = crearControlCaptcha({ fuente, purpose: "login" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    c.destruir();
    await vi.advanceTimersByTimeAsync(200_000);
    expect(pedidos).toHaveLength(1);
  });

  it("límite (429): espera el Retry-After real y luego pide otro solo, anunciándolo", async () => {
    let falla = true;
    const pedidos: string[] = [];
    const fuente: FuenteCaptcha = {
      modo: "servidor",
      pedir: async (purpose) => {
        pedidos.push(purpose);
        if (falla) throw new CaptchaError("RATE_LIMIT", 300);
        return desafio("ok");
      },
      verificar: async () => ({ pass: "p", expires_in: 120 }),
    };
    const c = crearControlCaptcha({ fuente, purpose: "login" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get()).toMatchObject({ fase: "error", fallo: "RATE_LIMIT", esperaS: 300 });
    falla = false;
    await vi.advanceTimersByTimeAsync(299_000);
    expect(pedidos).toHaveLength(1); // nada antes de tiempo
    await vi.advanceTimersByTimeAsync(1_000);
    expect(c.get()).toMatchObject({ fase: "listo", anuncio: "Nueva verificación.", esperaS: null });
    c.destruir();
  });
});
