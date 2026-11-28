/**
 * Errores de los tres campos de Verificar antes de enviar, sin React (se prueban en `campos.test.ts`).
 * La forma del folio la deja `normalizarFolio` (`folio.ts`).
 */
import { CUENTA_CEA_RE, CURP_RE, FOLIO_RE } from "@/lib/arco/types";

export type Field = "folio" | "curp" | "cuenta";
export const FIELDS: Field[] = ["folio", "curp", "cuenta"];

/**
 * `curpBorrada`: ya hubo un resultado y la CURP se borró del estado al mostrarlo (el campo enseña la
 * enmascarada y parece lleno). Vacía en ese caso no es un error de formato: hay que escribirla otra vez.
 */
export function validar(v: Record<Field, string>, curpBorrada = false): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (!FOLIO_RE.test(v.folio)) e.folio = "El folio tiene la forma SEJ-2026-3f9a1c7e5b2d (12 caracteres al final, 0–9 y a–f).";
  if (!v.curp && curpBorrada) e.curp = "Escribe la CURP otra vez: se borra al mostrar el resultado.";
  else if (!CURP_RE.test(v.curp)) e.curp = "Esa CURP no tiene un formato válido. Revisa sus 18 caracteres.";
  if (v.cuenta && !CUENTA_CEA_RE.test(v.cuenta)) e.cuenta = "La cuenta tiene entre 6 y 12 dígitos.";
  return e;
}
