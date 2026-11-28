import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_GL, contextosVivos, soltarContexto, tomarContexto } from "./contextos";

/**
 * El pitch monta varios mapas a la vez y el navegador tira el contexto WebGL más viejo al pasar su tope
 * sin avisar. Estas pruebas fijan el contrato: hasta MAX_GL a la vez, el siguiente cae al 2D (null), al
 * desmontar se suelta el cupo y el contexto se pierde de verdad, y un lienzo que sigue en la página lo
 * conserva (el efecto solo se volvió a correr).
 */
type Falso = HTMLCanvasElement & { perdido: boolean; conectado: boolean };

function lienzo(): Falso {
  const c = {
    perdido: false,
    conectado: true,
    get isConnected() {
      return c.conectado;
    },
    getContext(tipo: string) {
      if (tipo !== "webgl2") return null;
      return {
        isContextLost: () => c.perdido,
        getExtension: (n: string) => (n === "WEBGL_lose_context" ? { loseContext: () => (c.perdido = true) } : null),
      };
    },
  };
  return c as unknown as Falso;
}

const abiertos: Falso[] = [];
function tomar() {
  const c = lienzo();
  abiertos.push(c);
  return [c, tomarContexto(c)] as const;
}

afterEach(() => {
  vi.useRealTimers();
  for (const c of abiertos.splice(0)) {
    c.conectado = false;
    soltarContexto(c);
  }
});

describe("contextos WebGL de los mapas", () => {
  it(`da hasta ${MAX_GL} a la vez y el siguiente dibuja en 2D`, () => {
    const dados = Array.from({ length: MAX_GL }, () => tomar()[1]);
    expect(dados.every(Boolean)).toBe(true);
    expect(contextosVivos()).toBe(MAX_GL);
    expect(tomar()[1]).toBeNull();
    expect(contextosVivos()).toBe(MAX_GL);
  });

  it("el mismo lienzo puede volver a pedir su contexto aunque el cupo esté lleno", () => {
    const [primero] = tomar();
    for (let i = 1; i < MAX_GL; i++) tomar();
    expect(tomarContexto(primero)).not.toBeNull();
    expect(contextosVivos()).toBe(MAX_GL);
  });

  it("al desmontar suelta el cupo y pierde el contexto de verdad", () => {
    vi.useFakeTimers();
    const [c] = tomar();
    c.conectado = false;
    soltarContexto(c);
    expect(contextosVivos()).toBe(0);
    vi.runAllTimers();
    expect(c.perdido).toBe(true);
  });

  it("si el lienzo sigue en la página no lo pierde (el efecto se volvió a correr)", () => {
    vi.useFakeTimers();
    const [c] = tomar();
    soltarContexto(c);
    vi.runAllTimers();
    expect(c.perdido).toBe(false);
  });

  it("un contexto ya perdido no se entrega", () => {
    const c = lienzo();
    c.perdido = true;
    expect(tomarContexto(c)).toBeNull();
    expect(contextosVivos()).toBe(0);
  });
});
