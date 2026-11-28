"use client";
/**
 * Estado y manejadores de la verificación de un solicitante. Lo usan la vista de la operadora y
 * el guion del Modo demo: el guion escribe y oprime con estos mismos manejadores.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { newFolio } from "@/lib/arco/client";
import { normalizarFolio } from "./folio";
import { CUSTODIANS, maskCurp, PURPOSE, verifyApplicant, VerifyFailed, type CustodianId, type CustodianOutcome, type VerifyFailure } from "../lib/api";
import { addTramite, markReview, type TramiteSummary } from "../lib/panel-state";
import { FIELDS, validar, type Field } from "./campos";
import { MemoriaCurp } from "./memoria-curp";

export type { Field };
/** 0 nada · 1 enviada (esperando) · 3 contestada. El 2 ya no se usa: el avance no se mide. */
export type Step = 0 | 1 | 2 | 3;

export interface Row {
  custodian: CustodianId;
  step: Step;
  outcome: CustodianOutcome | null;
}

export type Phase = "editando" | "consultando" | "listo";

export interface Summary {
  tone: "ok" | "revision" | "bloqueado" | "neutro";
  title: string;
  detail: string;
  short: TramiteSummary;
}

/** El titular del resultado según lo que contestó cada custodio. */
export function summarize(rows: Row[]): Summary {
  const o = rows.map((r) => r.outcome);
  const yes = o.filter((x) => x?.status === "allow" && x.value).length;
  const denied = o.filter((x) => x?.status === "deny").length;
  const pending = o.filter((x) => (x?.status === "allow" && !x.value) || x?.status === "unavailable" || x?.status === "skipped").length;
  if (o.some((x) => x?.status === "deny" && x.code === "FOLIO_SUBJECT_MISMATCH")) {
    return { tone: "bloqueado", title: "El folio no corresponde a esta persona", detail: "Revisa el folio. El intento quedó en ambas bitácoras.", short: "bloqueado" };
  }
  if (denied) {
    return { tone: "bloqueado", title: "Una consulta se bloqueó", detail: `${yes} requisito${yes === 1 ? "" : "s"} confirmado${yes === 1 ? "" : "s"}. El bloqueo quedó en ambas bitácoras.`, short: "bloqueado" };
  }
  if (yes === rows.length) return { tone: "ok", title: "Requisitos de edad y residencia confirmados", detail: "", short: "confirmado" };
  return {
    tone: "revision",
    title: `${yes} requisito${yes === 1 ? "" : "s"} confirmado${yes === 1 ? "" : "s"}, ${pending} para revisión documental`,
    detail: "No rechaza la solicitud: lo pendiente se revisa con documentos.",
    short: "revision",
  };
}

