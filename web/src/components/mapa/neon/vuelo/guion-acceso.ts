/**
 * Guion del mapa de Acceso (/acceso/): el flujo real de ARCO, en bucle, con la maqueta y el lenguaje del
 * recorrido de Alondra (arcos, pines, rótulos). Sustituye al recorrido aleatorio por las 17 sedes
 * (partitura.ts): aquí solo hablan SEJUVE y los tres custodios; las otras 13 están, discretas, sin tráfico.
 *
 * Todo es función pura del reloj `t` (segundos desde que carga la página): mismo `t`, mismo cuadro.
 *
 * - Entrada (una sola vez): el estado completo y la cámara baja a la zona de las sedes.
 * - Vuelta (se repite sin fin, alternando A y B):
 *   1. SEJUVE pregunta a Registro Civil. En A responde un sí firmado (verde, ✓); en B un "no" firmado
 *      (trazo punteado, gris claro, ○ y la palabra NO). Nunca rojo: un "no" es una respuesta válida.
 *   2. SEJUVE pregunta a CEA: sí firmado.
 *   3. SEJUVE pregunta a la Secretaría de Finanzas: la consulta llega, Finanzas la rechaza por política
 *      (rojo, solo aquí), no hay vuelta y las dos sedes anotan el rechazo en su bitácora (un pulso breve
 *      en los dos pines y la leyenda "EN BITÁCORA").
 *   4. Resumen en la zona; las marcas se borran despacio y empieza la siguiente vuelta.
 * - La cámara nunca salta: cada tramo se funde con el siguiente y una deriva lenta la mantiene en
 *   movimiento. La vuelta termina en el mismo encuadre en que empieza.
 *
 * La bitácora no guarda el valor del sí/no: el valor solo lo lleva la respuesta a SEJUVE. Por eso la
 * palabra SÍ/NO va en el custodio que la firma y en la marca de SEJUVE, nunca como "bitácora: sí".
 */
import type { Area } from "../../camara";
import { clamp01 } from "../../escena";
import { FASE } from "@/components/acceso/partitura/simulacion";
import { fundir, lente } from "./camara";
import { tomasGuion, type TomaGuion } from "./camara-guion";
import { PROTAGONISTAS, TENUE } from "./guion-neon";
import { conexion, llegada, suave, VUELO, type Vuelo } from "./partitura";
import { ids, SEDES_VUELO, type SedeVuelo } from "./sedes-vuelo";

/** las fases de una consulta guardan las proporciones de la simulación, estiradas: es el fondo de un formulario */
export const ESTIRA_ACCESO = 2.0;
export const FA = {
  bajada: FASE.bajada * ESTIRA_ACCESO,
  subida: FASE.subida * ESTIRA_ACCESO,
  fin: FASE.fin * ESTIRA_ACCESO,
} as const;
/** una consulta con respuesta, del despegue a que la respuesta asentó */
export const DUR_RESPUESTA = FA.fin + 0.9;
/** una consulta rechazada: el rojo tiene que leerse */
export const DUR_RECHAZO = FA.bajada + 3.0;
/** al terminar, la consulta se retira (sus arcos se apagan) */
export const RETIRO = 1.0;
/** la cámara va hacia la siguiente consulta antes de que salga */
export const LEAD = 1.4;
/** el resumen en la zona; en su último `FUNDIDO` las marcas se borran */
export const RESUMEN = 2.8;
export const FUNDIDO = 1.0;
/** cuánto dura en SEJUVE la marca del rechazo (la de Finanzas se queda hasta el resumen) */
export const BREVE = 2.6;
/** pulso de bitácora: duración de cada anillo y desfase entre los dos anillos */
export const PULSO = { dur: 1.3, desfase: 0.4 } as const;

/** entrada: el estado quieto y el descenso a la zona */
export const T_GENERAL = 1.4;
export const T_INTRO = T_GENERAL + 3.0;

