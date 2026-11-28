/**
 * Parámetros de URL del pitch (se leen una vez, en el cliente):
 * - `?t=<s>`      congela la escena en ese segundo de su línea de tiempo (capturas)
 * - `?beat=<N>`   arranca en el beat N (en vivo)
 * - `?auto=1`     corre sola: no espera al presentador, espera `hold` segundos
 * - `?pitch=<s>`  con `?t=`: segundos de presentación que marcan los contadores globales
 * - `?tema=claro|oscuro`  lo aplica layout.tsx y el laboratorio (por omisión oscuro)
 * - `?zonas=1`    dibuja el margen seguro de 96 px encima del lienzo
 * - `?movimiento=reducido`  fuerza prefers-reduced-motion (revisión)
 */
export interface ParametrosPitch {
  t: number | null;
  beat: number | null;
  auto: boolean;
  pitch: number | null;
  zonas: boolean;
  reducido: boolean;
}

const num = (v: string | null): number | null => {
  if (v === null || v.trim() === "") return null;
  const x = Number(v);
  return Number.isFinite(x) && x >= 0 ? x : null;
};

export function leerParametros(search: string): ParametrosPitch {
  const q = new URLSearchParams(search);
  const beat = num(q.get("beat"));
  return {
    t: num(q.get("t")),
    beat: beat === null ? null : Math.floor(beat),
    auto: q.get("auto") === "1",
    pitch: num(q.get("pitch")),
    zonas: q.get("zonas") === "1",
    reducido: q.get("movimiento") === "reducido",
  };
}

const CLAVE_ORIGEN = "arco.pitch.origen";

/** ms epoch del primer avance de la presentación en esta pestaña (try/catch: el almacenamiento puede faltar) */
export function leerOrigenPitch(): number | null {
  try {
    const v = Number(sessionStorage.getItem(CLAVE_ORIGEN));
    return Number.isFinite(v) && v > 0 ? v : null;
  } catch {
    return null;
  }
}

let origenEnMemoria: number | null = null;

export function origenPitch(): number | null {
  return origenEnMemoria ?? leerOrigenPitch();
}

export function marcarOrigenPitch(ms: number) {
  if (origenPitch() !== null) return;
  origenEnMemoria = ms;
  try {
    sessionStorage.setItem(CLAVE_ORIGEN, String(ms));
  } catch {
    /* sin almacenamiento: queda en memoria */
  }
}

export function reiniciarOrigenPitch() {
  origenEnMemoria = null;
  try {
    sessionStorage.removeItem(CLAVE_ORIGEN);
  } catch {
    /* nada */
  }
}
