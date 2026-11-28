"use client";
/**
 * La página real `/panel/verificar/` para el arnés: su cuerpo (`VerifyWorkbench`, la vista completa
 * de la operadora) con un `VerifyController` hecho del estado del guion, y su comprobante.
 *
 * Por qué no `VerifyPage`: su estado sale de `useVerify()`, que al enviar corre la simulación con
 * esperas reales, ids al azar y la hora del momento. No se puede congelar con `?t=` ni regresar. De
 * `VerifyPage` solo queda fuera el `div` del margen de la página, que se repite aquí tal cual.
 *
 * El titular del resultado lo calcula el `summarize` del producto con las filas del guion: lo que se
 * lee («Una consulta se bloqueó», «2 requisitos confirmados…») es texto del producto, no del pitch.
 */
import type { CustodianId, CustodianOutcome } from "@/components/panel/lib/api";
import { maskCurp } from "@/components/panel/lib/curp";
import { shortHex } from "@/components/panel/lib/sha256";
import { summarize, type Field, type Row, type VerifyController } from "@/components/panel/verificar/use-verify";
import { ReceiptSheet, VerifyWorkbench } from "@/components/panel/verificar/verify-view";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";

type Permitida = Extract<CustodianOutcome, { status: "allow" }>;

/**
 * Datos de prueba, los mismos del producto en simulación: la solicitante sintética elegible
 * (`MOCK_APPLICANTS`, CURP que empieza con XX) y las transacciones que el rastreador simulado
 * (`lib/rastreador/simulado.ts`) le enseña a esa persona en `/mis-datos/`.
 */
export const TRAMITE = {
  folio: "SEJ-2026-7c41d09ab3e6",
  curp: MOCK_APPLICANTS.elegible.curp,
  cuenta: MOCK_APPLICANTS.elegible.cuenta_cea,
} as const;

const TX = {
  registro_civil: "4f2a9c1b7e0d4a6f9b3c2d1e0f8a7b6c",
  cea: "a81d03e6c2b94f57a0e1d9c8b7f6e5d4",
  finanzas: "c3e7f9a2d4b6481e9f0a1b2c3d4e5f60",
} as const;

/** horas fijas (las del rastreador simulado: 27 nov 2026, 10:42 y 10:43): mismo `?t=`, mismo cuadro */
const FIRMADO = { registro_civil: Date.parse("2026-11-27T10:42:58-06:00"), cea: Date.parse("2026-11-27T10:43:00-06:00") } as const;
const VIGENCIA_MS = 600_000;

/** Un «sí» como el de la simulación del panel: misma forma de aserción, firma de relleno, marcado `simulated`. */
export function siSimulado(custodio: CustodianId): Permitida {
  const key = custodio === "registro_civil" ? "edad_en_rango_18_29" : "cuenta_activa_en_municipio";
  const iat = FIRMADO[custodio] / 1000;
  const cuerpo = btoa(JSON.stringify({ iss: custodio, in_reply_to: TX[custodio], result: { [key]: true }, iat, exp: iat + VIGENCIA_MS / 1000 })).replace(/=+$/, "");
  return {
    status: "allow",
    value: true,
    key,
    tx_id: TX[custodio],
    assertion: `eyJhbGciOiJFZERTQSJ9.${cuerpo}.${shortHex(TX[custodio] + custodio, 43)}`,
    signedAt: FIRMADO[custodio],
    expiresAt: FIRMADO[custodio] + VIGENCIA_MS,
    simulated: true,
  };
}

export interface GuionVerificar {
  /** lo escrito hasta ahora en cada campo */
  folio: string;
  curp: string;
  cuenta: string;
  /** el botón «Verificar» se ve oprimido */
  oprimido?: boolean;
  /** ya se envió: aparecen las filas */
  enviada?: boolean;
  /** qué custodios ya contestaron su «sí» firmado */
  si?: Partial<Record<CustodianId, boolean>>;
  /**
   * Consulta a la Secretaría de Finanzas, que no es de este trámite: `consultando` (salió, sin
   * respuesta todavía) o `bloqueada` (Finanzas la rechazó por política: no hay dato de vuelta).
   *
   * La página real solo pregunta a Registro Civil y a CEA; no tiene control para preguntar a
   * Finanzas. Aquí se le agrega al resultado real una tercera fila con el mismo desenlace `deny` que
   * el producto pinta cuando un custodio rechaza por política (`/panel/verificar/?estado=politica`).
   */
  finanzas?: "consultando" | "bloqueada" | null;
}

