/**
 * Catálogo de las 47 opciones de escena (copia recortada de web/src/components/pitch/escenas.json, que
 * vive fuera de web/). Se regenera con `node scripts/pitch-catalogo.mjs`; catalogo.test.ts falla si se
 * desfasa.
 */
import datos from "./catalogo.json";
import type { MomentoPitch, TipoEscena } from "./tipos";

export interface OpcionCatalogo {
  id: string;
  nombre: string;
  tipo: TipoEscena;
  se_ve: string;
  recomendada: boolean;
}

export interface MomentoCatalogo {
  id: MomentoPitch;
  titulo: string;
  ventana: string;
  opciones: OpcionCatalogo[];
}

export const CATALOGO = datos.momentos as MomentoCatalogo[];

export function opcionPorId(id: string): { momento: MomentoCatalogo; opcion: OpcionCatalogo } | null {
  for (const momento of CATALOGO) {
    const opcion = momento.opciones.find((o) => o.id === id);
    if (opcion) return { momento, opcion };
  }
  return null;
}