export type Custodio = "registro_civil" | "cea" | "finanzas";
export type Respuesta = "si" | "no" | "rechazo";
/** tono semántico: se traduce a color en el pintor (tokens --ok, --blocked y uno neutro para el "no") */
export type Tono = "pulso" | "ok" | "no" | "blocked";

export interface ConsultaAcceso {
  destino: Custodio;
  respuesta: Respuesta;
  /** segundos desde el inicio de la vuelta */
  inicio: number;
  dur: number;
  pregunta: Vuelo;
  /** null cuando Finanzas rechaza: no hay vuelta */
  vuelta: Vuelo | null;
}

function plan(respuestas: readonly [Custodio, Respuesta][]): ConsultaAcceso[] {
  let cursor = LEAD;
  return respuestas.map(([destino, respuesta]) => {
    const inicio = cursor;
    const dur = respuesta === "rechazo" ? DUR_RECHAZO : DUR_RESPUESTA;
    cursor += dur + RETIRO + LEAD;
    const pregunta: Vuelo = { ...conexion("sejuve", destino), firma: false, inicio, duracion: FA.bajada, signo: respuesta === "rechazo" ? "bloqueo" : "" };
    const vuelta: Vuelo | null =
      respuesta === "rechazo" ? null : { ...conexion(destino, "sejuve"), firma: true, inicio: inicio + FA.subida, duracion: FA.fin - FA.subida, signo: "firma" };
    return { destino, respuesta, inicio, dur, pregunta, vuelta };
  });
}

/** vuelta A: los dos custodios firman sí; vuelta B: Registro Civil firma un "no" */
export const VUELTAS: readonly (readonly ConsultaAcceso[])[] = [
  plan([["registro_civil", "si"], ["cea", "si"], ["finanzas", "rechazo"]]),
  plan([["registro_civil", "no"], ["cea", "si"], ["finanzas", "rechazo"]]),
];
const ULTIMA = VUELTAS[0][VUELTAS[0].length - 1];
/** de vuelta en la zona con el resultado de las tres consultas */
export const T_RESUMEN_LOCAL = ULTIMA.inicio + ULTIMA.dur + RETIRO + LEAD;
/** duración de una vuelta */
export const VUELTA = T_RESUMEN_LOCAL + RESUMEN;
/** el bucle completo (A + B): a partir de T_INTRO, `t` y `t + PERIODO` dan el mismo cuadro */
export const PERIODO = VUELTA * VUELTAS.length;

/** dónde cae `t`: en la entrada o en la vuelta `k` (local `u`) */
export function instanteAcceso(t: number): { entrada: true; u: number } | { entrada: false; k: number; u: number; consultas: readonly ConsultaAcceso[] } {
  if (t < T_INTRO) return { entrada: true, u: Math.max(0, t) };
  const x = t - T_INTRO;
  const k = Math.floor(x / VUELTA);
  return { entrada: false, k, u: x - k * VUELTA, consultas: VUELTAS[k % VUELTAS.length] };
}

/* ------------------------------------------------------------------ arcos */

export interface ArcoAcceso {
  vuelo: Vuelo;
  edad: number;
  sostener: number;
  tono: Tono;
  /** trazo punteado: el "no" firmado */
  punteado: boolean;
  destino: Custodio;
}

/** arcos visibles en `t`: la pregunta (cian; rojo al final si se rechaza) y, si hay, la respuesta */
export function arcosAcceso(t: number): ArcoAcceso[] {
  const m = instanteAcceso(t);
  if (m.entrada) return [];
  const out: ArcoAcceso[] = [];
  for (const c of m.consultas) {
    const sostenerP = c.vuelta ? FA.subida - FA.bajada : c.dur - FA.bajada;
    const edadP = m.u - c.inicio;
    if (edadP >= 0 && edadP <= c.pregunta.duracion + sostenerP + VUELO.estela) {
      out.push({ vuelo: c.pregunta, edad: edadP, sostener: sostenerP, tono: "pulso", punteado: false, destino: c.destino });
    }
    if (c.vuelta) {
      const edadR = m.u - (c.inicio + FA.subida);
      const sostenerR = c.dur - FA.fin;
      if (edadR >= 0 && edadR <= c.vuelta.duracion + sostenerR + VUELO.estela) {
        const no = c.respuesta === "no";
        out.push({ vuelo: c.vuelta, edad: edadR, sostener: sostenerR, tono: no ? "no" : "ok", punteado: no, destino: c.destino });
      }
    }
  }
  return out;
}

