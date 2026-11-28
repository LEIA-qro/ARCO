/**
 * Escenas del momento «cierre». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`cierre-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { cierreA } from "./cierre-a";
import { cierreB } from "./cierre-b";
import { cierreC } from "./cierre-c";
import { cierreD } from "./cierre-d";
import { cierreE } from "./cierre-e";
import { cierreF } from "./cierre-f";

export const escenas: Escena[] = [cierreA, cierreB, cierreC, cierreD, cierreE, cierreF];
