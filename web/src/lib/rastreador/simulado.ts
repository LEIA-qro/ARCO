/**
 * Rastreador simulado: el backend aún no tiene el endpoint (issue #26). Los registros de abajo
 * tienen la forma de una entrada de bitácora (con `tx_id`, `officer_ref` y `subject_pseudonym`)
 * y `proyectar()` los reduce a lo que puede ver el ciudadano, igual que lo hará cada nodo.
 * Solo datos sintéticos: CURPs de `MOCK_APPLICANTS`, que empiezan con `XX`.
 */
import { MOCK_APPLICANTS } from "../arco/mock";
import type { NodeId } from "../arco/types";
import { contactoDe } from "./contactos";
import type { AcuseDenuncia, Denuncia } from "./denuncia";
import { ErrorRastreador, type ConsultaCiudadana, type Identificacion } from "./tipos";
import { normalizarCurp, ordenarConsultas } from "./textos";

/** Forma de una entrada de bitácora en el nodo custodio (lo que el ciudadano NO ve completo). */
interface RegistroBitacora {
  tx_id: string;
  ts: string;
  requester: NodeId;
  custodian: NodeId;
  officer_ref: string;
  subject_pseudonym: string;
  purpose_code: string;
  /** el nodo manda el nombre del predicado; puede llegar uno que esta web aún no conoce */
  predicate: string;
  legal_basis: string | null;
  decision: "allow" | "deny";
}

/** `legal_basis` de config/global_config.yaml, dicho en palabras. */
const FUNDAMENTO =
  "Ley de Protección de Datos Personales de Querétaro, arts. 16, 63 y 64, y las Reglas de Operación del programa.";

const TRAMITES: Record<string, string> = { "SEJUVE-JUVENTUDES-2026": "Juventudes 2026" };

/**
 * Qué ve la persona titular en "Qué preguntó" (issue #76): el tema de la pregunta, con el mismo
 * detalle si se respondió o si se bloqueó, y nunca el sí o el no. Solo salen etiquetas de esta
 * lista cerrada; un predicado que no esté aquí usa `PREGUNTA_GENERICA`, nunca texto de la petición.
 */
export const PREGUNTAS: Readonly<Record<string, string>> = {
  edad_en_rango: "si cumples la edad del programa",
  cuenta_activa_en_municipio: "si tienes una cuenta de agua activa en Querétaro",
  adeudo_refrendo_vehicular: "si debes el refrendo vehicular",
  // nombre que usan las escenas del pitch para la misma pregunta
  sin_adeudos: "si debes el refrendo vehicular",
};
export const PREGUNTA_GENERICA = "sobre un dato tuyo";

export function preguntaDe(predicate: string): string {
  return Object.hasOwn(PREGUNTAS, predicate) ? PREGUNTAS[predicate] : PREGUNTA_GENERICA;
}

/** Folios de ejemplo (el comprobante que entrega la dependencia). */
export const EJEMPLOS = {
  conBloqueo: { curp: MOCK_APPLICANTS.elegible.curp, folio: "JUV26-00412", nombre: "Con un intento bloqueado" },
  conConsultas: { curp: MOCK_APPLICANTS.fueraDeRango.curp, folio: "JUV26-00413", nombre: "Con consultas" },
  vacio: { curp: MOCK_APPLICANTS.inexistente.curp, folio: "JUV26-00414", nombre: "Nadie ha consultado" },
} as const;

export type Ejemplo = keyof typeof EJEMPLOS;

const SEJUVE_RC = { requester: "sejuve", custodian: "registro_civil", purpose_code: "SEJUVE-JUVENTUDES-2026", predicate: "edad_en_rango" } as const;
const SEJUVE_CEA = { requester: "sejuve", custodian: "cea", purpose_code: "SEJUVE-JUVENTUDES-2026", predicate: "cuenta_activa_en_municipio" } as const;