/* ------------------------------------------------------------------ luces y marcas */

export interface MarcaAcceso {
  forma: "visto" | "anillo" | "raya";
  tono: Tono;
}
export interface LuzAcceso {
  id: SedeVuelo;
  color: string;
  /** enciende el edificio y el pin */
  fuerza: number;
  /** opacidad del pin y su rótulo */
  tenue: number;
  marca: MarcaAcceso | null;
  sub: { texto: string; tono: Tono } | null;
  /** opacidad de la marca y la segunda línea (entran y salen sin salto) */
  realce: number;
}

/** la palabra bajo el custodio con resultado y la forma del pin (no solo el color) */
export const LEYENDA_ACCESO: Record<Respuesta, { marca: MarcaAcceso; texto: string }> = {
  si: { marca: { forma: "visto", tono: "ok" }, texto: "SÍ · FIRMADO" },
  no: { marca: { forma: "anillo", tono: "no" }, texto: "NO · FIRMADO" },
  rechazo: { marca: { forma: "raya", tono: "blocked" }, texto: "RECHAZÓ · EN BITÁCORA" },
};
/** lo que anota SEJUVE en su bitácora cuando la consulta se rechaza (breve) */
export const LEYENDA_SEJUVE_RECHAZO = "RECHAZADA · EN BITÁCORA";

const entra = (x: number, dur = 0.35) => suave(x / dur);

/** 0 = estado completo (ciudad plana), 1 = de cerca */
export function cercaniaAcceso(t: number): number {
  if (t < T_GENERAL) return 0;
  if (t < T_INTRO) return curva((t - T_GENERAL) / (T_INTRO - T_GENERAL));
  return 1;
}
export function alturasAcceso(t: number, grupos = 7): Float32Array {
  const k = cercaniaAcceso(t);
  const out = new Float32Array(grupos);
  for (let i = 0; i < grupos; i++) out[i] = suave(k * 1.3 - i * 0.05);
  return out;
}
export const relieveAcceso = (t: number) => suave(cercaniaAcceso(t) * 1.2);

/** foco (0–1) en la consulta en curso: las 13 sedes ajenas bajan un poco más */
function foco(u: number, consultas: readonly ConsultaAcceso[]) {
  let k = 0;
  for (const c of consultas) {
    const t0 = c.inicio - LEAD * 0.5, t1 = c.inicio + c.dur + RETIRO;
    if (u >= t0 && u < t1) k = Math.max(k, Math.min(1, (u - t0) / 0.6, (t1 - u) / 0.6));
  }
  return k;
}

