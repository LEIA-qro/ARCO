/**
 * Escenas del momento «valor». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`valor-x.tsx`) y esta lista. Nadie más toca registro.ts.
 * Piezas propias del momento: `paquete.ts` (paquete de evidencia guionizado, sin red ni store).
 */
import type { Escena } from "../../tipos";
import { valorA } from "./valor-a";
import { valorB } from "./valor-b";
import { valorC } from "./valor-c";
import { valorD } from "./valor-d";
import { valorE } from "./valor-e";
import { valorF } from "./valor-f";

export const escenas: Escena[] = [valorA, valorB, valorC, valorD, valorE, valorF];
