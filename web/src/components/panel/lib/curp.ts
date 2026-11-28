/**
 * CURP enmascarada para mostrar después del resultado. Solo deja el prefijo sintético `XX` y los
 * dos últimos caracteres: ni iniciales ni fecha de nacimiento. `XXAA050312HQTRRS01` → `XX····01`.
 */
export function maskCurp(curp: string): string {
  const c = curp.trim().toUpperCase();
  if (c.length < 4) return "····";
  return `${c.startsWith("XX") ? "XX" : ""}····${c.slice(-2)}`;
}
