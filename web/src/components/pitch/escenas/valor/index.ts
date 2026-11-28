/**
 * Escenas del momento «valor». El equipo de este momento edita SOLO esta carpeta: un archivo por
 * escena (`valor-x.tsx`) y esta lista. Nadie más toca registro.ts.
 * Piezas propias del momento: `paquete.ts` (paquete de evidencia guionizado, sin red ni store) y
 * `riesgo.tsx` (el expediente y las dependencias de valor-g, valor-h y valor-i).
 */
import type { Escena } from "../../tipos";
import { valorA } from "./valor-a";
import { valorB } from "./valor-b";
import { valorC } from "./valor-c";
import { valorD } from "./valor-d";
import { valorE } from "./valor-e";
import { valorF } from "./valor-f";
import { valorG } from "./valor-g";
import { valorH } from "./valor-h";
import { valorI } from "./valor-i";

export const escenas: Escena[] = [valorA, valorB, valorC, valorD, valorE, valorF, valorG, valorH, valorI];
