/**
 * Errores de los tres campos de Verificar antes de enviar, sin React (se prueban en `campos.test.ts`).
 * La forma del folio la deja `normalizarFolio` (`folio.ts`).
 */
import { CUENTA_CEA_RE, CURP_RE, FOLIO_RE } from "@/lib/arco/types";

export type Field = "folio" | "curp" | "cuenta";
export const FIELDS: Field[] = ["folio", "curp", "cuenta"];

/** Largo de la CURP (Instructivo Normativo de SEGOB). Una más larga se rechaza: nunca se recorta. */
export const CURP_LARGO = 18;

/**
 * `v.curp` es la que se va a enviar: la escrita o la que el trámite en curso guarda en memoria
 * (`memoria-curp.ts`). Vacía solo si no hay ninguna de las dos.
 */
export function validar(v: Record<Field, string>): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (!FOLIO_RE.test(v.folio)) e.folio = "El folio tiene la forma SEJ-2026-3f9a1c7e5b2d (12 caracteres al final, 0–9 y a–f).";
  if (!v.curp) e.curp = "Escribe la CURP.";
  else if (v.curp.length > CURP_LARGO) e.curp = `La CURP lleva ${CURP_LARGO} caracteres y esta tiene ${v.curp.length}. Revisa que no sobre ninguno.`;
  else if (!CURP_RE.test(v.curp)) e.curp = "Esa CURP no tiene un formato válido. Revisa sus 18 caracteres.";
  if (v.cuenta && !CUENTA_CEA_RE.test(v.cuenta)) e.cuenta = "La cuenta tiene entre 6 y 12 dígitos.";
  return e;
}
