/**
 * Escenas del momento «ficha»: la ficha técnica que se queda en pantalla después del cierre, durante las
 * preguntas. No cuenta en los 3:00: la presentación la encadena como anexo (`presentacion/secuencia.ts`).
 */
import type { Escena } from "../../tipos";
import { fichaA } from "./ficha-a";

export const escenas: Escena[] = [fichaA];
