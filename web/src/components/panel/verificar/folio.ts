/**
 * Folio como lo escribe la operadora → forma de `FOLIO_RE` (`SEJ-2026-3f9a1c7e5b2d`): prefijo en
 * mayúsculas y sufijo en minúsculas, sin espacios. No inventa ni corrige caracteres.
 */
export function normalizarFolio(v: string): string {
  const t = v.replace(/\s/g, "").slice(0, 21);
  const corte = t.indexOf("-", t.indexOf("-") + 1);
  if (t.indexOf("-") < 0 || corte < 0) return t.toUpperCase();
  return t.slice(0, corte).toUpperCase() + t.slice(corte).toLowerCase();
}
