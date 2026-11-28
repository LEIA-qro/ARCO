/**
 * Escenas del momento «bloqueo». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`bloqueo-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { bloqueoA } from "./bloqueo-a";
import { bloqueoB } from "./bloqueo-b";
import { bloqueoC } from "./bloqueo-c";
import { bloqueoD } from "./bloqueo-d";
import { bloqueoE } from "./bloqueo-e";
import { bloqueoF } from "./bloqueo-f";

export const escenas: Escena[] = [bloqueoA, bloqueoB, bloqueoC, bloqueoD, bloqueoE, bloqueoF];