const BITACORA: Record<string, RegistroBitacora[]> = {
  [EJEMPLOS.conBloqueo.curp]: [
    { ...SEJUVE_RC, tx_id: "4f2a9c1b7e0d4a6f9b3c2d1e0f8a7b6c", ts: "2026-11-27T10:42:00-06:00", officer_ref: "sejuve:op:0142", subject_pseudonym: "rc:5d0c8e2a91f4", legal_basis: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II", decision: "allow" },
    { ...SEJUVE_CEA, tx_id: "a81d03e6c2b94f57a0e1d9c8b7f6e5d4", ts: "2026-11-27T10:43:00-06:00", officer_ref: "sejuve:op:0142", subject_pseudonym: "cea:77b1a0c4e9d2", legal_basis: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II", decision: "allow" },
    { requester: "sejuve", custodian: "finanzas", purpose_code: "SEJUVE-JUVENTUDES-2026", predicate: "adeudo_refrendo_vehicular", tx_id: "c3e7f9a2d4b6481e9f0a1b2c3d4e5f60", ts: "2026-11-27T11:15:00-06:00", officer_ref: "sejuve:op:0199", subject_pseudonym: "fin:0a9e3b7c2d1f", legal_basis: null, decision: "deny" },
  ],
  [EJEMPLOS.conConsultas.curp]: [
    { ...SEJUVE_RC, tx_id: "7b0e5d2c9a1f4e3d8c6b5a4f3e2d1c0b", ts: "2026-11-24T09:05:00-06:00", officer_ref: "sejuve:op:0107", subject_pseudonym: "rc:e41f0b9d3a2c", legal_basis: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II", decision: "allow" },
    { ...SEJUVE_CEA, tx_id: "2d9f6a1c8e3b4d7f0a5c9e2b6d1f8a3c", ts: "2026-11-24T09:06:00-06:00", officer_ref: "sejuve:op:0107", subject_pseudonym: "cea:1c8d4f0e7a3b", legal_basis: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II", decision: "allow" },
  ],
  [EJEMPLOS.vacio.curp]: [],
};

const FOLIOS: Record<string, string> = Object.fromEntries(Object.values(EJEMPLOS).map((e) => [e.curp, e.folio]));

/** Reduce una entrada de bitácora a lo que puede ver el ciudadano (matriz §4 nota 9). */
export function proyectar(r: RegistroBitacora): ConsultaCiudadana {
  return {
    clave: r.tx_id.slice(-6),
    referencia: r.tx_id.slice(0, 8).toUpperCase(),
    fecha: r.ts,
    solicitante: r.requester,
    custodio: r.custodian,
    tramite: TRAMITES[r.purpose_code] ?? "un trámite de la dependencia",
    pregunta: preguntaDe(r.predicate),
    fundamento: r.legal_basis ? FUNDAMENTO : null,
    desenlace: r.decision === "allow" ? "respondio" : "bloqueada",
  };
}

export interface OpcionesSimulado {
  latenciaMs?: number;
  /** simula que el servicio no contesta */
  fallar?: boolean;
}

export function crearSimulado({ latenciaMs = 700, fallar = false }: OpcionesSimulado = {}) {
  return async function buscar({ curp, folio }: Identificacion): Promise<ConsultaCiudadana[]> {
    if (latenciaMs) await new Promise((r) => setTimeout(r, latenciaMs));
    if (fallar) throw new ErrorRastreador("CONEXION");
    const c = normalizarCurp(curp);
    const f = folio.trim().toUpperCase();
    // CURP desconocida y folio equivocado responden igual: no revela si la CURP existe
    if (!FOLIOS[c] || FOLIOS[c] !== f) throw new ErrorRastreador("IDENTIFICACION");
    return ordenarConsultas((BITACORA[c] ?? []).map(proyectar));
  };
}

// ---------------------------------------------------------------- denuncia

export interface OpcionesDenunciaSimulada {
  latenciaMs?: number;
  /** cuántos envíos fallan antes de aceptar uno (para probar el reintento) */
  fallos?: number;
  ahora?: () => Date;
}

/** Folio de demostración: "DEMO-" y 8 caracteres al azar. Nunca parece uno real. */
function folioDemo(): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = new Uint8Array(8);
  crypto.getRandomValues(b);
  const s = [...b].map((x) => abc[x % abc.length]).join("");
  return `DEMO-${s.slice(0, 4)}-${s.slice(4)}`;
}

/**
 * Denuncia simulada: no hay endpoint (issue #26), así que no sale nada del navegador. Contesta con
 * un acuse marcado como `simulada`; la UI dice que no se envió a ninguna autoridad.
 */
export function crearDenunciaSimulada({ latenciaMs = 900, fallos = 0, ahora = () => new Date() }: OpcionesDenunciaSimulada = {}) {
  let pendientes = fallos;
  return async function presentar(d: Denuncia, solicitante: NodeId): Promise<AcuseDenuncia> {
    if (latenciaMs) await new Promise((r) => setTimeout(r, latenciaMs));
    if (pendientes > 0) {
      pendientes--;
      throw new ErrorRastreador("CONEXION");
    }
    if (!d.referencia || !d.motivo || !d.contacto.valor) throw new Error("denuncia incompleta");
    return { folio: folioDemo(), recibida: ahora().toISOString(), turnadaA: contactoDe(solicitante).unidad, simulada: true };
  };
}