const nada = () => {};
const nadaAsync = async () => {};

export function controladorGuion(g: GuionVerificar, programa: string | null): VerifyController {
  const rows: Row[] = [];
  if (g.enviada) {
    for (const c of ["registro_civil", "cea"] as const) rows.push({ custodian: c, step: g.si?.[c] ? 3 : 1, outcome: g.si?.[c] ? siSimulado(c) : null });
    // `finanzas` no es un `CustodianId` del formulario: la fila real solo usa su nombre y su desenlace
    if (g.finanzas) rows.push({ custodian: "finanzas" as CustodianId, step: g.finanzas === "bloqueada" ? 3 : 1, outcome: g.finanzas === "bloqueada" ? { status: "deny", code: "POLICY_NO_PURPOSE", tx_id: TX.finanzas } : null });
  }
  const contestadas = rows.filter((r) => r.outcome);
  const tramiteListo = rows.length > 0 && rows.slice(0, 2).every((r) => r.outcome);
  return {
    folio: g.folio,
    folioConsultado: tramiteListo ? g.folio : null,
    // al mostrar el resultado el panel saca la CURP del campo y enseña la enmascarada
    curp: tramiteListo ? "" : g.curp,
    cuenta: g.cuenta,
    scripted: null,
    errors: {},
    phase: rows.length === 0 ? "editando" : tramiteListo ? "listo" : "consultando",
    rows,
    failure: null,
    // mientras Finanzas no contesta sigue el titular del trámite; al contestar, el del producto para esas filas
    summary: tramiteListo ? summarize(contestadas) : null,
    curpMasked: tramiteListo ? maskCurp(g.curp) : null,
    curpRetenida: tramiteListo,
    tramiteId: null,
    registra: false,
    reviewMarked: false,
    pressing: Boolean(g.oprimido),
    purpose: programa,
    setPurpose: nada,
    setField: nada as (f: Field, v: string) => void,
    newFolio: nada,
    submit: nadaAsync,
    reset: nada,
    markForReview: nada,
    typeInto: nadaAsync,
    press: nadaAsync,
  };
}

/** El cuerpo de `/panel/verificar/` (lo que `VerifyPage` pone dentro del shell), con el controlador del guion. */
export function CuerpoVerificar({ c, codigos }: { c: VerifyController; codigos: string[] }) {
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      {/* sin ayudas de operación: fuera «Generar folio», «Datos de ejemplo» y la cuota (el producto las conserva) */}
      <VerifyWorkbench c={c} codigos={codigos} sinAyudas />
    </div>
  );
}

/** El comprobante real de una respuesta, abierto y cerrado por el guion dentro de la página (`flotante` del arnés). */
export function Comprobante({ custodio, abierto, contenedor }: { custodio: CustodianId; abierto: boolean; contenedor: HTMLElement }) {
  return <ReceiptSheet c={custodio} o={siSimulado(custodio)} open={abierto} onOpenChange={nada} contenedor={contenedor} />;
}

/** selectores de lo que el cursor toca en la página de Verificar (para `usePuntos`) */
export const SEL_VERIFICAR = {
  barra: "[data-slot=sidebar-trigger]",
  folio: "#v-folio",
  curp: "#v-curp",
  cuenta: "#v-cuenta",
  verificar: 'form button[type="submit"]',
  comprobante: "section[aria-label=Resultado] li:first-child button",
  cerrar: "[data-slot=sheet-content] [data-slot=sheet-close]",
} as const;

/** el anillo de `focus-visible` del producto (ui/input.tsx) sobre el campo que el guion está escribiendo (la página es `inert`) */
export const ANILLO: Record<Field, string> = {
  folio: "[&_#v-folio]:border-ring [&_#v-folio]:ring-2 [&_#v-folio]:ring-ring [&_#v-folio]:ring-offset-2 [&_#v-folio]:ring-offset-background",
  curp: "[&_#v-curp]:border-ring [&_#v-curp]:ring-2 [&_#v-curp]:ring-ring [&_#v-curp]:ring-offset-2 [&_#v-curp]:ring-offset-background",
  cuenta: "[&_#v-cuenta]:border-ring [&_#v-cuenta]:ring-2 [&_#v-cuenta]:ring-ring [&_#v-cuenta]:ring-offset-2 [&_#v-cuenta]:ring-offset-background",
};
