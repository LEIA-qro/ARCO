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
import { pilotoG } from "./piloto-g";
import { pilotoH } from "./piloto-h";
import { pilotoI } from "./piloto-i";
import { pilotoJ } from "./piloto-j";

export const escenas: Escena[] = [pilotoA, pilotoB, pilotoC, pilotoD, pilotoE, pilotoF, pilotoG, pilotoH, pilotoI, pilotoJ];
