import { afterEach, describe, expect, it } from "vitest";
import { destino } from "./iman";
import { RUEDA_K, esMuesca, progresoDe, pxDe, suavizarRueda } from "./scroll";

describe("rueda de mouse o trackpad", () => {
  it("Chromium/WebKit: la rueda da múltiplos de 120 en wheelDeltaY; el trackpad, −3·deltaY", () => {
    expect(esMuesca({ deltaX: 0, deltaY: 100, deltaMode: 0, wheelDeltaY: -120 })).toBe(true); // Windows, Linux
    expect(esMuesca({ deltaX: 0, deltaY: -4.000244140625, deltaMode: 0, wheelDeltaY: 120 })).toBe(true); // Mac, rueda lenta
    expect(esMuesca({ deltaX: 0, deltaY: 240, deltaMode: 0, wheelDeltaY: -240 })).toBe(true);
    expect(esMuesca({ deltaX: 0, deltaY: 4.5, deltaMode: 0, wheelDeltaY: -13.5 })).toBe(false);
    expect(esMuesca({ deltaX: 0, deltaY: 40, deltaMode: 0, wheelDeltaY: -120 })).toBe(false); // trackpad que cae en 120
    expect(esMuesca({ deltaX: 0, deltaY: 1, deltaMode: 0, wheelDeltaY: -3 })).toBe(false);
  });

  it("Firefox con rueda (líneas) es muesca; sin wheelDeltaY no se adivina; horizontal nunca", () => {
    expect(esMuesca({ deltaX: 0, deltaY: 3, deltaMode: 1 })).toBe(true);
    expect(esMuesca({ deltaX: 0, deltaY: 1, deltaMode: 2 })).toBe(true);
    expect(esMuesca({ deltaX: 0, deltaY: 100, deltaMode: 0 })).toBe(false);
    expect(esMuesca({ deltaX: 100, deltaY: 10, deltaMode: 0, wheelDeltaY: -120 })).toBe(false);
    expect(esMuesca({ deltaX: 0, deltaY: 0, deltaMode: 1 })).toBe(false);
  });

  it("px por muesca: los mismos que el navegador en px; líneas y páginas convertidas", () => {
    expect(pxDe({ deltaX: 0, deltaY: 100, deltaMode: 0 }, 1000)).toBe(100);
    expect(pxDe({ deltaX: 0, deltaY: -3, deltaMode: 1 }, 1000)).toBe(-120);
    expect(pxDe({ deltaX: 0, deltaY: 1, deltaMode: 2 }, 1000)).toBe(875);
  });
});

/** ventana mínima: scroll, rAF manual y eventos; sin DOM real */
function ventana({ reducido = false, alto = 1000, total = 6000 } = {}) {
  const oyentes = new Map<string, Set<(e: unknown) => void>>();
  let cola: ((t: number) => void)[] = [];
  let t = 0;
  const w = {
    scrollY: 0,
    innerHeight: alto,
    location: { search: reducido ? "?movimiento=reducido" : "" },
    scrollTo({ top }: { top: number }) {
      w.scrollY = Math.round(top);
    },
    addEventListener(k: string, f: (e: unknown) => void) {
      if (!oyentes.has(k)) oyentes.set(k, new Set());
      oyentes.get(k)!.add(f);
    },
    removeEventListener(k: string, f: (e: unknown) => void) {
      oyentes.get(k)?.delete(f);
    },
  };
  const g = globalThis as Record<string, unknown>;
  g.window = w;
  g.document = { documentElement: { scrollHeight: total }, body: {} };
  g.Element = class {};
  g.getComputedStyle = () => ({ overflowY: "visible" });
  g.matchMedia = () => ({ matches: false });
  g.performance = { now: () => t };
  g.requestAnimationFrame = (cb: (t: number) => void) => (cola.push(cb), cola.length);
  g.cancelAnimationFrame = () => (cola = []);
  return {
    w,
    rueda(deltaY: number, extra: Record<string, unknown> = {}) {
      let cancelada = false;
      const e = { deltaX: 0, deltaY, deltaMode: 0, wheelDeltaY: -120 * Math.sign(deltaY), timeStamp: t, target: null, defaultPrevented: false, preventDefault: () => (cancelada = true), ...extra };
      for (const f of oyentes.get("wheel") ?? []) f(e);
      return cancelada;
    },
    disparar(k: string) {
      for (const f of oyentes.get(k) ?? []) f({});
    },
    cuadros(n: number) {
      const ys: number[] = [];
      for (let i = 0; i < n; i++) {
        t += 1000 / 60;
        const c = cola;
        cola = [];
        for (const cb of c) cb(t);
        ys.push(w.scrollY);
      }
      return ys;
    },
    oyentes,
  };
}

