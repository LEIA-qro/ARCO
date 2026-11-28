"use client";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Check, Clock, Minus, OctagonX, RefreshCw, ScanSearch, Unplug, UserRound } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";
import { nodeLabel, purposeLabel, reasonLabel } from "@/lib/arco/labels";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { ease } from "@/lib/motion";
import { liberarLimiteVencido, type CustodianId, type CustodianOutcome, type VerifyFailure } from "../lib/api";
import { fmtHora, useNow } from "../lib/hooks";
import { usePanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";
import { duracion } from "./duracion";
import { enviado } from "./proposito";
import type { Field as F, Row, VerifyController } from "./use-verify";

const ASK: Record<CustodianId, { pregunta: string; requisito: string; doc: string }> = {
  registro_civil: { pregunta: "¿tiene entre 18 y 29 años?", requisito: "la edad", doc: "el acta" },
  cea: { pregunta: "¿está activa en un municipio de Querétaro?", requisito: "la residencia", doc: "el comprobante de domicilio" },
};

// ---------------------------------------------------------------- programa de la sesión

/** El programa con el que se verifica: uno (nombre), varios (selector) o ninguno (aviso). */
export function PurposeHeader({ c, codigos }: { c: VerifyController; codigos: string[] }) {
  if (codigos.length === 0)
    return (
      <Alert>
        <OctagonX />
        <AlertTitle>Tu cuenta no tiene programas asignados</AlertTitle>
        <AlertDescription>Pide al admin de tu dependencia que te asigne uno.</AlertDescription>
      </Alert>
    );
  if (codigos.length === 1)
    return (
      <header className="border-l-4 border-ring pl-4">
        <h2 className="text-2xl font-semibold tracking-tight">{purposeLabel(codigos[0])}</h2>
      </header>
    );
  return (
    <Field>
      <FieldLabel htmlFor="v-programa" className="text-[15px]">
        Programa
      </FieldLabel>
      <Select value={c.purpose} onValueChange={(v) => c.setPurpose(typeof v === "string" ? v : null)} items={codigos.map((x) => ({ value: x, label: purposeLabel(x) }))}>
        <SelectTrigger id="v-programa" className="h-11 w-full text-base">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {codigos.map((x) => (
            <SelectItem key={x} value={x}>
              {purposeLabel(x)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

function Quota() {
  const s = usePanelState();
  // con el hub solo se cuentan las de esta pestaña: el nodo aún no expone su cuenta de la hora
  if (getPanelStore().source === "hub")
    return (
      <p className="text-sm text-muted-foreground">
        Consultas en esta sesión: <span className="font-mono tabular">{s.quotaUsed}</span>
      </p>
    );
  const pct = Math.min(100, (s.quotaUsed / s.quotaLimit) * 100);
  const warn = s.quotaUsed >= 25;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className={warn ? "font-medium text-signal-ink" : "text-muted-foreground"}>
        Consultas esta hora: <span className="font-mono tabular">{s.quotaUsed}</span> de <span className="font-mono">{s.quotaLimit}</span>
      </span>
      <Progress value={pct} className={`w-28 ${warn ? "[&_[data-slot=progress-indicator]]:bg-signal" : ""}`} aria-label="Cuota de la hora" />
    </div>
  );
}

// ---------------------------------------------------------------- formulario

function TextField({ c, f, label, hint, placeholder, optional, sinAyudas = false }: { c: VerifyController; f: F; label: string; hint?: string; placeholder: string; optional?: boolean; sinAyudas?: boolean }) {
  const value = f === "folio" ? c.folio : f === "curp" ? c.curp : c.cuenta;
  // al mostrar el resultado la CURP sale del campo y queda en la memoria del trámite: el campo
  // enseña la enmascarada (se puede escribir otra) hasta "Nuevo trámite" o un cambio de folio
  const masked = f === "curp" && !value && c.curpRetenida && c.curpMasked ? c.curpMasked : null;
  const err = c.errors[f];
  const id = `v-${f}`;
  return (
    // un error de captura no es un bloqueo: acento azul, no el rojo de la consulta bloqueada
    <Field data-invalid={Boolean(err) || undefined} className="data-[invalid=true]:text-foreground">
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel htmlFor={id} className="text-[15px]">
          {label} {optional && <span className="font-normal text-muted-foreground">(opcional)</span>}
          {masked && <span className="font-normal text-muted-foreground">· consultada</span>}
        </FieldLabel>
        {c.scripted === f && <span className="font-mono text-[11px] text-signal-ink">capturado por el guion</span>}
        {f === "folio" && c.scripted !== f && !sinAyudas && (
          <button type="button" className="rounded-sm text-sm text-brand-2 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:text-brand-3" onClick={c.newFolio}>
            Generar folio
          </button>
        )}
        {f === "curp" && c.scripted !== f && !sinAyudas && getPanelStore().source === "mock" && (
          <button type="button" className="rounded-sm text-sm text-brand-2 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background dark:text-brand-3" onClick={() => {
              c.setField("curp", MOCK_APPLICANTS.elegible.curp);
              c.setField("cuenta", MOCK_APPLICANTS.elegible.cuenta_cea);
            }}
          >
            Datos de ejemplo
          </button>
        )}
      </div>
      <Input
        id={id}
        value={value}
        onChange={(e) => c.setField(f, e.target.value)}
        placeholder={masked ?? placeholder}
        autoComplete="off"
        spellCheck={false}
        inputMode={f === "cuenta" ? "numeric" : "text"}
        aria-invalid={Boolean(err) || undefined}
        aria-describedby={[hint && `${id}-d`, err && `${id}-e`].filter(Boolean).join(" ") || undefined}
        className={`h-11 font-mono text-base tracking-wide md:text-base aria-invalid:border-signal-ink aria-invalid:ring-signal/30 dark:aria-invalid:border-signal dark:aria-invalid:ring-signal/30 ${masked ? "placeholder:text-foreground/70" : ""}`}
      />
      {hint && <FieldDescription id={`${id}-d`}>{hint}</FieldDescription>}
      {err && (
        <FieldError id={`${id}-e`} className="font-medium text-signal-ink">
          {err}
        </FieldError>
      )}
    </Field>
  );
}

function Band({ tone, icon, title, children }: { tone: "blocked" | "neutral"; icon: React.ReactNode; title: string; children?: React.ReactNode }) {
  return (
    <div role="alert" className={`flex gap-3 rounded-lg border-l-4 px-4 py-3 ${tone === "blocked" ? "border-blocked bg-blocked/8" : "border-muted-foreground bg-muted"}`}>
      <span className={tone === "blocked" ? "text-blocked" : "text-muted-foreground"}>{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        {children}
      </div>
    </div>
  );
}

function FailureBand({ f, onRetry }: { f: VerifyFailure; onRetry: () => void }) {
  const retry = (
    <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
      <RefreshCw /> Reintentar
    </Button>
  );
  if (f.kind === "sin_conexion")
    return (
      <Band tone="neutral" icon={<Unplug className="size-5" />} title="Sin conexión con SEJUVE. No se envió nada.">
        {retry}
      </Band>
    );
  if (f.kind === "vencida") return <Band tone="blocked" icon={<OctagonX className="size-5" />} title="La configuración firmada venció. El admin del nodo debe renovarla." />;
  if (f.kind === "politica_local")
    return (
      <Band tone="blocked" icon={<OctagonX className="size-5" />} title={`Bloqueado en SEJUVE: ${reasonLabel(f.code)}.`}>
        <p className="text-sm text-muted-foreground">No salió ninguna pregunta.</p>
      </Band>
    );
  if (f.kind === "error")
    return (
      <Band tone="neutral" icon={<Unplug className="size-5" />} title="SEJUVE no respondió. No se guardó nada.">
        {retry}
      </Band>
    );
  return null;
}

/**
 * `sinAyudas`: oculta lo que sirve para operar y no para mostrar (los enlaces «Generar folio» y «Datos
 * de ejemplo» y la cuota de la hora). Lo enciende el pitch; en el producto va apagado.
 */
export function VerifyForm({ c, compact = false, sinAyudas = false }: { c: VerifyController; compact?: boolean; sinAyudas?: boolean }) {
  const s = usePanelState();
  // al abrir (o tras recargar) con una espera ya vencida: se libera de una vez
  useEffect(() => liberarLimiteVencido(), []);
  // el límite es de la operadora: el Escenario (registra=false) no lo gasta ni lo respeta
  const locked = !c.purpose || c.failure?.kind === "vencida" || (c.registra && limiteVigente(s.limitUntil));
  const busy = c.phase === "consultando";
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        void c.submit();
      }}
      noValidate
    >
      {c.failure && c.failure.kind !== "limite" && <FailureBand f={c.failure} onRetry={() => void c.submit()} />}
      <fieldset disabled={locked || busy} className="space-y-4">
        <legend className="sr-only">Datos del solicitante</legend>
        <TextField c={c} f="folio" label="Folio del trámite" placeholder="SEJ-2026-3f9a1c7e5b2d" sinAyudas={sinAyudas} />
        <TextField c={c} f="curp" label="CURP" placeholder="18 caracteres" sinAyudas={sinAyudas} />
        <TextField c={c} f="cuenta" label="Cuenta CEA" optional placeholder="100200300" hint={compact ? undefined : "Sin cuenta, no se consulta a CEA."} />
      </fieldset>
      {c.failure?.kind !== "vencida" && (
        <div className="space-y-3">
          {!compact && !sinAyudas && <Quota />}
          <Button
            type="submit"
            size="lg"
            disabled={locked || busy}
            className={`h-12 w-full text-base font-semibold dark:bg-signal dark:text-signal-foreground dark:hover:brightness-110 ${c.pressing ? "translate-y-px ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`}
          >
            {busy ? (
              <>
                <Spinner /> Consultando…
              </>
            ) : (
              <>
                <ScanSearch /> Verificar
              </>
            )}
          </Button>
        </div>
      )}
    </form>
  );
}

// ---------------------------------------------------------------- resultado

/**
 * El comprobante de una respuesta. `contenedor`: lo pinta dentro de ese elemento en vez de `body`, sin
 * atrapar el foco ni cerrarse con un clic afuera (para mostrarlo dentro del lienzo del pitch, donde lo
 * abre y lo cierra el guion). Sin `contenedor` es el diálogo modal de siempre.
 */
export function ReceiptSheet({ c, o, open, onOpenChange, contenedor }: { c: CustodianId; o: Extract<CustodianOutcome, { status: "allow" }>; open: boolean; onOpenChange: (v: boolean) => void; contenedor?: HTMLElement | null }) {
  // Firmado y vencimiento salen de iat/exp de la aserción del custodio, no del reloj del navegador (UNS-02, #113)
  const mock = o.simulated || getPanelStore().source === "mock";
  const incrustado = contenedor !== undefined;
  return (
    <Sheet open={open} onOpenChange={onOpenChange} modal={!incrustado} disablePointerDismissal={incrustado}>
      <SheetContent container={contenedor ?? undefined} className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b">
          <SheetTitle className="text-xl">{nodeLabel(c)}</SheetTitle>
          <SheetDescription>Comprobante de este trámite</SheetDescription>
        </SheetHeader>
        <dl className="grid grid-cols-1 gap-x-4 gap-y-1 px-4 text-sm sm:grid-cols-[9rem_1fr] sm:gap-y-2.5 max-sm:[&>dd]:pb-2">
          <dt className="text-muted-foreground">Emisor</dt>
          <dd>
            {nodeLabel(c)} · llave del directorio v{CONFIG_FIRMADA.version}
          </dd>
          <dt className="text-muted-foreground">Pregunta</dt>
          <dd>{ASK[c].pregunta}</dd>
          <dt className="text-muted-foreground">Respuesta</dt>
          <dd className="font-medium">{o.value ? "Sí" : "No se pudo confirmar"}</dd>
          <dt className="text-muted-foreground">Referencia</dt>
          <dd className="font-mono text-xs break-all">{o.tx_id}</dd>
          <dt className="text-muted-foreground">Firmado</dt>
          <dd className="font-mono text-xs">{fmtHora(o.signedAt)}</dd>
          {o.expiresAt !== undefined && (
            <>
              <dt className="text-muted-foreground">Válido hasta</dt>
              <dd className="font-mono text-xs">{fmtHora(o.expiresAt)}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Firma</dt>
          {mock ? (
            <dd className="text-muted-foreground">simulada: sin firma real</dd>
          ) : (
            <dd className="flex items-center gap-1.5 text-ok">
              <Check className="size-4" /> verificada por el nodo de SEJUVE (EdDSA)
            </dd>
          )}
          <dt className="text-muted-foreground">Texto firmado</dt>
          <dd className="font-mono text-[11px] break-all text-muted-foreground">{o.assertion || "—"}</dd>
        </dl>
      </SheetContent>
    </Sheet>
  );
}

/** Ícono de estado en círculo de color: se distingue por forma y color, no solo por color. */
function StatusIcon({ tone, children }: { tone: "ok" | "revision" | "blocked" | "gray"; children: React.ReactNode }) {
  const bg = { ok: "bg-ok text-white dark:text-background", revision: "bg-signal text-signal-foreground", blocked: "bg-blocked text-white dark:text-background", gray: "bg-muted text-muted-foreground" }[tone];
  return <span className={`grid size-9 place-items-center ${tone === "blocked" ? "rounded-md" : "rounded-full"} ${bg}`}>{children}</span>;
}

export function ResultRow({ r, c, onRetry }: { r: Row; c: VerifyController; onRetry: () => void }) {
  const [open, setOpen] = useState(false);
  const o = r.outcome;
  const name = nodeLabel(r.custodian);
  const a = ASK[r.custodian];
  const sent = o?.status === "allow" || o?.status === "deny" ? enviado(r.custodian, c.purpose) : null;
  let tone = "";
  let titleTone = "";
  let icon: React.ReactNode = (
    <span className="grid size-9 place-items-center">
      <Spinner className="size-5 text-muted-foreground" />
    </span>
  );
  let title = `Consultando a ${name}…`;
  let body: React.ReactNode = null;
  /** horas de la firma: al pie de la tarjeta, a la derecha del botón */
  let horas: React.ReactNode = null;
  if (o?.status === "allow" && o.value) {
    tone = "border-ok/50";
    titleTone = "text-ok";
    icon = (
      <StatusIcon tone="ok">
        <Check className="size-5" strokeWidth={3} />
      </StatusIcon>
    );
    title = `Confirmado por ${name}`;
    horas = (
      <p className="ml-auto text-right font-mono text-xs text-muted-foreground">
        Firmado {fmtHora(o.signedAt)}
        {o.expiresAt !== undefined && ` · vence ${fmtHora(o.expiresAt)}`}
      </p>
    );
  } else if (o?.status === "allow") {
    tone = "border-signal border-l-[6px]";
    icon = (
      <StatusIcon tone="revision">
        <UserRound className="size-5" />
      </StatusIcon>
    );
    title = `${name} no pudo confirmar ${a.requisito}.`;
    body = (
      <p className="text-[15px]">
        <strong>No rechaza la solicitud.</strong> Pide {a.doc} y marca el caso.
      </p>
    );
  } else if (o?.status === "unavailable") {
    icon = (
      <StatusIcon tone="gray">
        <Clock className="size-5" />
      </StatusIcon>
    );
    title = `${name} no respondió.`;
    body = <p className="text-[15px]">Revisa {a.doc}.</p>;
  } else if (o?.status === "deny") {
    tone = "border-blocked/60 border-l-[6px]";
    titleTone = "text-blocked";
    icon = (
      <StatusIcon tone="blocked">
        <OctagonX className="size-5" />
      </StatusIcon>
    );
    // quién la bloqueó, como las confirmadas dicen quién confirmó; la razón lleva el peso
    title = `Bloqueada por ${name}`;
    body = <p className="text-xl leading-snug font-semibold text-balance">{o.code === "FOLIO_SUBJECT_MISMATCH" ? "Ese folio ya está asociado a otra persona." : "No hay fundamento legal para esa consulta."}</p>;
  } else if (o?.status === "skipped") {
    icon = (
      <StatusIcon tone="gray">
        <Minus className="size-5" />
      </StatusIcon>
    );
    title = `No se consultó a ${name}: falta la cuenta.`;
    body = <p className="text-[15px] text-muted-foreground">Agrégala y verifica de nuevo, o revisa el comprobante.</p>;
  }
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: ease.out }}
      className={`grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 rounded-xl border bg-card p-4 ${tone}`}
    >
      <div className="pt-0.5">{icon}</div>
      <div className="min-w-0 space-y-1.5">
        <p className={`${o?.status === "deny" ? "text-base" : "text-lg"} leading-snug font-semibold ${titleTone}`}>{title}</p>
        {body}
        {sent && <p className="text-sm text-muted-foreground">{sent}</p>}
        {(o?.status === "allow" || o?.status === "unavailable") && (
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2 pt-1.5">
            {o?.status === "allow" && (
              <Button variant="outline" className="h-10 px-4 text-[15px]" onClick={() => setOpen(true)}>
                Ver comprobante
              </Button>
            )}
            {o?.status === "unavailable" && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw /> Reintentar (usa otra consulta)
              </Button>
            )}
            {horas}
          </div>
        )}
      </div>
      {o?.status === "allow" && <ReceiptSheet c={r.custodian} o={o} open={open} onOpenChange={setOpen} />}
    </motion.li>
  );
}

/** No es un bloqueo de consulta: tarjeta neutra como las del resultado, sin rojo. */
function LimitScreen({ until, limit }: { until: number; limit: number }) {
  const now = useNow(1000);
  const left = Math.max(0, until - now);
  // al llegar a 0 se libera el formulario (y en la simulación la cuota vuelve a 0)
  useEffect(() => {
    if (left === 0) liberarLimiteVencido();
  }, [left]);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 rounded-xl border bg-card p-4">
      <div className="pt-0.5">
        <StatusIcon tone="gray">
          <Clock className="size-5" />
        </StatusIcon>
      </div>
      <div className="min-w-0 space-y-1.5">
        {/* solo el titular se anuncia: la cuenta regresiva cambia cada segundo */}
        <p role="status" className="text-lg leading-snug font-semibold">
          Llegaste al límite de {limit} consultas por hora.
        </p>
        <p className="text-[15px]">
          Podrás volver a consultar en <span className="font-mono font-semibold tabular">{duracion(left)}</span>.
        </p>
        <p className="text-sm text-muted-foreground">Lo capturado no se pierde.</p>
      </div>
    </div>
  );
}

/** Un solo control por trámite: la revisión documental es del trámite, no de cada requisito. */
function MarcarRevision({ c }: { c: VerifyController }) {
  const hecho = useRef<HTMLParagraphElement>(null);
  const [recienMarcado, setRecienMarcado] = useState(false);
  // al marcar, el botón desaparece: el foco pasa al texto "Marcado" en vez de caer al <body>
  useEffect(() => {
    if (recienMarcado && c.reviewMarked) hecho.current?.focus();
  }, [recienMarcado, c.reviewMarked]);
  if (c.reviewMarked)
    return (
      <p ref={hecho} tabIndex={-1} className="flex items-center gap-2 font-medium text-signal-ink outline-none">
        <Check className="size-4" strokeWidth={3} /> Marcado para revisión documental
      </p>
    );
  return (
    <Button
      className="bg-signal text-signal-foreground hover:brightness-110"
      onClick={() => {
        setRecienMarcado(true);
        c.markForReview();
      }}
    >
      Marcar para revisión documental
    </Button>
  );
}

/** La espera del límite no ha terminado (`limitUntil` lo fija el 429, de la simulación o del nodo). */
function limiteVigente(limitUntil: number | null): limitUntil is number {
  return limitUntil !== null && limitUntil > Date.now();
}

/** El límite de la hora está corriendo: por el último intento o porque ya venía de antes (recarga). */
function limiteActivo(c: VerifyController, limitUntil: number | null): limitUntil is number {
  return c.registra && limiteVigente(limitUntil) && (c.failure?.kind === "limite" || c.rows.length === 0);
}

export function VerifyResult({ c, compact = false }: { c: VerifyController; compact?: boolean }) {
  const s = usePanelState();
  const resumen = useRef<HTMLDivElement>(null);
  const listo = c.phase === "listo" && c.summary !== null;
  // al terminar de verificar, el foco va al resumen (el fieldset deshabilitado lo había sacado);
  // en el Escenario no: el presentador maneja con el teclado
  useEffect(() => {
    if (listo && !compact) resumen.current?.focus();
  }, [listo, compact, c.tramiteId]);
  if (limiteActivo(c, s.limitUntil)) {
    return <LimitScreen limit={s.quotaLimit} until={s.limitUntil} />;
  }
  if (c.rows.length === 0) return null;
  const sm = c.summary;
  return (
    <div className="space-y-4" aria-live="polite">
      <AnimatePresence>
        {sm && (
          <motion.div
            ref={resumen}
            tabIndex={-1}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: ease.out }}
            className={`rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background ${compact ? "px-4 py-3" : "px-5 py-5"} ${sm.tone === "ok" ? "bg-ok/10" : sm.tone === "revision" ? "bg-signal/15" : sm.tone === "bloqueado" ? "bg-blocked/10" : "bg-muted"}`}
          >
            <p className={`${compact ? "text-2xl" : "text-2xl sm:text-3xl"} leading-tight font-semibold tracking-tight text-balance ${sm.tone === "ok" ? "text-ok" : sm.tone === "revision" ? "text-signal-ink" : sm.tone === "bloqueado" ? "text-blocked" : ""}`}>{sm.title}</p>
            {!compact && sm.detail && <p className="mt-1.5 text-[15px]">{sm.detail}</p>}
          </motion.div>
        )}
      </AnimatePresence>
      <ul className="space-y-3">
        {c.rows.map((r) => (
          <ResultRow key={r.custodian} r={r} c={c} onRetry={() => void c.submit()} />
        ))}
      </ul>
      {c.phase === "listo" && sm?.tone === "revision" && <MarcarRevision c={c} />}
      {c.phase === "listo" && !compact && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button
            variant="outline"
            onClick={() => {
              c.reset();
              // el formulario vuelve vacío: el foco va al folio, no al <body>
              requestAnimationFrame(() => document.getElementById("v-folio")?.focus());
            }}
          >
            Nuevo trámite
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Vista completa de la operadora: programa, formulario y, cuando hay algo que mostrar, el
 * resultado a la derecha. Sin resultado es una sola columna. `stacked` apila todo.
 */
export function VerifyWorkbench({ c, codigos, stacked = false, sinAyudas = false }: { c: VerifyController; codigos: string[]; stacked?: boolean; sinAyudas?: boolean }) {
  const s = usePanelState();
  const hayResultado = c.rows.length > 0 || limiteActivo(c, s.limitUntil);
  return (
    <div className={stacked ? "space-y-6" : "grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:gap-12"}>
      <div className="max-w-[26rem] space-y-6">
        <PurposeHeader c={c} codigos={codigos} />
        <VerifyForm c={c} sinAyudas={sinAyudas} />
      </div>
      {hayResultado && (
        <section aria-label="Resultado" className={stacked ? "" : "max-w-3xl lg:pt-2"}>
          <VerifyResult c={c} />
        </section>
      )}
    </div>
  );
}
