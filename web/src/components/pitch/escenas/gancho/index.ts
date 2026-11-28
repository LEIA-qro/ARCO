/**
 * Escenas del momento «gancho». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`gancho-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { ganchoA } from "./gancho-a";

export const escenas: Escena[] = [ganchoA];
