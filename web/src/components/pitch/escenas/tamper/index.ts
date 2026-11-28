/**
 * Escenas del momento «tamper». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`tamper-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { tamperA } from "./tamper-a";
import { tamperB } from "./tamper-b";
import { tamperC } from "./tamper-c";
import { tamperD } from "./tamper-d";
import { tamperE } from "./tamper-e";

export const escenas: Escena[] = [tamperA, tamperB, tamperC, tamperD, tamperE];
