/**
 * Escenas del momento «consulta». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`consulta-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { consultaA } from "./consulta-a";
import { consultaB } from "./consulta-b";
import { consultaC } from "./consulta-c";
import { consultaD } from "./consulta-d";
import { consultaE } from "./consulta-e";
import { consultaF } from "./consulta-f";
import { consultaG } from "./consulta-g";

export const escenas: Escena[] = [consultaA, consultaB, consultaC, consultaD, consultaE, consultaF, consultaG];
