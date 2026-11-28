/**
 * Escenas del momento «bloqueo». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`bloqueo-x.tsx`) y esta lista. Nadie más toca registro.ts.
 */
import type { Escena } from "../../tipos";
import { bloqueoB } from "./bloqueo-b";

export const escenas: Escena[] = [bloqueoB];
