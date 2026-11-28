/**
 * El guion de consultas (guion.ts) contado con el lenguaje del recorrido de Acceso: los mismos arcos,
 * pines, rótulos y luces de edificio, pero gobernados por el instante `tc` del guion viejo en lugar del
 * recorrido aleatorio. Mismo `tc`, mismo cuadro: todo aquí son funciones puras del instante.
 *
 * Por consulta (tiempos de guion.ts, `F` en segundos desde que sale):
 * - 0 → F.bajada: la pregunta vuela de SEJUVE al custodio (pulso cian).
 * - Registro Civil y CEA: el custodio decide y en F.subida sale la respuesta firmada (verde), que llega a
 *   SEJUVE en F.fin. El custodio queda con la marca de firmado y SEJUVE la muestra mientras dura.
 * - Finanzas: la pregunta SÍ llega y Finanzas la rechaza al llegar (bloqueo por política): el final del
 *   arco y la cabeza se vuelven rojos y el pin queda con la marca de bloqueo. Rojo solo para eso.
 * - Al terminar, cada consulta se retira (sus arcos se apagan) antes de que empiece la siguiente.
 * En el resumen solo quedan los resultados en los pines. Al volver al estado, la ciudad se aplana.
 */
import { CICLO, DUR, F, RETIRO, SOLICITUDES, foco, tramo, type Encuadre, type Solicitud } from "../../guion";
import { clamp01 } from "../../escena";
import { conexion, llegada, suave, VUELO, type EstadoLuz, type Vuelo } from "./partitura";
import { ids, SEDES_VUELO, type SedeVuelo } from "./sedes-vuelo";

/** instante dentro del ciclo */
export const enCiclo = (tc: number) => ((tc % CICLO) + CICLO) % CICLO;

/** las 4 sedes del guion; las otras 13 están presentes pero discretas */
export const PROTAGONISTAS: readonly SedeVuelo[] = ["sejuve", "registro_civil", "cea", "finanzas"];
export const esProtagonista = (id: SedeVuelo) => PROTAGONISTAS.includes(id);

/** opacidad de pines y rótulos de las 13 sedes que no participan */
export const TENUE = { otras: 0.42, otrasEnFoco: 0.26, ajenasEnFoco: 0.5 } as const;

export interface ConsultaNeon {
  s: Solicitud;
  pregunta: Vuelo;
  /** null cuando la consulta se bloquea (Finanzas no responde: rechaza) */
  respuesta: Vuelo | null;
}

export const CONSULTAS: readonly ConsultaNeon[] = SOLICITUDES.map((s) => {
  const ida = conexion("sejuve", s.destino);
  const pregunta: Vuelo = { ...ida, firma: false, inicio: s.inicio, duracion: F.bajada, signo: s.bloqueada ? "bloqueo" : "" };
  if (s.bloqueada) return { s, pregunta, respuesta: null };
  const vuelta = conexion(s.destino, "sejuve");
  const respuesta: Vuelo = { ...vuelta, firma: true, inicio: s.inicio + F.subida, duracion: F.fin - F.subida, signo: "firma" };
  return { s, pregunta, respuesta };
});

export interface ArcoGuion {
  vuelo: Vuelo;
  /** segundos desde que salió */
  edad: number;
  /** segundos que la curva sigue entera tras llegar */
  sostener: number;
}

/**
 * Arcos visibles en `tc`. La pregunta firmada se sostiene hasta que sale la respuesta; la bloqueada,
 * hasta el final de la consulta (el rojo tiene que leerse); la respuesta, hasta el final de la consulta.
 * Después cada curva se apaga en `VUELO.estela`, antes de que salga la siguiente consulta.
 */
export function arcosGuion(tc: number): ArcoGuion[] {
  const t = enCiclo(tc);
  const out: ArcoGuion[] = [];
  for (const { s, pregunta, respuesta } of CONSULTAS) {
    const sostenerP = s.bloqueada ? DUR - F.bajada : F.subida - F.bajada;
    const edadP = t - pregunta.inicio;
    if (edadP >= 0 && edadP <= pregunta.duracion + sostenerP + VUELO.estela) out.push({ vuelo: pregunta, edad: edadP, sostener: sostenerP });
    if (respuesta) {
      const edadR = t - respuesta.inicio;
      const sostenerR = DUR - F.fin;
      if (edadR >= 0 && edadR <= respuesta.duracion + sostenerR + VUELO.estela) out.push({ vuelo: respuesta, edad: edadR, sostener: sostenerR });
    }
  }
  return out;
}

/** 0 = estado completo (ciudad plana), 1 = de cerca (zona o consulta): sigue a la cámara del guion */
export function cercania(tc: number): number {
  const { a, b, s } = tramo(enCiclo(tc));
  const k = (e: Encuadre) => (e.tipo === "estado" ? 0 : 1);
  return k(a) + (k(b) - k(a)) * s;
}