/** luz de cada sede en `t`, en el orden de `ids` (como la piden los volúmenes) */
export function lucesAcceso(t: number): LuzAcceso[] {
  const m = instanteAcceso(t);
  const base = (id: SedeVuelo): LuzAcceso => ({
    id, color: SEDES_VUELO[id].color, fuerza: 0, tenue: PROTAGONISTAS.includes(id) ? 1 : TENUE.otras, marca: null, sub: null, realce: 0,
  });
  const luces = ids.map(base);
  const de = (id: SedeVuelo) => luces[ids.indexOf(id)];
  const sejuve = de("sejuve");
  if (m.entrada) {
    sejuve.fuerza = 0.35 * cercaniaAcceso(t);
    return luces;
  }
  const { u, consultas } = m;
  // al final del resumen todo se borra despacio: la vuelta siguiente empieza limpia
  const borrado = 1 - suave((u - (VUELTA - FUNDIDO)) / FUNDIDO);
  const kf = foco(u, consultas);
  for (const l of luces) if (!PROTAGONISTAS.includes(l.id)) l.tenue = TENUE.otras + (TENUE.otrasEnFoco - TENUE.otras) * kf;

  let fuerzaSejuve = 0.35;
  consultas.forEach((c, i) => {
    const a = u - c.inicio;
    const cu = de(c.destino);
    const siguiente = consultas[i + 1]?.inicio ?? VUELTA - FUNDIDO;
    // SEJUVE se enciende justo antes de despachar y se apaga mientras la pregunta viaja
    if (a >= -0.3) fuerzaSejuve = Math.max(fuerzaSejuve, a < 0 ? suave((a + 0.3) / 0.3) : 1 - suave(a / VUELO.apagar));
    // el custodio se enciende cuando llega la pregunta y queda a media luz con su resultado
    if (a >= 0) {
      let f = llegada(suave(clamp01(a / c.pregunta.duracion)));
      const fin = c.dur + RETIRO;
      if (a > fin) f = Math.max(0.45, 1 - suave((a - fin) / 0.8) * 0.55);
      cu.fuerza = f * borrado;
    }
    // el resultado en el custodio: al firmar (sale la respuesta) o al rechazar (llega la pregunta)
    const decide = c.vuelta ? FA.subida : FA.bajada;
    if (a >= decide) {
      const ley = LEYENDA_ACCESO[c.respuesta];
      cu.marca = ley.marca;
      cu.sub = { texto: ley.texto, tono: ley.marca.tono };
      cu.realce = Math.min(entra(a - decide), borrado);
    }
    if (c.vuelta) {
      // la respuesta llega a SEJUVE: su pin recibe la misma forma (✓ o ○), hasta la siguiente consulta
      const r = u - (c.inicio + FA.subida);
      if (r >= 0) {
        const sostiene = c.vuelta.duracion + (c.dur - FA.fin);
        fuerzaSejuve = Math.max(fuerzaSejuve, llegada(suave(clamp01(r / c.vuelta.duracion))) * (1 - suave((r - sostiene) / RETIRO)));
      }
      const llego = r - c.vuelta.duracion;
      if (llego >= 0 && u < siguiente + 0.6) {
        sejuve.marca = LEYENDA_ACCESO[c.respuesta].marca;
        sejuve.sub = null;
        sejuve.realce = Math.min(entra(llego), 1 - suave((u - siguiente) / 0.6), borrado);
      }
    } else {
      // rechazo: SEJUVE anota en su bitácora, sin respuesta de vuelta; la marca dura poco
      const x = a - FA.bajada;
      if (x >= 0 && x < BREVE + 0.7) {
        sejuve.marca = LEYENDA_ACCESO.rechazo.marca;
        sejuve.sub = { texto: LEYENDA_SEJUVE_RECHAZO, tono: "blocked" };
        sejuve.realce = Math.min(entra(x), 1 - suave((x - BREVE) / 0.7));
        fuerzaSejuve = Math.max(fuerzaSejuve, 0.7 * Math.min(entra(x), 1 - suave((x - BREVE) / 0.7)));
      }
    }
  });
  sejuve.fuerza = fuerzaSejuve;
  return luces;
}

