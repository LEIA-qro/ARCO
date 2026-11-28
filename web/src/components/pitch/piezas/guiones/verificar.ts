/**
 * Controlador guionizado de Verificar: el mismo `VerifyController` que usan VerifyForm y VerifyResult
 * del panel, pero hecho de un estado fijo. Sin red, sin timers, sin store: los manejadores no hacen
 * nada. La escena calcula el estado en cada cambio del guion (`useDiscreto`) y se lo pasa.
 *
 * Datos de prueba: CURP sintética (empieza con XX), folio y cuenta inventados.
 */
import type { CustodianId, CustodianOutcome } from "@/components/panel/lib/api";
import { maskCurp } from "@/components/panel/lib/curp";
import type { Field, Phase, Row, Summary, VerifyController } from "@/components/panel/verificar/use-verify";
import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";

/** el programa real de la configuración firmada con el que SEJUVE pregunta a Registro Civil y CEA */
export const PROGRAMA_SEJUVE = CONFIG_FIRMADA.policies.find((p) => p.requester === "sejuve" && p.custodian === "registro_civil")?.purpose_code ?? null;

export const DATOS_PRUEBA = {
  folio: "SEJ-2026-3f9a1c7e5b2d",
  curp: "XXGA040312MQTRRN07",
  cuenta: "100200300",
} as const;

export interface EstadoVerificar {
  folio?: string;
  curp?: string;
  cuenta?: string;
  /** campo que el guion está escribiendo */
  escribiendo?: Field | null;
  /** el botón se ve oprimido */
  oprimido?: boolean;
  fase?: Phase;
  /** desenlace por custodio; `null` = enviada, esperando */
  filas?: Partial<Record<CustodianId, CustodianOutcome | null>>;
  /** hora de la firma (ms epoch): usa `cuadro.ahora` para que sea la hora real (fija al congelar) */
  firmado?: number;
}

/** un "sí" firmado de prueba (la aserción es texto de relleno: aquí no se verifica nada) */
export function siFirmado(custodio: CustodianId, firmado: number): CustodianOutcome {
  return {
    status: "allow",
    value: true,
    key: custodio === "registro_civil" ? "edad_18_29" : "residencia_qro",
    tx_id: custodio === "registro_civil" ? "7c1e0b5a9d3f4e2a8b6c0d1e2f3a4b5c" : "2b9d4f6a8c0e1a3b5d7f9e1c3a5b7d9f",
    assertion: "eyJhbGciOiJFZERTQSJ9.simulacion-del-pitch.sin-firma-real",
    signedAt: firmado,
  };
}

const nada = () => {};
const nadaAsync = async () => {};

export function controladorVerificar(e: EstadoVerificar): VerifyController {
  const filas = e.filas ?? {};
  const rows: Row[] = (Object.keys(filas) as CustodianId[]).map((c) => ({ custodian: c, step: filas[c] ? 3 : 1, outcome: filas[c] ?? null }));
  const listas = rows.length > 0 && rows.every((r) => r.outcome);
  const todasSi = listas && rows.every((r) => r.outcome?.status === "allow" && r.outcome.value);
  const summary: Summary | null = todasSi ? { tone: "ok", title: "Requisitos de edad y residencia confirmados", detail: "", short: "confirmado" } : null;
  const fase: Phase = e.fase ?? (rows.length === 0 ? "editando" : listas ? "listo" : "consultando");
  const enResultado = rows.length > 0;
  return {
    // al mostrar el resultado el panel borra la CURP y enseña la enmascarada
    folio: e.folio ?? "",
    folioConsultado: enResultado ? (e.folio ?? null) : null,
    curp: enResultado ? "" : (e.curp ?? ""),
    cuenta: e.cuenta ?? "",
    scripted: e.escribiendo ?? null,
    errors: {},
    phase: fase,
    rows,
    failure: null,
    summary,
    curpMasked: enResultado && e.curp ? maskCurp(e.curp) : null,
    curpRetenida: enResultado && Boolean(e.curp),
    tramiteId: null,
    registra: false,
    reviewMarked: false,
    pressing: Boolean(e.oprimido),
    purpose: PROGRAMA_SEJUVE,
    setPurpose: nada,
    setField: nada,
    newFolio: nada,
    submit: nadaAsync,
    reset: nada,
    markForReview: nada,
    typeInto: nadaAsync,
    press: nadaAsync,
  };
}
