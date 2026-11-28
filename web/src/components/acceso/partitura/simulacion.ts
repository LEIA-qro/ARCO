/**
 * Simulación determinista de la partitura: todo sale del reloj de simulación `t` (segundos).
 * Misma `t` → mismo dibujo. No hay estado acumulado, así que pausar (pestaña oculta) o congelar
 * (movimiento reducido) es simplemente dejar de avanzar `t`.
 *
 * Cada puntada usa la forma de los eventos reales (`HubEvent`): `query_out` baja de SEJUVE al carril
 * del custodio, `query_in` decide en ese carril, `allow` / `deny` sube de regreso. Solo metadatos.
 */
import type { NodeId, PredicateName } from "@/lib/arco/types";

export type Carril = "directorio" | NodeId;
export const CARRILES: readonly Carril[] = ["directorio", "sejuve", "registro_civil", "cea", "finanzas"];

export interface Puntada {
  id: string;
  /** momento del query_out (s de simulación) */
  t: number;
  custodio: Exclude<NodeId, "sejuve">;
  predicado: PredicateName;
  bloqueada: boolean;
  /** índice de escena a la que pertenece */
  escena: number;
}

export type TipoEscena = "permitida" | "fuera_de_rango" | "ataque";
export const ROTACION: readonly TipoEscena[] = ["permitida", "fuera_de_rango", "ataque"];

/** segundos por escena */
export const SLOT = 6;
/** fases de una puntada, en segundos desde query_out */
export const FASE = { bajada: 0.55, decision: 0.65, subida: 0.9, fin: 1.45 } as const;

export function tipoEscena(k: number): TipoEscena {
  return ROTACION[((k % ROTACION.length) + ROTACION.length) % ROTACION.length];
}

export function puntadasDeEscena(k: number): Puntada[] {
  const t0 = k * SLOT + 0.4;
  switch (tipoEscena(k)) {
    case "permitida":
      return [
        { id: `${k}-rc`, t: t0, custodio: "registro_civil", predicado: "edad_en_rango", bloqueada: false, escena: k },
        { id: `${k}-cea`, t: t0 + 2.8, custodio: "cea", predicado: "cuenta_activa_en_municipio", bloqueada: false, escena: k },
      ];
    case "fuera_de_rango":
      return [{ id: `${k}-rc`, t: t0, custodio: "registro_civil", predicado: "edad_en_rango", bloqueada: false, escena: k }];
    case "ataque":
      return [{ id: `${k}-fin`, t: t0, custodio: "finanzas", predicado: "adeudo_refrendo_vehicular", bloqueada: true, escena: k }];
  }
}

/** Puntadas que ya empezaron y siguen dentro de la ventana [t - ventana, t]. */
export function puntadasVisibles(t: number, ventana: number): Puntada[] {
  const desde = Math.floor((t - ventana) / SLOT) - 1;
  const hasta = Math.floor(t / SLOT);
  const out: Puntada[] = [];
  for (let k = Math.max(0, desde); k <= hasta; k++) {
    for (const p of puntadasDeEscena(k)) if (p.t <= t && p.t >= t - ventana - 2) out.push(p);
  }
  return out;
}

/** Escena en curso (la del texto al pie). */
export function escenaActual(t: number): number {
  return Math.max(0, Math.floor((t - 0.4) / SLOT));
}

/** Conteos reales de lo que lleva dibujado la simulación desde t = 0. */
export function conteos(t: number) {
  let firmadas = 0;
  let bloqueadas = 0;
  const hasta = Math.floor(t / SLOT);
  for (let k = 0; k <= hasta; k++) {
    for (const p of puntadasDeEscena(k)) {
      if (p.t + FASE.subida > t) continue;
      if (p.bloqueada) bloqueadas++;
      else firmadas++;
    }
  }
  return { firmadas, bloqueadas };
}

export const FRASES: Record<TipoEscena, { texto: string; meta: string }> = {
  permitida: {
    texto: "SEJUVE preguntó a Registro Civil y a CEA. Regresaron dos respuestas firmadas; ningún dato salió de su carril.",
    meta: "SEJUVE → Registro Civil, CEA · SEJUVE · Juventudes 2026 · A.5.14 A.8.15 A.8.24",
  },
  fuera_de_rango: {
    texto: "Otra consulta a Registro Civil. Desde aquí no se sabe si fue sí o no: solo que la respuesta va firmada.",
    meta: "SEJUVE → Registro Civil · Verificación de edad · A.5.14 A.5.34",
  },
  ataque: {
    texto: "SEJUVE pidió a la Secretaría de Finanzas el adeudo de refrendo vehicular sin finalidad registrada. Se detuvo en la frontera y quedó en las dos bitácoras.",
    meta: "SEJUVE → Secretaría de Finanzas · POLICY_NO_PURPOSE · A.5.15 A.8.16",
  },
};
