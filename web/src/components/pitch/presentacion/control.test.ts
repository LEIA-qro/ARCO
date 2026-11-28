import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { leerParametros } from "../motor/parametros";
import { crearReloj, type Reloj } from "../motor/reloj";
import { elegirPublico, type EstadoPitch, type PublicoVisto } from "./canal";
import { CRUCE_MS, REBOTE_MS, crearControl, leerArranque, type Entorno } from "./control";
import { ESCENAS_PITCH, RECORRIDO } from "./secuencia";

vi.mock("next/font/local", () => ({ default: () => ({ className: "", style: {}, variable: "" }) }));

// el mando corre sin React ni DOM: aquí se le dan una URL, un historial y un sessionStorage de mentira
const g = globalThis as Record<string, unknown>;
let datos: Map<string, string>;
beforeEach(() => {
  vi.useFakeTimers();
  datos = new Map();
  g.window = { location: { pathname: "/pitch/", search: "", hash: "" } };
  g.history = { state: null, replaceState: () => {} };
  g.sessionStorage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v), removeItem: (k: string) => void datos.delete(k) };
});
afterEach(() => {
  vi.useRealTimers();
  delete g.window;
  delete g.history;
  delete g.sessionStorage;
});

function arnes(i: number, beat: number, auto = false) {
  let t = 1000;
  let pared = 1_800_000_000_000;
  const entorno: Entorno = { ahora: () => t, pared: () => pared, oculta: () => false, ocioso: (fn) => (fn(), () => {}) };
  const control = crearControl({ base: leerParametros(auto ? "?auto=1" : ""), i, beat, congelada: false, origen: null }, entorno);
  const relojes = new Map<number, Reloj>();
  /** lo que haría React: cada capa nueva crea su reloj y avisa que está lista */
  const montar = () => {
    for (const c of control.vista.capas) {
      if (relojes.has(c.clave) || c.i < 0) continue;
      const r = crearReloj({ beats: RECORRIDO[c.i].beats, raf: () => 0, cancelar: () => {}, ahora: () => t, pared: () => pared, beat: c.parametros.beat ?? 0, alCambiarBeat: (b) => control.alBeat(c.clave, b) });
      relojes.set(c.clave, r);
      control.alListo(c.clave, r);
    }
  };
  /** pasa el tiempo: los relojes avanzan, los temporizadores corren y React monta lo que haya */
  const correr = (ms: number) => {
    for (let k = 0; k < ms / 50; k++) {
      t += 50;
      pared += 50;
      for (const [clave, r] of relojes) if (control.vista.capas.some((c) => c.clave === clave && c.papel !== "espera")) r.paso(0.05);
      vi.advanceTimersByTime(50);
      montar();
    }
  };
  const capas = () => control.vista.capas.map((c) => `${c.papel}:${RECORRIDO[c.i]?.id ?? "inicio"}`);
  montar();
  return { control, correr, capas, adelantar: (ms: number) => ((t += ms), (pared += ms)) };
}

const ultimo = (i: number) => ESCENAS_PITCH[i].beats.length - 1;

