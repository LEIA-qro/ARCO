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
import { corteTras, enAnexo, ESCENAS_PITCH, RECORRIDO } from "./secuencia";

/** fundido cruzado entre escenas */
export const CRUCE_MS = 480;

/**
 * Antirrebote de siguiente/anterior: dos mandos a menos de esto cuentan como uno (el clic más la tecla
 * a la vez, un clicker que rebota). Una ráfaga deliberada (≥ 6 por segundo) pasa entera.
 */
export const REBOTE_MS = 90;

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
  /** la búsqueda de la URL sin lo que solo sirve para arrancar (`origen`): la que se reescribe con el hash */
  busqueda?: string;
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
 * - `#<escena>/<beat>`: vuelve a ese punto (recarga) y recupera el reloj de la pestaña. Gana sobre
 *   `?escena=`, que se queda en la URL: recargar a media presentación no la manda al principio.
 *   `?origen=<ms>` da el reloj si la pestaña no lo tiene (la vista de presentador reabre así al público).
 * - `?escena=<id>` (+ `?beat=N`): arranca en vivo en esa escena.
 * - `?auto=1`: corre sola desde el gancho (pasa un instante por la pantalla inicial, en negro, para
 *   pre-cargarlo).
 * - nada: pantalla inicial, reloj en cero.
 */
export function leerArranque(search: string, hash: string): Arranque {
  const base = leerParametros(search);
  const q = new URLSearchParams(search);
  const pedida = q.get("escena");
  const porId = pedida ? RECORRIDO.findIndex((e) => e.id === pedida) : -1;
  const h = posicionDelHash(hash, RECORRIDO);
  const dado = Number(q.get("origen"));
  q.delete("origen");
  const resto = q.toString();
  const busqueda = resto ? `?${resto}` : "";
  if (base.t !== null) return { base, busqueda, i: porId >= 0 ? porId : (h?.i ?? 0), beat: 0, congelada: true, origen: null };
  if (h) {
    const origen = leerOrigen() ?? (Number.isFinite(dado) && dado > 0 ? dado : null);
    guardarOrigen(origen);
    return { base, busqueda, i: h.i, beat: h.beat, congelada: false, origen };
  }
  if (porId >= 0) return { base, busqueda, i: porId, beat: Math.min(base.beat ?? 0, RECORRIDO[porId].beats.length - 1), congelada: false, origen: null };
  guardarOrigen(null);
  return { base, busqueda, i: -1, beat: 0, congelada: false, origen: null };
}

/** identidad de esta ventana del público (la vista de presentador sigue a una sola) */
const idVentana = (): string => {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {
    /* sin crypto (contexto inseguro): basta con uno al azar */
  }
  return `p-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`;
};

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
  /**
   * solo se añadió una pre-carga (invisible): React puede montarla sin prisa, en trozos (transición),
   * en vez de en una sola tarea larga
   */
  suave: boolean;
}

export type Control = ReturnType<typeof crearControl>;

/** lo que control toma del navegador; en las pruebas se inyecta */
export interface Entorno {
  /** reloj monótono en ms (antirrebote) */
  ahora: () => number;
  /** hora de pared en ms epoch (el origen del reloj de la presentación) */
  pared: () => number;
  /** ¿la pestaña está oculta? (sin cuadros: lo que espera un cuadro se hace con temporizador) */
  oculta: () => boolean;
  /** programa trabajo pesado (montar la escena siguiente) fuera del cuadro y en tiempo ocioso */
  ocioso: (fn: () => void) => () => void;
}