/** altura de cada grupo de edificios (0–1): se levantan escalonados al acercarse y bajan al alejarse */
export function alturasGuion(tc: number, grupos = 7): Float32Array {
  const k = cercania(tc);
  const out = new Float32Array(grupos);
  for (let i = 0; i < grupos; i++) out[i] = suave((k * 1.3 - i * 0.05) / 1.0);
  return out;
}
export const relieveGuion = (tc: number) => suave(cercania(tc) * 1.2);

/**
 * Opacidad de pines y rótulos (0–1). Con el plano general limpio, en el estado completo no hay ninguno
 * (solo el mapa) y aparecen al acercarse la cámara, cuando la ciudad ya se está levantando.
 */
export const marcasGuion = (tc: number, planoLimpio: boolean) => (planoLimpio ? suave((cercania(tc) - 0.35) / 0.5) : 1);

export type Signo = EstadoLuz["signo"];
export interface LuzGuion extends EstadoLuz {
  /** opacidad del pin y su rótulo */
  tenue: number;
}

/** resultado que queda en el pin del custodio desde que decide hasta que el ciclo vuelve a empezar */
function resultado(c: ConsultaNeon, t: number): Signo {
  const a = t - c.s.inicio;
  if (c.s.bloqueada) return a >= F.bajada ? "bloqueo" : "";
  return a >= F.subida ? "firma" : "";
}

/**
 * Luz de cada sede en `tc` (en el orden de `ids`, como la piden los volúmenes): `fuerza` enciende el
 * edificio y el pin, `signo` es la marca del pin (firmado / bloqueo) y `tenue` la opacidad del rótulo.
 */
export function lucesGuion(tc: number): LuzGuion[] {
  const t = enCiclo(tc);
  const k = cercania(t);
  const f = foco(t);
  let sejuve = 0.35 * k;
  let signoSejuve: Signo = "";
  const custodios = new Map<SedeVuelo, { fuerza: number; signo: Signo }>();
  for (const c of CONSULTAS) {
    const a = t - c.s.inicio;
    // SEJUVE se enciende al despachar y se apaga mientras la pregunta viaja
    if (a >= 0) sejuve = Math.max(sejuve, 1 - suave(a / VUELO.apagar));
    let fuerza = 0;
    if (a >= 0) {
      const u = clamp01(a / c.pregunta.duracion);
      fuerza = llegada(suave(u));
      // tras retirarse la consulta, el edificio queda a media luz con su resultado
      const fin = DUR + RETIRO;
      if (a > fin) fuerza = Math.max(0.4, 1 - suave((a - fin) / 0.8) * 0.6);
    }
    custodios.set(c.s.destino, { fuerza, signo: resultado(c, t) });
    if (c.respuesta) {
      const r = t - c.respuesta.inicio;
      const llega = llegada(suave(clamp01(r / c.respuesta.duracion)));
      if (r >= 0 && r < c.respuesta.duracion + (DUR - F.fin) + RETIRO) {
        sejuve = Math.max(sejuve, llega);
        if (r >= c.respuesta.duracion) signoSejuve = "firma";
      }
    }
  }
  return ids.map((id) => {
    const color = SEDES_VUELO[id].color;
    if (id === "sejuve") return { color, fuerza: sejuve, signo: signoSejuve, tenue: 1 };
    const cu = custodios.get(id);
    if (cu) {
      const ajena = f.destino !== null && f.destino !== id;
      return { color, fuerza: cu.fuerza, signo: cu.signo, tenue: ajena ? 1 + (TENUE.ajenasEnFoco - 1) * f.k : 1 };
    }
    return { color, fuerza: 0, signo: "", tenue: TENUE.otras + (TENUE.otrasEnFoco - TENUE.otras) * f.k };
  });
}

/** fase legible del guion (para `data-fase` y pruebas): no cambia en cada cuadro */
export function faseGuion(tc: number): "estado" | "acercamiento" | "zona" | "pregunta" | "decision" | "respuesta" | "bloqueo" | "retiro" | "resumen" | "alejamiento" {
  const t = enCiclo(tc);
  const { a, b } = tramo(t);
  if (a.tipo === "estado" && b.tipo === "estado") return "estado";
  if (a.tipo === "estado") return "acercamiento";
  if (b.tipo === "estado") return "alejamiento";
  for (const c of CONSULTAS) {
    const x = t - c.s.inicio;
    if (x < 0 || x >= DUR + RETIRO) continue;
    if (x < F.bajada) return "pregunta";
    if (c.s.bloqueada) return x < DUR ? "bloqueo" : "retiro";
    if (x < F.subida) return "decision";
    if (x < DUR) return "respuesta";
    return "retiro";
  }
  return t > CONSULTAS[CONSULTAS.length - 1].s.inicio ? "resumen" : "zona";
}