export interface VerifyController {
  folio: string;
  curp: string;
  cuenta: string;
  /** campo que el guion está escribiendo (para la etiqueta "capturado por el guion") */
  scripted: Field | null;
  errors: Partial<Record<Field, string>>;
  phase: Phase;
  rows: Row[];
  failure: VerifyFailure | null;
  summary: Summary | null;
  curpMasked: string | null;
  /** la CURP del trámite en curso sigue en memoria (`memoria-curp.ts`): el campo enseña la enmascarada y un reintento la usa */
  curpRetenida: boolean;
  /** folio con el que se consultó el resultado a la vista (el campo se puede editar después) */
  folioConsultado: string | null;
  tramiteId: string | null;
  /** false en el Escenario y el pitch: no escribe en "Mis trámites" ni cuenta en la cuota (ni la frena el límite) */
  registra: boolean;
  reviewMarked: boolean;
  pressing: boolean;
  /** programa con el que se pregunta (de `sesion.purpose_codes`); null = la cuenta no tiene ninguno */
  purpose: string | null;
  setPurpose(p: string | null): void;
  setField(f: Field, v: string): void;
  newFolio(): void;
  submit(): Promise<void>;
  reset(keepFolio?: boolean): void;
  markForReview(): void;
  typeInto(f: Field, text: string, msPerChar?: number): Promise<void>;
  press(): Promise<void>;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function useVerify({ registra = true }: { registra?: boolean } = {}): VerifyController {
  const [folio, setFolio] = useState("");
  const [curp, setCurp] = useState("");
  const [cuenta, setCuenta] = useState("");
  const [scripted, setScripted] = useState<Field | null>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [phase, setPhase] = useState<Phase>("editando");
  const [rows, setRows] = useState<Row[]>([]);
  const [failure, setFailure] = useState<VerifyFailure | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [curpMasked, setCurpMasked] = useState<string | null>(null);
  const [curpRetenida, setCurpRetenida] = useState(false);
  const [folioConsultado, setFolioConsultado] = useState<string | null>(null);
  const [tramiteId, setTramiteId] = useState<string | null>(null);
  const [reviewMarked, setReviewMarked] = useState(false);
  const [pressing, setPressing] = useState(false);
  // el escenario no tiene sesión de operador: pregunta con el programa de SEJUVE
  const [purpose, setPurposeState] = useState<string | null>(PURPOSE);
  const purposeRef = useRef<string | null>(PURPOSE);
  const setPurpose = useCallback((p: string | null) => {
    purposeRef.current = p;
    setPurposeState(p);
  }, []);
  const vals = useRef({ folio, curp, cuenta });
  vals.current = { folio, curp, cuenta };
  const busy = useRef(false);
  // la CURP del trámite en curso: solo aquí, nunca en estado ni en sessionStorage
  const memoria = useRef<MemoriaCurp | null>(null);
  memoria.current ??= new MemoriaCurp();
  const mem = memoria.current;
  useEffect(() => () => mem.borrar(), [mem]);

  const setField = useCallback((f: Field, v: string) => {
    // la CURP no se recorta: una de más de 18 se rechaza al validar (campos.ts)
    const val = f === "curp" ? v.toUpperCase().replace(/\s/g, "") : f === "cuenta" ? v.replace(/\D/g, "").slice(0, 12) : normalizarFolio(v);
    if (f === "folio") {
      setFolio(val);
      mem.folioCambio(val);
    }
    if (f === "curp") {
      setCurp(val);
      // escribir otra CURP reemplaza la del trámite en curso
      if (val) mem.borrar();
    }
    if (f !== "cuenta") setCurpRetenida(mem.retenida);
    if (f === "cuenta") setCuenta(val);
    vals.current = { ...vals.current, [f]: val };
    setErrors((e) => ({ ...e, [f]: undefined }));
  }, [mem]);

  /** lo que se envía: los campos, con la CURP del trámite en curso si el campo quedó vacío */
  const aEnviar = () => ({ ...vals.current, curp: mem.paraEnviar(vals.current.curp) });

  const validate = (): boolean => {
    const e = validar(aEnviar());
    setErrors(e);
    // el foco va al primer campo con error (ids de verify-view: v-folio, v-curp, v-cuenta)
    const first = FIELDS.find((f) => e[f]);
    if (first) requestAnimationFrame(() => document.getElementById(`v-${first}`)?.focus());
    return !first;
  };

  const submit = useCallback(async () => {
    if (busy.current) return;
    const purpose_code = purposeRef.current;
    if (!purpose_code) return;
    if (!validate()) return;
    busy.current = true;
    const { folio, curp, cuenta } = aEnviar();
    setFailure(null);
    setSummary(null);
    setReviewMarked(false);
    setPhase("consultando");
    const initial: Row[] = CUSTODIANS.map((c) => ({ custodian: c, step: 1, outcome: null }));
    setRows(initial);
    let current = initial;
    const update = (c: CustodianId, patch: Partial<Row>) => {
      current = current.map((r) => (r.custodian === c ? { ...r, ...patch } : r));
      setRows(current);
    };
    try {
      await verifyApplicant(
        { folio, purpose_code, curp, cuenta_cea: cuenta || null },
        (c, o) => {
          update(c, { step: 3, outcome: o });
        },
        { cuota: registra },
      );
      const sum = summarize(current);
      setSummary(sum);
      const masked = maskCurp(curp);
      setCurpMasked(masked);
      setFolioConsultado(folio);
      setCurp(""); // la CURP sale del estado al mostrar el resultado; queda solo en la memoria del trámite
      vals.current.curp = "";
      mem.guardar(curp, folio);
      setCurpRetenida(true);
      const id = `${folio}:${Date.now()}`;
      setTramiteId(id);
      if (registra) addTramite({
        id,
        at: Date.now(),
        folio,
        curpMasked: masked,
        summary: sum.short,
        text: sum.title,
        review: false,
        txIds: current.flatMap((r) => (r.outcome && "tx_id" in r.outcome ? [r.outcome.tx_id] : [])),
      });
      setPhase("listo");
    } catch (e) {
      setRows([]);
      if (e instanceof VerifyFailed) {
        if (e.failure.kind === "forma") {
          const fe: Partial<Record<Field, string>> = {};
          for (const f of e.failure.fields) fe[f === "cuenta_cea" ? "cuenta" : (f as Field)] = "El nodo rechazó este campo por su forma.";
          setErrors(fe);
          setPhase("editando");
        } else {
          setFailure(e.failure);
          setPhase("editando");
        }
      } else {
        setFailure({ kind: "error", message: String(e) });
        setPhase("editando");
      }
    } finally {
      busy.current = false;
    }
  }, [registra]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = useCallback((keepFolio = false) => {
    if (!keepFolio) setFolio("");
    setCurp("");
    setCuenta("");
    vals.current = { folio: keepFolio ? vals.current.folio : "", curp: "", cuenta: "" };
    setRows([]);
    setSummary(null);
    setFailure(null);
    setCurpMasked(null);
    setFolioConsultado(null);
    mem.borrar();
    setCurpRetenida(false);
    setTramiteId(null);
    setReviewMarked(false);
    setErrors({});
    setPhase("editando");
  }, [mem]);

  const typeInto = useCallback(async (f: Field, text: string, msPerChar = 25) => {
    setScripted(f);
    let acc = "";
    for (const ch of text) {
      acc += ch;
      setField(f, acc);
      await sleep(msPerChar);
    }
    setScripted(null);
  }, [setField]);

  const press = useCallback(async () => {
    setPressing(true);
    await sleep(180);
    setPressing(false);
    await submit();
  }, [submit]);

  return {
    folio,
    curp,
    cuenta,
    scripted,
    errors,
    phase,
    rows,
    failure,
    summary,
    curpMasked,
    curpRetenida,
    folioConsultado,
    tramiteId,
    registra,
    reviewMarked,
    pressing,
    purpose,
    setPurpose,
    setField,
    newFolio: () => setField("folio", newFolio()),
    submit,
    reset,
    markForReview: () => {
      if (tramiteId && registra) markReview(tramiteId, true);
      setReviewMarked(true);
    },
    typeInto,
    press,
  };
}