describe("suavizarRueda", () => {
  const g = globalThis as Record<string, unknown>;
  const guardado = ["window", "document", "Element", "getComputedStyle", "matchMedia", "requestAnimationFrame", "cancelAnimationFrame"].map((k) => [k, g[k]] as const);
  const perf = globalThis.performance;
  afterEach(() => {
    for (const [k, v] of guardado) g[k] = v;
    g.performance = perf;
  });

  it("una muesca: la página desliza los mismos 100 px en ~¼ s, sin brincar", () => {
    const v = ventana();
    const quitar = suavizarRueda();
    expect(v.rueda(100)).toBe(true);
    const ys = v.cuadros(40);
    expect(ys.at(-1)).toBe(100);
    let max = 0;
    for (let i = 1; i < ys.length; i++) max = Math.max(max, ys[i] - ys[i - 1]);
    expect(max).toBeLessThanOrEqual(Math.ceil(100 * (1 - Math.exp(-RUEDA_K / 60))) + 1);
    // ~90 % en 15 cuadros
    expect(ys[14]).toBeGreaterThan(85);
    quitar();
    expect(v.oyentes.get("wheel")?.size).toBe(0);
  });

  it("varias muescas se suman; cambiar de sentido parte de donde va", () => {
    const v = ventana();
    suavizarRueda();
    v.rueda(100);
    v.rueda(100);
    v.rueda(100);
    expect(v.cuadros(60).at(-1)).toBe(300);
    v.rueda(100);
    v.cuadros(3);
    const y = v.w.scrollY;
    v.rueda(-100);
    const ys = v.cuadros(60);
    expect(Math.max(...ys)).toBeLessThan(y + 100);
    expect(ys.at(-1)).toBeLessThan(y);
  });

  it("trackpad, zoom (ctrl), movimiento reducido y bordes: se deja al navegador", () => {
    const v = ventana();
    suavizarRueda();
    expect(v.rueda(4.5, { wheelDeltaY: -13.5 })).toBe(false);
    // justo después de un gesto de trackpad, aunque un evento parezca muesca
    expect(v.rueda(100)).toBe(false);
    v.cuadros(40);
    expect(v.rueda(100, { ctrlKey: true, timeStamp: 1e6 })).toBe(false);
    expect(v.rueda(-100, { timeStamp: 1e6 })).toBe(false); // arriba del todo: nada que mover
    const r = ventana({ reducido: true });
    suavizarRueda();
    expect(r.rueda(100)).toBe(false);
  });

  it("otra entrada (teclado, barra, ancla) corta el deslizamiento y no se le pelea", () => {
    const v = ventana();
    suavizarRueda();
    v.rueda(100);
    v.rueda(100);
    v.cuadros(3);
    v.disparar("keydown");
    const y = v.w.scrollY;
    v.cuadros(30);
    expect(v.w.scrollY).toBe(y);
    // un salto ajeno a mitad del deslizamiento: se queda donde lo dejaron
    v.rueda(100, { timeStamp: 1e6 });
    v.cuadros(2);
    v.w.scrollY = 3000;
    v.cuadros(30);
    expect(v.w.scrollY).toBe(3000);
  });
});

describe("imán de checkpoints", () => {
  const T = [{ a: 0, b: 0 }, { a: 900, b: 900 }, { a: 2000, b: 2600 }, { a: 3600, b: 3600 }];
  const VH = 1000;

  it("poco scroll: regresa al checkpoint actual; scroll claro: va al siguiente, en los dos sentidos", () => {
    // una muesca (100 px de 900): regresa
    expect(destino(T, 0, 100, VH)).toEqual({ checkpoint: 0, y: 0 });
    // tres muescas: baja al siguiente
    expect(destino(T, 0, 300, VH)).toEqual({ checkpoint: 1, y: 900 });
    // de regreso, lo mismo
    expect(destino(T, 1, 820, VH)).toEqual({ checkpoint: 1, y: 900 });
    expect(destino(T, 1, 600, VH)).toEqual({ checkpoint: 0, y: 0 });
    // ya en su sitio: no se mueve
    expect(destino(T, 1, 900, VH)).toEqual({ checkpoint: 1, y: null });
  });

  it("un salto largo llega al checkpoint donde quedó, no al vecino", () => {
    expect(destino(T, 0, 3500, VH)).toEqual({ checkpoint: 3, y: 3600 });
    expect(destino(T, 3, 80, VH)).toEqual({ checkpoint: 0, y: 0 });
  });

  it("contenido más alto que la ventana: dentro del tramo el scroll es libre", () => {
    expect(destino(T, 2, 2300, VH)).toEqual({ checkpoint: 2, y: null });
    // entrando desde arriba queda al principio; desde abajo, al final
    expect(destino(T, 1, 1500, VH)).toEqual({ checkpoint: 2, y: 2000 });
    expect(destino(T, 3, 3000, VH)).toEqual({ checkpoint: 2, y: 2600 });
  });

  it("tras el último checkpoint (el pie) el scroll es libre; cerca de él, regresa", () => {
    expect(destino(T, 3, 4200, VH)).toEqual({ checkpoint: 3, y: null });
    expect(destino(T, 3, 3700, VH)).toEqual({ checkpoint: 3, y: 3600 });
  });

  it("el progreso se queda quieto dentro de un tramo y es lineal entre tramos", () => {
    const a = T.map((t) => t.a), b = T.map((t) => t.b);
    expect(progresoDe(a, 2300, b)).toBe(2);
    expect(progresoDe(a, 3100, b)).toBeCloseTo(2.5);
    expect(progresoDe(a, 450, b)).toBeCloseTo(0.5);
    expect(progresoDe(a, 9999, b)).toBe(3);
  });
});