const ENTORNO: Entorno = {
  ahora: () => performance.now(),
  pared: () => Date.now(),
  oculta: () => typeof document !== "undefined" && document.hidden,
  ocioso(fn) {
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(fn, { timeout: 400 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(fn, 30);
    return () => clearTimeout(id);
  },
};

export function crearControl(arr: Arranque, entorno: Entorno = ENTORNO) {
  const N = RECORRIDO.length;
  /** la última escena con tiempo (el cierre): el automático y «Fin» se quedan ahí; el anexo va detrás */
  const ultima = ESCENAS_PITCH.length - 1;
  const id = idVentana();
  const abierta = entorno.pared();
  let sig = 1;
  let origen = arr.origen;
  let auto = arr.base.auto;
  let negro = false;
  let cruce = false;
  let ultimoMando = -Infinity;
  // en automático se arranca por la pantalla inicial (en negro) y se entra al gancho ya pre-cargado
  let arrancarAuto = auto && !arr.congelada && arr.i < 0 && N > 0;
  let pos: Posicion = { i: arr.i, beat: arr.beat };
  const relojes = new Map<number, Reloj>();
  const rotas = new Set<number>();
  const pintores = new Set<() => void>();
  const oyentes = new Set<(e: EstadoPitch) => void>();
  let bajaSuscripcion: (() => void) | null = null;
  let finCruce: ReturnType<typeof setTimeout> | null = null;
  let rafEntrada = 0;
  let tiempoEntrada: ReturnType<typeof setTimeout> | null = null;
  let cancelarPrecarga: (() => void) | null = null;

  const nueva = (i: number, beat: number, alFinal: boolean, papel: Papel): CapaInterna => {
    const e = RECORRIDO[i];
    const t = arr.congelada ? arr.base.t : null;
    const parametros: ParametrosPitch = {
      ...arr.base,
      t,
      beat: e ? (alFinal ? e.beats.length - 1 : beat) : 0,
      auto,
      // congelada: el contador global marca el segundo del plan en que cae ese instante
      pitch: arr.base.pitch ?? (t !== null && e ? (enAnexo(i) ? PLAN.total : PLAN.tramos[i].inicio) + t : null),
    };
    return { clave: sig++, i, parametros, papel, alFinal, entra: false, corte: false };
  };

  let capas: CapaInterna[] = [nueva(arr.i, arr.beat, false, "actual")];
  let vista: Vista = { capas: [...capas], cruce, suave: false };

  const pintar = (suave = false) => {
    vista = { capas: capas.map((c) => ({ clave: c.clave, i: c.i, parametros: c.parametros, papel: c.papel })), cruce, suave };
    for (const fn of pintores) fn();
  };

  const actual = () => capas.find((c) => c.papel === "actual") as CapaInterna;
  const lista = (c: CapaInterna) => c.i < 0 || relojes.has(c.clave) || rotas.has(c.clave);

  const estado = (): EstadoPitch => ({ tipo: "estado", id, abierta, i: pos.i, beat: pos.beat, origen, auto, negro, secuencia: RECORRIDO.map((e) => e.id) });
  const avisar = () => {
    const e = estado();
    for (const fn of oyentes) fn(e);
  };

  const ponerOrigen = (ms: number | null) => {
    if (origen === ms) return;
    origen = ms;
    guardarOrigen(ms);
  };

  /**
   * La posición cambió: hash y aviso a quien escucha. El reloj NO se toca aquí: volver al primer cuadro
   * del gancho con ← no lo pone en cero; solo un reinicio explícito (Inicio, o R en el gancho).
   */
  const publicar = () => {
    const a = actual();
    pos = { i: a.i, beat: relojes.get(a.clave)?.beat ?? 0 };
    if (arr.congelada) return;
    try {
      const { pathname, search } = window.location;
      history.replaceState(history.state, "", `${pathname}${arr.busqueda ?? search}${pos.i < 0 ? "" : hashDe(RECORRIDO[pos.i].id, pos.beat)}`);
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
    pintar(true);
    return true;
  };

  /**
   * La pre-carga es la tarea más pesada (la demo: login, mapa en WebGL y dos páginas reales): nunca
   * dentro de un cuadro ni del suscriptor del reloj, sino en tiempo ocioso. Si al llegar ya no toca
   * (empezó un fundido), se reintenta en el siguiente aviso.
   */
  const pedirPrecarga = (i: number, listo: () => void) => {
    if (cancelarPrecarga) return;
    cancelarPrecarga = entorno.ocioso(() => {
      cancelarPrecarga = null;
      if (precargar(i)) listo();
    });
  };
  const soltarPrecarga = () => {
    cancelarPrecarga?.();
    cancelarPrecarga = null;
  };

  /** se retrocedió antes de la zona de pre-carga: la escena siguiente sale (no gasta mientras tanto) */
  const quitarPrecarga = (i: number) => {
    soltarPrecarga();
    const fuera = capas.filter((c) => c.papel === "espera" && !c.entra && c.i === i);
    if (fuera.length === 0) return;
    capas = capas.filter((c) => !fuera.includes(c));
    olvidar(fuera);
    pintar();
  };

  /** la capa ya es la que se ve: mandos, pre-carga de la siguiente y fin de escena en automático */
  const activar = (capa: CapaInterna) => {
    bajaSuscripcion?.();
    bajaSuscripcion = null;
    soltarPrecarga();
    const r = relojes.get(capa.clave);
    if (r && r.auto !== auto) r.alternarAuto();
    publicar();
    if (arr.congelada) return;
    if (capa.i < 0) return void pedirPrecarga(0, () => {});
    if (!r) return;
    const e = RECORRIDO[capa.i];
    const u = e.beats.length - 1;
    const b = e.beats[u];
    const finAuto = (b.delay ?? 0) + b.dur + (b.hold ?? 0);
    // la siguiente se monta en la primera espera quieta desde el penúltimo beat con espera: así la
    // demo ya está lista aunque el presentador haga los dos últimos clics seguidos
    const desde = u > 0 && e.beats[u - 1].hold !== undefined ? u - 1 : u;
    let pre = false;
    bajaSuscripcion = r.suscribir((c) => {
      if (c.beat < desde) {
        // se volvió antes de la zona de pre-carga: la que esperaba sale
        if (pre || cancelarPrecarga) {
          pre = false;
          quitarPrecarga(capa.i + 1);
        }
        return;
      }
      if (c.p(c.beat) < 1) return;
      // quieta en una espera: es el momento de montar la siguiente sin que se note
      if (!pre) pedirPrecarga(capa.i + 1, () => (pre = true));
      const d = c.desde(u);
      if (auto && c.beat === u && capa.i < ultima && d !== null && d >= finAuto) cambiar(capa.i + 1, { corte: corteTras(capa.i) });
    });
  };

  const cancelarEntrada = () => {
    if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(rafEntrada);
    if (tiempoEntrada) clearTimeout(tiempoEntrada);
    tiempoEntrada = null;
  };

  const promover = (capa: CapaInterna, corte: boolean) => {
    cancelarEntrada();
    if (finCruce) clearTimeout(finCruce);
    finCruce = null;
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

  /**
   * Dos cuadros después de montada (ya tiene layout y pintura), se muestra. Con la pestaña oculta no hay
   * cuadros: entra con un temporizador (si no, el cruce esperaría a que vuelva a verse y pediría otro
   * clic). Y si los cuadros no llegan, el temporizador de respaldo la muestra igual.
   */
  const programarEntrada = (capa: CapaInterna) => {
    cancelarEntrada();
    const entrar = () => {
      if (capas.includes(capa) && capa.papel === "espera") promover(capa, capa.corte);
    };
    tiempoEntrada = setTimeout(entrar, entorno.oculta() ? 0 : 250);
    if (entorno.oculta() || typeof requestAnimationFrame !== "function") return;
    rafEntrada = requestAnimationFrame(() => {
      rafEntrada = requestAnimationFrame(entrar);
    });
  };

  /**
   * Durante un fundido (la que sale todavía se ve debajo), volver a la que sale es deshacer el cruce:
   * vuelve a ser la actual tal como estaba, con su reloj, de golpe y sin pasar por el fondo.
   */
  const deshacerCruce = (i: number, beat: number, alFinal: boolean): boolean => {
    const s = capas.find((c) => c.papel === "saliente");
    if (!s || s.i !== i || rotas.has(s.clave)) return false;
    const r = relojes.get(s.clave);
    if (!r) return false;
    const quiere = alFinal ? r.n - 1 : beat;
    if (r.beat !== quiere) return false;
    cancelarEntrada();
    if (finCruce) clearTimeout(finCruce);
    finCruce = null;
    const fuera = capas.filter((c) => c !== s);
    s.papel = "actual";
    capas = [s];
    cruce = false;
    olvidar(fuera);
    pintar();
    activar(s);
    return true;
  };

  function cambiar(i: number, op: { beat?: number; alFinal?: boolean; corte?: boolean } = {}): boolean {
    if (arr.congelada || i < 0 || i >= N) return false;
    const { beat = 0, alFinal = false, corte = false } = op;
    if (deshacerCruce(i, beat, alFinal)) return true;
    // si hay un fundido en curso sigue su curso (la saliente no se quita antes de tiempo: nunca se ve
    // el fondo) y la nueva entra encima en cuanto esté lista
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
    cancelarEntrada();
    soltarPrecarga();
    const entra = nueva(i, beat, alFinal, "espera");
    entra.entra = true;
    entra.corte = corte;
    const salen = capas.filter((c) => c.papel === "saliente");
    olvidar(capas.filter((c) => c !== a && !salen.includes(c)));
    capas = [...salen, a, entra];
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

  /** cancela la entrada pendiente de una escena que todavía se montaba; true si había una */
  const noEntra = (): boolean => {
    const e = capas.find((c) => c.papel === "espera" && c.entra);
    if (!e) return false;
    cancelarEntrada();
    const a = actual();
    if (e.i === a.i + 1 && !e.alFinal && e.parametros.beat === 0) {
      // era la pre-carga: se queda montada en espera, como antes del clic
      e.entra = false;
      e.corte = false;
      return true;
    }
    capas = capas.filter((c) => c !== e);
    olvidar([e]);
    pintar();
    return true;
  };

  /** con la pantalla en negro, el primer mando solo la quita (no avanza a ciegas) */
  const quitaNegro = (): boolean => {
    if (!negro) return false;
    negro = false;
    avisar();
    return true;
  };

  /** dos mandos de paso casi a la vez (clic + tecla, rebote del clicker) cuentan como uno */
  const rebota = (): boolean => {
    const t = entorno.ahora();
    if (t - ultimoMando < REBOTE_MS) return true;
    ultimoMando = t;
    return false;
  };

  const mandos = {
    siguiente() {
      if (arr.congelada || quitaNegro() || rebota()) return;
      const a = actual();
      if (a.i < 0) return void cambiar(0);
      if (intentar((r) => r.avanzar(), a.clave)) return;
      if (cambiar(a.i + 1, { corte: corteTras(a.i) }) && origen === null) ponerOrigen(entorno.pared());
    },
    anterior() {
      if (arr.congelada || quitaNegro() || rebota()) return;
      const a = actual();
      if (a.i < 0) return;
      // la siguiente estaba por entrar (se montaba): no entra, y la actual se queda donde estaba
      if (noEntra()) return;
      if (auto) mandos.alternarAuto();
      if (intentar((r) => r.retroceder(), a.clave)) return;
      cambiar(a.i - 1, { alFinal: true });
    },
    /** al primer cuadro del gancho, con el reloj en cero (el único reinicio del reloj, con R en el gancho) */
    inicio() {
      if (arr.congelada || quitaNegro()) return;
      if (actual().i < 0) return;
      ponerOrigen(null);
      cambiar(0, { corte: true });
      avisar();
    },
    /** al último cuadro del cierre (el anexo queda detrás: un clic más) */
    fin() {
      if (arr.congelada || quitaNegro()) return;
      if (actual().i >= 0) cambiar(ultima, { alFinal: true, corte: true });
    },
    /** monta de nuevo la escena actual desde su primer beat; en el gancho, también el reloj en cero */
    reiniciar() {
      if (arr.congelada || quitaNegro()) return;
      const a = actual();
      if (a.i < 0) return;
      if (a.i === 0) ponerOrigen(null);
      cambiar(a.i, { corte: true });
      avisar();
    },
    alternarAuto() {
      if (arr.congelada) return auto;
      if (quitaNegro()) return auto;
      auto = !auto;
      const r = relojes.get(actual().clave);
      if (r && r.auto !== auto) r.alternarAuto();
      avisar();
      return auto;
    },
    /** pantalla en negro (B o punto): la alterna; cualquier otro mando solo la quita */
    alternarNegro() {
      if (arr.congelada) return;
      negro = !negro;
      avisar();
    },
  };

  return {
    ...mandos,
    /** una orden de la vista de presentador; `para` = la ventana a la que va (las demás no la obedecen) */
    orden(o: Orden, para?: string) {
      if (para !== undefined && para !== id) return;
      const f = { siguiente: mandos.siguiente, anterior: mandos.anterior, inicio: mandos.inicio, fin: mandos.fin, reiniciar: mandos.reiniciar, negro: mandos.alternarNegro, auto: mandos.alternarAuto }[o];
      f?.();
    },
    get id() {
      return id;
    },
    get negro() {
      return negro;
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
      if (arr.congelada) return;
      const p = posicionDelHash(hash, RECORRIDO);
      // un hash que no es de la presentación (escrito a mano): se vuelve a escribir el bueno
      if (!p) return void publicar();
      if (p.i === pos.i && p.beat === pos.beat) return;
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
        const b = RECORRIDO[capa.i].beats[reloj.n - 1];
        for (let k = Math.ceil(((b.delay ?? 0) + b.dur) / 0.1) + 1; k > 0; k--) reloj.paso(0.1);
      }
      if (capa.papel === "actual") activar(capa);
      else if (capa.entra) programarEntrada(capa);
      else if (arrancarAuto && capa.i === 0) {
        // automático: el gancho ya está montado debajo de la pantalla inicial; entra en cuanto se pinte
        arrancarAuto = false;
        capa.entra = true;
        capa.corte = true;
        programarEntrada(capa);
      }
    },
    alBeat(clave: number, beat: number) {
      const a = actual();
      // el aviso de montaje llega antes que el reloj: la posición la publica `activar`
      if (a.clave !== clave || !relojes.has(clave)) return;
      publicar();
      // primer avance de la presentación (el clic del gancho, o su encadenado en automático): arranca el reloj
      if (!arr.congelada && origen === null && (a.i > 0 || beat > 0)) {
        ponerOrigen(entorno.pared());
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
      cancelarEntrada();
      soltarPrecarga();
    },
  };
}
