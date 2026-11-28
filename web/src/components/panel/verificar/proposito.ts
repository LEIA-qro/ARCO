import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";
import type { NodeId } from "@/lib/arco/types";

/**
 * Con qué programa (purpose_code) verifica la sesión. Sale de `sesion.purpose_codes` (login real o
 * modo demo). Sin ninguno, el formulario se deshabilita: el nodo rechazaría la consulta.
 */
export interface Proposito {
  codigos: string[];
  /** el que se usa al entrar; null si la cuenta no tiene programas */
  inicial: string | null;
  deshabilitado: boolean;
  /** hay más de uno: se muestra un selector */
  elegible: boolean;
}

export function propositoDe(codes: readonly string[] | null | undefined): Proposito {
  const codigos = [...new Set((codes ?? []).filter((c) => typeof c === "string" && c.trim() !== ""))];
  return { codigos, inicial: codigos[0] ?? null, deshabilitado: codigos.length === 0, elegible: codigos.length > 1 };
}

const CAMPO: Record<"curp" | "cuenta_cea", string> = { curp: "la CURP", cuenta_cea: "la cuenta CEA" };

/** Qué salió hacia el custodio según la política firmada del programa: "Se envió solo la CURP, cifrada." */
export function enviado(custodio: NodeId, purpose: string | null): string | null {
  const p = CONFIG_FIRMADA.policies.find((x) => x.custodian === custodio && x.purpose_code === purpose);
  if (!p || p.subject_fields.length === 0) return null;
  return `Se envió solo ${p.subject_fields.map((f) => CAMPO[f]).join(" y ")}, cifrada.`;
}
