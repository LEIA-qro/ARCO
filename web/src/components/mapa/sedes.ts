/**
 * Las 7 dependencias del mapa, en su ubicación real. Coordenadas de web/src/components/mapa/dependencias.json
 * (Nominatim / OSM y pines de sitios oficiales; confianza baja o media, ver DEPENDENCIAS.md). Solo
 * siglas en texto: sin logos ni escudo.
 *
 * Las 7 caben en una caja de ~9 × 5 km dentro de la capital; a escala estatal son un punto. No se
 * sacan de su sitio: la cámara se acerca hasta que se separan solas (ver camara.ts).
 */
import type { NodeId } from "@/lib/arco/types";
import { aPlano } from "./queretaro";

export type SedeId = NodeId | "usebeq" | "ameq" | "dif";
export type Lado = "der" | "izq" | "arriba" | "abajo";

export interface Sede {
  id: SedeId;
  /** siglas tal como se escriben en el mapa (Registro Civil y Finanzas no tienen siglas de uso común) */
  siglas: string;
  lat: number;
  lon: number;
  /** consulta: quien pregunta · custodio: protagonista de los saltos · presencia: solo está */
  papel: "consulta" | "custodio" | "presencia";
  /** lados donde se prueba el rótulo, en orden de preferencia (el primero que no choque gana) */
  lados: readonly Lado[];
}

export const SEDES: readonly Sede[] = [
  { id: "sejuve", siglas: "SEJUVE", lat: 20.62041, lon: -100.39708, papel: "consulta", lados: ["arriba", "izq", "abajo", "der"] },
  { id: "registro_civil", siglas: "REGISTRO CIVIL", lat: 20.59559, lon: -100.39338, papel: "custodio", lados: ["izq", "arriba", "abajo", "der"] },
  { id: "cea", siglas: "CEA", lat: 20.55875, lon: -100.41429, papel: "custodio", lados: ["izq", "abajo", "der", "arriba"] },
  { id: "finanzas", siglas: "SECRETARÍA DE FINANZAS", lat: 20.59077, lon: -100.39643, papel: "custodio", lados: ["der", "abajo", "arriba", "izq"] },
  { id: "dif", siglas: "DIF", lat: 20.59476, lon: -100.39055, papel: "presencia", lados: ["der", "arriba", "abajo", "izq"] },
  { id: "ameq", siglas: "AMEQ", lat: 20.58536, lon: -100.39137, papel: "presencia", lados: ["der", "abajo", "izq", "arriba"] },
  { id: "usebeq", siglas: "USEBEQ", lat: 20.56511, lon: -100.36951, papel: "presencia", lados: ["der", "abajo", "arriba", "izq"] },
];

/** punto real de cada sede en el plano del mapa */
export const ANCLA = Object.fromEntries(SEDES.map((s) => [s.id, aPlano(s.lat, s.lon)])) as Record<SedeId, { x: number; y: number }>;

/** las 4 de la demo */
export const DEMO: readonly SedeId[] = ["sejuve", "registro_civil", "cea", "finanzas"];