describe("mando de la presentación", () => {
  it("tras el cierre, un clic más lleva al anexo (la ficha) y ← vuelve al cierre ya terminado", () => {
    const cierre = ESCENAS_PITCH.length - 1;
    const { control, correr, capas } = arnes(cierre, ultimo(cierre));
    correr(9000);
    expect(capas()).toContain(`espera:${RECORRIDO[cierre + 1].id}`);
    control.siguiente();
    correr(CRUCE_MS + 400);
    expect(capas()).toEqual([`actual:${RECORRIDO[cierre + 1].id}`]);
    control.siguiente(); // el anexo es lo último: no hay más
    correr(800);
    expect(control.estado().i).toBe(cierre + 1);
    control.anterior();
    correr(CRUCE_MS + 400);
    expect(control.estado()).toMatchObject({ i: cierre, beat: ultimo(cierre) });
    control.siguiente();
    correr(CRUCE_MS + 400);
    control.fin(); // Fin: al último cuadro del cierre, no al anexo
    correr(CRUCE_MS + 400);
    expect(control.estado().i).toBe(cierre);
  });

  it("en automático la presentación termina en el cierre: no entra sola al anexo", () => {
    const cierre = ESCENAS_PITCH.length - 1;
    const { control, correr } = arnes(cierre, 0, true);
    correr(60_000);
    expect(control.estado().i).toBe(cierre);
  });

  it("← durante un fundido deshace el cruce: vuelve la que salía, sin pasar por el fondo", () => {
    const { control, correr, capas } = arnes(1, ultimo(1));
    correr(6000);
    control.siguiente();
    correr(300); // montada y entrando
    expect(capas()).toEqual([`saliente:${ESCENAS_PITCH[1].id}`, `actual:${ESCENAS_PITCH[2].id}`]);
    control.anterior();
    // la que salía vuelve a ser la actual (y la otra, a lo sumo, queda otra vez pre-cargada en espera)
    expect(capas().filter((c) => !c.startsWith("espera:"))).toEqual([`actual:${ESCENAS_PITCH[1].id}`]);
    expect(control.vista.cruce).toBe(false);
    expect(control.estado().i).toBe(1);
  });

  it("Inicio durante un fundido no quita la saliente antes de que la nueva esté lista", () => {
    const { control, correr, capas } = arnes(1, ultimo(1));
    correr(6000);
    control.siguiente();
    correr(150);
    control.inicio();
    // la que salía sigue debajo mientras se monta el gancho: nunca queda una sola capa a medio fundir
    expect(capas()[0]).toBe(`saliente:${ESCENAS_PITCH[1].id}`);
    correr(CRUCE_MS + 400);
    expect(capas()).toEqual([`actual:${ESCENAS_PITCH[0].id}`]);
  });

  it("el reloj de los 3:00 solo vuelve a cero con un reinicio explícito", () => {
    const { control, correr } = arnes(0, 0);
    correr(2000);
    control.siguiente(); // el clic que arranca el contador
    correr(500);
    const origen = control.origen();
    expect(origen).not.toBeNull();
    control.anterior(); // al primer cuadro del gancho
    correr(500);
    expect(control.estado().beat).toBe(0);
    expect(control.origen()).toBe(origen);
    control.reiniciar(); // R en el gancho: sí
    correr(500);
    expect(control.origen()).toBeNull();
    control.siguiente();
    correr(500);
    expect(control.origen()).not.toBeNull();
    control.inicio(); // Inicio: sí
    expect(control.origen()).toBeNull();
  });

  it("con la pantalla en negro, el primer mando solo la quita", () => {
    const { control, correr } = arnes(1, 0);
    correr(3000);
    control.alternarNegro();
    expect(control.estado().negro).toBe(true);
    control.siguiente();
    expect(control.estado().negro).toBe(false);
    expect(control.estado().beat).toBe(0);
  });

  it("dos avances casi a la vez cuentan como uno; una ráfaga deliberada pasa", () => {
    const { control, correr, adelantar } = arnes(1, 0);
    correr(3000);
    control.siguiente();
    adelantar(REBOTE_MS / 3);
    control.siguiente(); // clic + tecla a la vez
    expect(control.estado().beat).toBe(1);
    adelantar(REBOTE_MS + 60);
    control.siguiente();
    expect(control.estado().beat).toBe(2);
  });

  it("una orden para otra ventana del público no se obedece", () => {
    const { control, correr } = arnes(1, 0);
    correr(3000);
    control.orden("siguiente", "otra-ventana");
    expect(control.estado().beat).toBe(0);
    control.orden("siguiente", control.id);
    expect(control.estado().beat).toBe(1);
  });

  it("retroceder antes de la zona de pre-carga quita la escena siguiente montada", () => {
    const i = ESCENAS_PITCH.findIndex((e) => e.id === "que-es-c");
    const { control, correr, capas } = arnes(i, ultimo(i));
    correr(6000);
    expect(capas()).toContain(`espera:${ESCENAS_PITCH[i + 1].id}`);
    control.anterior(); // a la espera anterior de la misma escena, fuera de la zona de pre-carga
    correr(200);
    expect(control.estado().i).toBe(i);
    expect(capas()).toEqual([`actual:${ESCENAS_PITCH[i].id}`]);
  });
});

describe("arranque desde la URL", () => {
  it("el hash gana a ?escena= (recargar no regresa al principio de la escena) y ?origen= da el reloj", () => {
    const id = ESCENAS_PITCH[3].id;
    const a = leerArranque(`?escena=${ESCENAS_PITCH[1].id}&origen=1800000000000`, `#${id}/2`);
    expect(a.i).toBe(3);
    expect(a.beat).toBe(2);
    expect(a.origen).toBe(1_800_000_000_000);
    expect(a.busqueda).toBe(`?escena=${ESCENAS_PITCH[1].id}`);
  });

  it("sin hash, ?escena= arranca en esa escena; sin nada, la pantalla inicial (también en automático)", () => {
    expect(leerArranque(`?escena=${ESCENAS_PITCH[2].id}`, "").i).toBe(2);
    expect(leerArranque("", "").i).toBe(-1);
    expect(leerArranque("?auto=1", "").i).toBe(-1);
  });
});

describe("vista de presentador con varias ventanas del público", () => {
  const e = (id: string, abierta: number, visible: boolean, origen: number | null = null): EstadoPitch => ({ tipo: "estado", id, abierta, visible, i: 0, beat: 0, origen, auto: false, negro: false, secuencia: [] });
  const mapa = (...l: EstadoPitch[]) => new Map<string, PublicoVisto>(l.map((x) => [x.id, { estado: x, visto: 1000 }]));

  it("sigue a la que se ve, aunque la de fondo sea más nueva o ya haya arrancado", () => {
    expect(elegirPublico(mapa(e("vieja", 1, false, 5), e("proyector", 0, true)), 1000, 4000)).toEqual({ elegido: "proyector", vivos: 2 });
  });

  it("entre dos visibles, la que ya arrancó; luego la más reciente", () => {
    expect(elegirPublico(mapa(e("a", 1, true), e("b", 0, true, 5)), 1000, 4000).elegido).toBe("b");
    expect(elegirPublico(mapa(e("a", 1, true), e("b", 2, true)), 1000, 4000).elegido).toBe("b");
  });

  it("las que callaron no cuentan", () => {
    const m = mapa(e("a", 1, true));
    expect(elegirPublico(m, 10_000, 4000)).toEqual({ elegido: null, vivos: 0 });
  });
});
