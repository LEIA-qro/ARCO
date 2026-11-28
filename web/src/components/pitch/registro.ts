/**
 * Registro central de escenas. NO SE EDITA: cada momento registra las suyas en
 * `escenas/<momento>/index.ts`, así las nueve ramas se fusionan sin conflictos.
 * registro.test.ts revisa que cada id exista en escenas.json, que su momento sea el de su carpeta y
 * que no haya duplicados.
 */
import type { Escena, MomentoPitch } from "./tipos";
import { escenas as gancho } from "./escenas/gancho";
import { escenas as problema } from "./escenas/problema";
import { escenas as queEs } from "./escenas/que-es";
import { escenas as solucion } from "./escenas/solucion";
import { escenas as consulta } from "./escenas/consulta";
import { escenas as bloqueo } from "./escenas/bloqueo";
import { escenas as valor } from "./escenas/valor";
import { escenas as piloto } from "./escenas/piloto";
import { escenas as cierre } from "./escenas/cierre";
import { escenas as ficha } from "./escenas/ficha";

export const POR_MOMENTO: Record<MomentoPitch, readonly Escena[]> = { gancho, problema, "que-es": queEs, solucion, consulta, bloqueo, valor, piloto, cierre, ficha };

export const ESCENAS: readonly Escena[] = Object.values(POR_MOMENTO).flat();

export function escenaPorId(id: string): Escena | undefined {
  return ESCENAS.find((e) => e.id === id);
}
