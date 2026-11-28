/**
 * Escenas del momento «gancho». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`gancho-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { ganchoA } from "./gancho-a";
import { ganchoB } from "./gancho-b";
import { ganchoC } from "./gancho-c";
import { ganchoD } from "./gancho-d";
import { ganchoE } from "./gancho-e";
import { ganchoF } from "./gancho-f";

export const escenas: Escena[] = [ganchoA, ganchoB, ganchoC, ganchoD, ganchoE, ganchoF];