/** pulsos de bitácora (anillos que se abren) en las dos sedes cuando Finanzas rechaza */
export function pulsosAcceso(t: number): { id: SedeVuelo; edad: number }[] {
  const m = instanteAcceso(t);
  if (m.entrada) return [];
  const out: { id: SedeVuelo; edad: number }[] = [];
  for (const c of m.consultas) {
    if (c.vuelta) continue;
    for (const desfase of [0, PULSO.desfase]) {
      const x = m.u - c.inicio - FA.bajada - desfase;
      if (x >= 0 && x < PULSO.dur) out.push({ id: c.destino, edad: x }, { id: "sejuve", edad: x });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ cámara */

export type Plano = { tipo: "estado" } | { tipo: "zona" } | { tipo: "par"; destino: Custodio; sesgo: number };
interface Clave {
  t: number;
  e: Plano;
}
const SESGO = 0.14;
/** cuánto se acerca la cámara al par SEJUVE–custodio desde la zona (1 = la toma del par del inicio) */
export const ACERCA = 0.55;

/** claves de una vuelta (tiempo local): empieza y termina en la zona */
export const CLAVES_VUELTA: readonly Clave[] = [
  { t: 0, e: { tipo: "zona" } },
  ...VUELTAS[0].flatMap((c): Clave[] => [
    { t: c.inicio, e: { tipo: "par", destino: c.destino, sesgo: -SESGO } },
    // sigue a la ida y se asienta en el destino mientras decide
    { t: c.inicio + FA.bajada + 0.4, e: { tipo: "par", destino: c.destino, sesgo: SESGO } },
    // acompaña la vuelta (o se queda en el rechazo)
    { t: c.inicio + (c.vuelta ? FA.fin : c.dur), e: { tipo: "par", destino: c.destino, sesgo: c.vuelta ? -SESGO : SESGO * 0.5 } },
    { t: c.inicio + c.dur + RETIRO, e: { tipo: "par", destino: c.destino, sesgo: c.vuelta ? -SESGO : SESGO * 0.5 } },
  ]),
  { t: T_RESUMEN_LOCAL, e: { tipo: "zona" } },
  { t: VUELTA, e: { tipo: "zona" } },
];

/** ease in-out cúbica: velocidad cero en cada clave, sin cambio brusco */
function curva(x: number) {
  const q = clamp01(x);
  return q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
}

/** tramo de cámara en `t`: de `a` a `b` con avance suavizado `s` */
export function tramoAcceso(t: number): { a: Plano; b: Plano; s: number } {
  if (t < T_GENERAL) return { a: { tipo: "estado" }, b: { tipo: "estado" }, s: 0 };
  if (t < T_INTRO) return { a: { tipo: "estado" }, b: { tipo: "zona" }, s: curva((t - T_GENERAL) / (T_INTRO - T_GENERAL)) };
  const { u } = instanteAcceso(t) as { u: number };
  for (let i = 0; i < CLAVES_VUELTA.length - 1; i++) {
    const k0 = CLAVES_VUELTA[i], k1 = CLAVES_VUELTA[i + 1];
    if (u >= k0.t && u < k1.t) return { a: k0.e, b: k1.e, s: curva((u - k0.t) / (k1.t - k0.t)) };
  }
  return { a: { tipo: "zona" }, b: { tipo: "zona" }, s: 0 };
}

/** las tomas para un área (se calculan una vez por tamaño): las del guion del inicio, más suaves */
export function tomasAcceso(area: Area) {
  const g = tomasGuion(area);
  const cache = new Map<string, TomaGuion>();
  const de = (e: Plano): TomaGuion => {
    if (e.tipo === "estado") return g.estado;
    if (e.tipo === "zona") return g.zona;
    const clave = `${e.destino}:${e.sesgo}`;
    let t = cache.get(clave);
    if (!t) {
      const par = g.de(e);
      // en un panel angosto el par queda muy cerca de los bordes: se acerca menos
      const k = area.w < area.h * 0.7 ? ACERCA * 0.45 : ACERCA;
      t = { ...fundir(g.zona, par, k), giro: g.zona.giro + (par.giro - g.zona.giro) * k };
      cache.set(clave, t);
    }
    return t;
  };
  return { de };
}

/**
 * Deriva lenta (giro, inclinación, distancia) que mantiene viva la toma sin marear. Sus periodos dividen
 * `PERIODO`, así que el bucle se repite exacto; se apaga en el estado (el plano general es cenital).
 */
export function deriva(t: number) {
  const k = cercaniaAcceso(t);
  const w = (2 * Math.PI) / PERIODO;
  return {
    giro: k * 2.4 * Math.sin(3 * w * t),
    inclinacion: k * 1.6 * Math.sin(2 * w * t + 1),
    distancia: 1 + k * 0.03 * Math.sin(4 * w * t + 2),
  };
}

/** toma en `t`: el tramo del guion más la deriva */
export function tomaAcceso(tomas: ReturnType<typeof tomasAcceso>, t: number): TomaGuion {
  const { a, b, s } = tramoAcceso(t);
  const A = tomas.de(a), B = tomas.de(b);
  const f = fundir(A, B, s);
  const d = deriva(t);
  return {
    ...f,
    distancia: f.distancia * d.distancia,
    inclinacion: Math.max(0, f.inclinacion + d.inclinacion),
    giro: A.giro + (B.giro - A.giro) * s + d.giro,
  };
}

export function prepararCamaraAcceso(area: Area) {
  const tomas = tomasAcceso(area);
  return (t: number) => {
    const k = tomaAcceso(tomas, t);
    return lente(area, k.giro, k);
  };
}

/* ------------------------------------------------------------------ fases e instantes */

export type FaseAcceso =
  | "estado" | "descenso" | "zona" | "pregunta" | "decision"
  | "respuesta-si" | "respuesta-no" | "firmado-si" | "firmado-no"
  | "rechazo" | "retiro" | "resumen";

/** fase legible (para `data-fase` y pruebas): cambia unas pocas veces por consulta, nunca por cuadro */
export function faseAcceso(t: number): FaseAcceso {
  if (t < T_GENERAL) return "estado";
  if (t < T_INTRO) return "descenso";
  const m = instanteAcceso(t);
  if (m.entrada) return "estado";
  for (const c of m.consultas) {
    const x = m.u - c.inicio;
    if (x < 0 || x >= c.dur + RETIRO) continue;
    if (x < FA.bajada) return "pregunta";
    if (!c.vuelta) return x < c.dur ? "rechazo" : "retiro";
    if (x < FA.subida) return "decision";
    if (x < FA.fin) return c.respuesta === "no" ? "respuesta-no" : "respuesta-si";
    if (x < c.dur) return c.respuesta === "no" ? "firmado-no" : "firmado-si";
    return "retiro";
  }
  return m.u >= T_RESUMEN_LOCAL - LEAD && m.u > ULTIMA.inicio ? "resumen" : "zona";
}

const [RC, CEA, FIN] = VUELTAS[0];
/** instantes del bucle para revisión (`?t=`) y pruebas */
export const MOMENTOS_ACCESO = {
  estado: 0.7,
  descenso: T_GENERAL + 1.6,
  pregunta: T_INTRO + RC.inicio + FA.bajada * 0.6,
  decision: T_INTRO + RC.inicio + FA.bajada + 0.35,
  si: T_INTRO + RC.inicio + FA.fin + 0.35,
  cea: T_INTRO + CEA.inicio + FA.fin + 0.35,
  /** vuelta B: Registro Civil firma un "no" */
  no: T_INTRO + VUELTA + RC.inicio + FA.fin + 0.35,
  llegadaFinanzas: T_INTRO + FIN.inicio + FA.bajada - 0.12,
  rechazo: T_INTRO + FIN.inicio + FA.bajada + 0.55,
  resumen: T_INTRO + T_RESUMEN_LOCAL + 0.6,
  /** el empalme de la vuelta A con la B */
  empalme: T_INTRO + VUELTA,
} as const;

/** el cuadro fijo del modo quieto / movimiento reducido: el resumen de la vuelta A, legible */
export const T_QUIETO_ACCESO = MOMENTOS_ACCESO.resumen;
