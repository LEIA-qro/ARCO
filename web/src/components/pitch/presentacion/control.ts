/**
 * El mando de la presentación encadenada: qué escenas están montadas (capas), cuál se ve, la posición
 * (`#<escena>/<beat>`), el reloj compartido y el modo automático. Vive FUERA de React: las teclas, el
 * clic y el canal lo llaman directo; a React solo le pide repintar cuando cambia el juego de capas
 * (pre-carga, cambio de escena), nunca al avanzar un beat (eso lo hace el reloj de la escena).
 *
 * Capas:
 * - `actual`: la que se ve y recibe los mandos.
 * - `espera`: montada, invisible y con el reloj en pausa en su primer cuadro. Es la pre-carga de la
 *   escena siguiente (se monta cuando la actual ya está quieta en su última espera) o la escena a la
 *   que se salta, mientras termina de montarse.
 * - `saliente`: la anterior, debajo de la que entra, solo lo que dura el fundido; luego se desmonta.
 *   Así nunca hay más de dos escenas vivas, y dos pesadas solo durante el cruce.
 */
import { leerParametros, type ParametrosPitch } from "../motor/parametros";
import type { Reloj } from "../motor/reloj";
import type { EstadoPitch, Orden } from "./canal";
import { hashDe, planDe, posicionDelHash, type Posicion } from "./plan";
import { corteTras, ESCENAS_PITCH, SECUENCIA } from "./secuencia";

/** fundido cruzado entre escenas */
export const CRUCE_MS = 480;

export const PLAN = planDe(ESCENAS_PITCH);

const CLAVE_ORIGEN = "arco.presentacion.origen";

