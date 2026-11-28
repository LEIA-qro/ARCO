/**
 * Las 7 dependencias del mapa. Coordenadas de doc/design/mapa/dependencias.json (Nominatim / OSM y
 * pines de sitios oficiales; confianza baja o media, ver DEPENDENCIAS.md). Solo siglas en texto: sin
 * logos ni escudo.
 *
 * Las 7 sedes caben en una caja de ~9 × 5 km dentro de la capital; a escala estatal son un solo punto.
 * Por eso cada una se ancla en su punto real y se levanta en un tallo hasta una "cabeza" en el aire:
 * las cabezas se abren en abanico por encima del mapa, cada una a distinta altura, y los saltos vuelan
 * entre cabezas. El abanico no finge geografía: las cabezas se reparten para que cada salto de SEJUVE
 * salga en una dirección distinta (Finanzas al oeste, CEA hacia abajo, Registro Civil al este) y las
 * tres de presencia ocupan el cuerpo vacío del estado. El tallo es la línea guía al punto real.
 */
import type { NodeId } from "@/lib/arco/types";
import { aPlano } from "./queretaro";

export type SedeId = NodeId | "usebeq" | "ameq" | "dif";

export interface Sede {
  id: SedeId;
  /** siglas tal como se escriben en el mapa (Registro Civil y Finanzas no tienen siglas de uso común) */
  siglas: string;
  lat: number;
  lon: number;
  /** consulta: quien pregunta · custodio: protagonista de los saltos · presencia: solo está */
  papel: "consulta" | "custodio" | "presencia";
  /** cabeza respecto al centro del grupo, en pantalla a k = 1 y pose de reposo: dx a la derecha, alto hacia arriba */
  abanico: { dx: number; alto: number };
  rotulo: "izq" | "der" | "arriba";
}

export const SEDES: readonly Sede[] = [
  { id: "cea", siglas: "CEA", lat: 20.55875, lon: -100.41429, papel: "custodio", abanico: { dx: -40, alto: 82 }, rotulo: "izq" },
  { id: "finanzas", siglas: "FINANZAS", lat: 20.59077, lon: -100.39643, papel: "custodio", abanico: { dx: -170, alto: 201 }, rotulo: "izq" },
  { id: "sejuve", siglas: "SEJUVE", lat: 20.62041, lon: -100.39708, papel: "consulta", abanico: { dx: 70, alto: 280 }, rotulo: "arriba" },
  { id: "registro_civil", siglas: "REGISTRO CIVIL", lat: 20.59559, lon: -100.39338, papel: "custodio", abanico: { dx: 300, alto: 223 }, rotulo: "der" },
  { id: "dif", siglas: "DIF", lat: 20.59476, lon: -100.39055, papel: "presencia", abanico: { dx: 450, alto: 146 }, rotulo: "der" },
  { id: "usebeq", siglas: "USEBEQ", lat: 20.56511, lon: -100.36951, papel: "presencia", abanico: { dx: 610, alto: 270 }, rotulo: "der" },
  { id: "ameq", siglas: "AMEQ", lat: 20.58536, lon: -100.39137, papel: "presencia", abanico: { dx: 560, alto: 78 }, rotulo: "der" },
];

export const SEDE = Object.fromEntries(SEDES.map((s) => [s.id, s])) as Record<SedeId, Sede>;

/** punto real de cada sede en el plano del mapa */
export const ANCLA = Object.fromEntries(SEDES.map((s) => [s.id, aPlano(s.lat, s.lon)])) as Record<SedeId, { x: number; y: number }>;

/** centro del grupo de sedes (en la capital) */
export const CENTRO = {
  x: SEDES.reduce((a, s) => a + ANCLA[s.id].x, 0) / SEDES.length,
  y: SEDES.reduce((a, s) => a + ANCLA[s.id].y, 0) / SEDES.length,
};
