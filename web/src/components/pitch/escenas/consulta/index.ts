/**
 * Escenas del momento «consulta». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`consulta-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { consultaA } from "./consulta-a";

export const escenas: Escena[] = [consultaA];