function leerOrigen(): number | null {
  try {
    const v = Number(sessionStorage.getItem(CLAVE_ORIGEN));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

function guardarOrigen(ms: number | null) {
  try {
    if (ms === null) sessionStorage.removeItem(CLAVE_ORIGEN);
    else sessionStorage.setItem(CLAVE_ORIGEN, String(ms));
  } catch {
    /* sin almacenamiento: el reloj queda en memoria */
  }
}

export interface Arranque {
  base: ParametrosPitch;
  /** índice de la escena de arranque; -1 = pantalla inicial */
  i: number;
  beat: number;
  /** `?t=`: una escena fija en ese segundo (capturas); sin teclas, sin hash */
  congelada: boolean;
  origen: number | null;
}

/**
 * De la URL al punto de arranque:
 * - `?t=<s>` (con `?escena=<id>` o el hash): congela esa escena en ese segundo. El contador global
 *   marca `?pitch=<s>`; sin él, el segundo del PLAN en que cae ese instante (determinista).
 * - `?escena=<id>` (+ `?beat=N`): arranca en vivo en esa escena.
 * - `#<escena>/<beat>`: vuelve a ese punto (recarga) y recupera el reloj de la pestaña.
 * - `?auto=1`: arranca sola desde el gancho, sin pantalla inicial.
 * - nada: pantalla inicial, reloj en cero.
 */
export function leerArranque(search: string, hash: string): Arranque {
  const base = leerParametros(search);
  const pedida = new URLSearchParams(search).get("escena");
  const porId = pedida ? ESCENAS_PITCH.findIndex((e) => e.id === pedida) : -1;
  const h = posicionDelHash(hash, ESCENAS_PITCH);
  if (base.t !== null) return { base, i: porId >= 0 ? porId : (h?.i ?? 0), beat: 0, congelada: true, origen: null };
  if (porId >= 0) return { base, i: porId, beat: Math.min(base.beat ?? 0, ESCENAS_PITCH[porId].beats.length - 1), congelada: false, origen: null };
  if (h) return { base, i: h.i, beat: h.beat, congelada: false, origen: leerOrigen() };
  guardarOrigen(null);
  return { base, i: base.auto && ESCENAS_PITCH.length > 0 ? 0 : -1, beat: 0, congelada: false, origen: null };
}

export type Papel = "actual" | "espera" | "saliente";

export interface Capa {
  /** identidad del montaje (la `key` de React): reiniciar una escena es montarla con otra clave */
  clave: number;
  /** índice en la secuencia; -1 = pantalla inicial */
  i: number;
  parametros: ParametrosPitch;
  papel: Papel;
}

interface CapaInterna extends Capa {
  /** llega ya asentada en su último cuadro (se vino de la escena siguiente hacia atrás) */
  alFinal: boolean;
  /** debe mostrarse en cuanto termine de montarse (no es una pre-carga) */
  entra: boolean;
  corte: boolean;
}

export interface Vista {
  capas: readonly Capa[];
  /** la capa actual entra con fundido (false = corte) */
  cruce: boolean;
}

export type Control = ReturnType<typeof crearControl>;

export function crearControl(arr: Arranque) {
  const N = ESCENAS_PITCH.length;
  let sig = 1;
  let origen = arr.origen;
  let auto = arr.base.auto;
  let cruce = false;
  let pos: Posicion = { i: arr.i, beat: arr.beat };
  const relojes = new Map<number, Reloj>();
  const rotas = new Set<number>();
  const pintores = new Set<() => void>();
  const oyentes = new Set<(e: EstadoPitch) => void>();
  let bajaSuscripcion: (() => void) | null = null;
  let finCruce: ReturnType<typeof setTimeout> | null = null;
  let rafEntrada = 0;

  const nueva = (i: number, beat: number, alFinal: boolean, papel: Papel): CapaInterna => {
    const e = ESCENAS_PITCH[i];
    const t = arr.congelada ? arr.base.t : null;
    const parametros: ParametrosPitch = {
      ...arr.base,
      t,
      beat: e ? (alFinal ? e.beats.length - 1 : beat) : 0,
      auto,
      // congelada: el contador global marca el segundo del plan en que cae ese instante
      pitch: arr.base.pitch ?? (t !== null && e ? PLAN.tramos[i].inicio + t : null),
    };
    return { clave: sig++, i, parametros, papel, alFinal, entra: false, corte: false };
  };

  let capas: CapaInterna[] = [nueva(arr.i, arr.beat, false, "actual")];
  let vista: Vista = { capas: [...capas], cruce };

  const pintar = () => {
    vista = { capas: capas.map((c) => ({ clave: c.clave, i: c.i, parametros: c.parametros, papel: c.papel })), cruce };
    for (const fn of pintores) fn();
  };

  const actual = () => capas.find((c) => c.papel === "actual") as CapaInterna;
  const lista = (c: CapaInterna) => c.i < 0 || relojes.has(c.clave) || rotas.has(c.clave);

  const estado = (): EstadoPitch => ({ tipo: "estado", i: pos.i, beat: pos.beat, origen, auto, secuencia: SECUENCIA });
  const avisar = () => {
    const e = estado();
    for (const fn of oyentes) fn(e);
  };

  const ponerOrigen = (ms: number | null) => {
    if (origen === ms) return;
    origen = ms;
    guardarOrigen(ms);
  };

  /** la posición cambió: hash, reloj en cero si se volvió al arranque, y aviso a quien escucha */
  const publicar = () => {
    const a = actual();
    pos = { i: a.i, beat: relojes.get(a.clave)?.beat ?? 0 };
    if (arr.congelada) return;
    // en el primer cuadro del gancho todavía no hay clic: el contador y el reloj esperan en cero
    if (pos.i <= 0 && pos.beat === 0) ponerOrigen(null);
    try {
      const { pathname, search } = window.location;
      history.replaceState(null, "", `${pathname}${search}${pos.i < 0 ? "" : hashDe(ESCENAS_PITCH[pos.i].id, pos.beat)}`);
    } catch {
      /* sin history: la posición no se guarda */
    }
    avisar();
  };

  const olvidar = (fuera: CapaInterna[]) => {
    for (const c of fuera) {
      relojes.delete(c.clave);
      rotas.delete(c.clave);
    }
  };

  const terminarCruce = () => {
    if (finCruce) clearTimeout(finCruce);
    finCruce = null;
    const fuera = capas.filter((c) => c.papel === "saliente");
    if (fuera.length === 0) return;
    capas = capas.filter((c) => c.papel !== "saliente");
    olvidar(fuera);
    pintar();
  };

  /** monta la escena i en espera; false si todavía no toca (hay un fundido en curso u otra en espera) */
  const precargar = (i: number): boolean => {
    if (arr.congelada || i < 0 || i >= N) return true;
    // mientras la saliente sigue viva no se monta una tercera escena
    if (capas.length > 1) return capas.some((c) => c.papel === "espera" && c.i === i);
    capas = [...capas, nueva(i, 0, false, "espera")];
    pintar();
    return true;
  };

  /** la capa ya es la que se ve: mandos, pre-carga de la siguiente y fin de escena en automático */
  const activar = (capa: CapaInterna) => {
    bajaSuscripcion?.();
    bajaSuscripcion = null;
    const r = relojes.get(capa.clave);
    if (r && r.auto !== auto) r.alternarAuto();
    publicar();
    if (arr.congelada) return;
    if (capa.i < 0) return void precargar(0);
    if (!r) return;
    const e = ESCENAS_PITCH[capa.i];
    const u = e.beats.length - 1;
    const b = e.beats[u];
    const finAuto = (b.delay ?? 0) + b.dur + (b.hold ?? 0);
    let pre = false;
    bajaSuscripcion = r.suscribir((c) => {
      if (c.beat !== u || c.p(u) < 1) return;
      // quieta en su última espera: es el momento de montar la siguiente sin que se note
      if (!pre) pre = precargar(capa.i + 1);
      const d = c.desde(u);
      if (auto && capa.i < N - 1 && d !== null && d >= finAuto) cambiar(capa.i + 1, { corte: corteTras(capa.i) });
    });
  };

  const promover = (capa: CapaInterna, corte: boolean) => {
    cancelAnimationFrame(rafEntrada);
    const a = actual();
    const fuera = capas.filter((c) => c !== a && c !== capa);
    capa.papel = "actual";
    capa.entra = false;
    cruce = !corte;
    if (corte) {
      fuera.push(a);
      capas = [capa];
    } else {
      a.papel = "saliente";
      capas = [a, capa];
      finCruce = setTimeout(terminarCruce, CRUCE_MS + 60);
    }
    olvidar(fuera);
    // la pre-carga quedó escrita en el cuadro en que se montó: que escriba el de ahora antes de verse
    relojes.get(capa.clave)?.paso(0);
    pintar();
    activar(capa);
  };

  /** dos cuadros después de montada (ya tiene layout y pintura), se muestra */
  const programarEntrada = (capa: CapaInterna) => {
    cancelAnimationFrame(rafEntrada);
    rafEntrada = requestAnimationFrame(() => {
      rafEntrada = requestAnimationFrame(() => {
        if (capas.includes(capa) && capa.papel === "espera") promover(capa, capa.corte);
      });
    });
  };

  function cambiar(i: number, op: { beat?: number; alFinal?: boolean; corte?: boolean } = {}): boolean {
    if (arr.congelada || i < 0 || i >= N) return false;
    const { beat = 0, alFinal = false, corte = false } = op;
    terminarCruce();
    const a = actual();
    const pre = capas.find((c) => c.papel === "espera");
    if (pre && pre.i === i && !pre.alFinal && pre.parametros.beat === 0 && beat === 0 && !alFinal) {
      // ya estaba pre-cargada (o en camino): se muestra en cuanto esté lista
      if (lista(pre)) promover(pre, corte);
      else {
        pre.entra = true;
        pre.corte = corte;
      }
      return true;
    }
    cancelAnimationFrame(rafEntrada);
    const entra = nueva(i, beat, alFinal, "espera");
    entra.entra = true;
    entra.corte = corte;
    olvidar(capas.filter((c) => c !== a));
    capas = [a, entra];
    pintar();
    return true;
  }

  const intentar = (fn: (r: Reloj) => boolean, clave: number): boolean => {
    const r = relojes.get(clave);
    if (!r) return false;
    try {
      return fn(r);
    } catch {
      // una escena que lanza al moverse no detiene la presentación: se pasa a la de al lado
      return false;
    }
  };

  const mandos = {
    siguiente() {
      if (arr.congelada) return;
      const a = actual();
      if (a.i < 0) return void cambiar(0);
      if (intentar((r) => r.avanzar(), a.clave)) return;
      if (cambiar(a.i + 1, { corte: corteTras(a.i) }) && origen === null) ponerOrigen(Date.now());
    },
    anterior() {
      if (arr.congelada) return;
      const a = actual();
      if (a.i < 0) return;
      if (auto) mandos.alternarAuto();
      if (intentar((r) => r.retroceder(), a.clave)) return;
      cambiar(a.i - 1, { alFinal: true });
    },
    /** al primer cuadro del gancho, con el reloj en cero */
    inicio() {
      if (actual().i >= 0) cambiar(0, { corte: true });
    },
    /** al último cuadro del cierre */
    fin() {
      if (actual().i >= 0) cambiar(N - 1, { alFinal: true, corte: true });
    },
    /** monta de nuevo la escena actual desde su primer beat */
    reiniciar() {
      const a = actual();
      if (a.i >= 0) cambiar(a.i, { corte: true });
    },
    alternarAuto() {
      if (arr.congelada) return auto;
      auto = !auto;
      const r = relojes.get(actual().clave);
      if (r && r.auto !== auto) r.alternarAuto();
      avisar();
      return auto;
    },
  };

  return {
    ...mandos,
    orden(o: Orden) {
      mandos[o]();
    },
    get vista() {
      return vista;
    },
    get congelada() {
      return arr.congelada;
    },
    estado,
    /** ms epoch del primer clic; lo leen las escenas en cada cuadro (`cuadro.pitch`) */
    origen: () => origen,
    /** React se suscribe aquí al juego de capas */
    alPintar(fn: () => void) {
      pintores.add(fn);
      return () => void pintores.delete(fn);
    },
    /** posición, reloj y automático: indicador, canal */
    alCambiar(fn: (e: EstadoPitch) => void) {
      oyentes.add(fn);
      return () => void oyentes.delete(fn);
    },
    /** el hash cambió a mano: salta ahí */
    irAlHash(hash: string) {
      const p = posicionDelHash(hash, ESCENAS_PITCH);
      if (!p || (p.i === pos.i && p.beat === pos.beat)) return;
      cambiar(p.i, { beat: p.beat, corte: true });
    },

    // ---- lo que avisa cada capa montada ----
    alListo(clave: number, reloj: Reloj) {
      const capa = capas.find((c) => c.clave === clave);
      if (!capa) return;
      relojes.set(clave, reloj);
      rotas.delete(clave);
      if (capa.alFinal && !reloj.congelado) {
        // se llega desde la escena siguiente: su último beat ya terminó
        const b = ESCENAS_PITCH[capa.i].beats[reloj.n - 1];
        for (let k = Math.ceil(((b.delay ?? 0) + b.dur) / 0.1) + 1; k > 0; k--) reloj.paso(0.1);
      }
      if (capa.papel === "actual") activar(capa);
      else if (capa.entra) programarEntrada(capa);
    },
    alBeat(clave: number, beat: number) {
      const a = actual();
      // el aviso de montaje llega antes que el reloj: la posición la publica `activar`
      if (a.clave !== clave || !relojes.has(clave)) return;
      publicar();
      // primer avance de la presentación (el clic del gancho, o su encadenado en automático): arranca el reloj
      if (!arr.congelada && origen === null && (a.i > 0 || beat > 0)) {
        ponerOrigen(Date.now());
        avisar();
      }
    },
    alFallar(clave: number) {
      const capa = capas.find((c) => c.clave === clave);
      relojes.delete(clave);
      if (!capa) return;
      rotas.add(clave);
      if (capa.papel === "actual") {
        bajaSuscripcion?.();
        bajaSuscripcion = null;
        publicar();
      } else if (capa.entra) programarEntrada(capa);
    },
    /** pantalla inicial montada: se pre-carga el gancho */
    alInicio(clave: number) {
      const capa = capas.find((c) => c.clave === clave);
      if (capa && capa.papel === "actual") activar(capa);
    },
    destruir() {
      bajaSuscripcion?.();
      bajaSuscripcion = null;
      if (finCruce) clearTimeout(finCruce);
      cancelAnimationFrame(rafEntrada);
    },
  };
}
