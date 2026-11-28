/**
 * Escenas del momento «piloto». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`piloto-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { pilotoA } from "./piloto-a";
import { pilotoB } from "./piloto-b";
import { pilotoC } from "./piloto-c";
import { pilotoD } from "./piloto-d";
import { pilotoE } from "./piloto-e";
import { pilotoF } from "./piloto-f";

export const escenas: Escena[] = [pilotoA, pilotoB, pilotoC, pilotoD, pilotoE, pilotoF];
