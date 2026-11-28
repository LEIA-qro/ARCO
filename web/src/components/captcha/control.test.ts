import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CaptchaError, type Desafio, type FuenteCaptcha, type TipoCaptcha } from "@/lib/arco/captcha";
import { crearControlCaptcha } from "./control";

function fuenteFalsa(opts: { fallar?: CaptchaError } = {}) {
  let n = 0;
  const pedidos: TipoCaptcha[] = [];
  const fuente: FuenteCaptcha = {
    modo: "servidor",
    pedir: async (_p, kind) => {
      pedidos.push(kind);
      if (opts.fallar) throw opts.fallar;
      n++;
      return { challenge_id: `d${n}`, kind, image: null, images: kind === "imagen" ? Array.from({ length: 9 }, () => "data:image/svg+xml;base64,PHN2Zy8+") : null, prompt: kind === "imagen" ? "Selecciona todas las imágenes con una llave" : "¿Cuánto es dos más dos?", target: kind === "imagen" ? "una llave" : null, expires_in: 120 } satisfies Desafio;
    },
    verificar: async () => ({ pass: "p", expires_in: 120 }),
  };
  return { fuente, pedidos };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("control del CAPTCHA", () => {
  it("carga: pide una imagen, avisa al formulario y no anuncia la primera", async () => {
    const { fuente, pedidos } = fuenteFalsa();
    const vistos: (string | null)[] = [];
    const c = crearControlCaptcha({ fuente, purpose: "login", onDesafio: (d) => vistos.push(d?.desafio.challenge_id ?? null), now: () => 0 });
    c.iniciar();
    expect(c.get().fase).toBe("cargando");
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get()).toMatchObject({ fase: "listo", kind: "imagen", anuncio: "", vence: 120_000 });
    expect(pedidos).toEqual(["imagen"]);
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
    expect(c.get().anuncio).toBe("Nuevo reto.");
  });

  it("No puedo ver las imágenes: cambia a la pregunta de texto y de regreso", async () => {
    const { fuente, pedidos } = fuenteFalsa();
    const c = crearControlCaptcha({ fuente, purpose: "tracker" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    c.alternar();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get()).toMatchObject({ kind: "texto", anuncio: "Nueva pregunta." });
    expect(c.get().desafio?.image).toBeNull();
    c.recargar();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get().kind).toBe("texto");
    c.alternar();
    await vi.advanceTimersByTimeAsync(0);
    expect(pedidos).toEqual(["imagen", "texto", "texto", "imagen"]);
  });

  it("tipoInicial conserva la pregunta de texto al volver a montar", async () => {
    const { fuente, pedidos } = fuenteFalsa();
    const c = crearControlCaptcha({ fuente, purpose: "login", tipoInicial: "texto" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    expect(pedidos).toEqual(["texto"]);
  });

  it("expiración: antes de vencer pide otro solo y lo anuncia, sin reloj", async () => {
    const { fuente } = fuenteFalsa();
    const c = crearControlCaptcha({ fuente, purpose: "login", margenMs: 3000 });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    await vi.advanceTimersByTimeAsync(116_999);
    expect(c.get().desafio?.challenge_id).toBe("d1");
    await vi.advanceTimersByTimeAsync(1);
    expect(c.get()).toMatchObject({ fase: "listo", vencio: true, anuncio: "Venció. Te mostramos otro." });
    expect(c.get().desafio?.challenge_id).toBe("d2");
  });

  it("una respuesta vieja no pisa a la nueva", async () => {
    let resolver: ((d: Desafio) => void)[] = [];
    const fuente: FuenteCaptcha = {
      modo: "servidor",
      pedir: (_p, kind) => new Promise((r) => resolver.push((d) => r({ ...d, kind }))),
      verificar: async () => ({ pass: "p", expires_in: 1 }),
    };
    const c = crearControlCaptcha({ fuente, purpose: "login" });
    c.iniciar();
    c.recargar();
    const base = { image: null, images: null, prompt: "x", target: null, expires_in: 120 } as const;
    resolver[1]({ ...base, challenge_id: "nuevo", kind: "imagen" });
    await vi.advanceTimersByTimeAsync(0);
    resolver[0]({ ...base, challenge_id: "viejo", kind: "imagen" });
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get().desafio?.challenge_id).toBe("nuevo");
    resolver = [];
  });

  it("si no se puede pedir, queda en error con el código (límite o red)", async () => {
    const { fuente } = fuenteFalsa({ fallar: new CaptchaError("RATE_LIMIT") });
    const c = crearControlCaptcha({ fuente, purpose: "login" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get()).toMatchObject({ fase: "error", fallo: "RATE_LIMIT", desafio: null });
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
      pedir: async (_p, kind) => {
        pedidos.push(kind);
        if (falla) throw new CaptchaError("RATE_LIMIT", 300);
        return { challenge_id: "ok", kind, image: null, images: null, prompt: "¿Cuánto es dos más dos?", target: null, expires_in: 120 } satisfies Desafio;
      },
      verificar: async () => ({ pass: "p", expires_in: 120 }),
    };
    const c = crearControlCaptcha({ fuente, purpose: "login", tipoInicial: "texto" });
    c.iniciar();
    await vi.advanceTimersByTimeAsync(0);
    expect(c.get()).toMatchObject({ fase: "error", fallo: "RATE_LIMIT", esperaS: 300 });
    falla = false;
    await vi.advanceTimersByTimeAsync(299_000);
    expect(pedidos).toHaveLength(1); // nada antes de tiempo
    await vi.advanceTimersByTimeAsync(1_000);
    expect(c.get()).toMatchObject({ fase: "listo", anuncio: "Nueva pregunta.", esperaS: null });
    c.destruir();
  });
});
