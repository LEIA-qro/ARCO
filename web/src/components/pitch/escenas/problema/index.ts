/**
 * Escenas del momento «problema». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`problema-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { problemaA } from "./problema-a";
import { problemaB } from "./problema-b";
import { problemaC } from "./problema-c";
import { problemaD } from "./problema-d";
import { problemaE } from "./problema-e";

export const escenas: Escena[] = [problemaA, problemaB, problemaC, problemaD, problemaE];
