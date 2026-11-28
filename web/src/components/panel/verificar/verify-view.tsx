"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Check, Clock, Minus, OctagonX, RefreshCw, Unplug, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Spinner } from "@/components/ui/spinner";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { ease, spring } from "@/lib/motion";
import type { CustodianId, CustodianOutcome, VerifyFailure } from "../lib/api";
import { fmtHora, useNow } from "../lib/hooks";
import { usePanelState } from "../lib/panel-state";
import type { Field as F, Row, VerifyController } from "./use-verify";

const ASK: Record<CustodianId, { recibe: string; pregunta: string; requisito: string; doc: string }> = {
  registro_civil: { recibe: "solo la CURP", pregunta: "¿tiene entre 18 y 29 años?", requisito: "la edad", doc: "el acta" },
  cea: { recibe: "solo la cuenta", pregunta: "¿está activa en un municipio de Querétaro?", requisito: "la residencia", doc: "el comprobante de domicilio" },
};

// ---------------------------------------------------------------- encabezado y "lo que va a salir"

export function PurposeHeader() {
  return (
    <header className="border-l-4 border-ring pl-4">
      <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Finalidad asignada</p>
      <h2 className="mt-1 text-2xl font-semibold tracking-tight">Programa Juventudes 2026</h2>
      <p className="mt-1 font-mono text-xs text-muted-foreground">SEJUVE-JUVENTUDES-2026 · LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II</p>
      <p className="mt-1 text-sm">
        <a className="text-brand-2 underline-offset-4 hover:underline dark:text-brand-3" href="#aviso" onClick={(e) => e.preventDefault()}>
          Aviso de privacidad (arts. 20–22)
        </a>
      </p>
    </header>
  );
}

function OutboundPreview({ hasCuenta }: { hasCuenta: boolean }) {
  return (
    <section aria-labelledby="sale" className="rounded-lg border">
      <h3 id="sale" className="border-b px-4 py-2.5 text-[15px] font-semibold">
        Lo que va a salir
      </h3>
      <ul className="divide-y text-[15px]">
        {(["registro_civil", "cea"] as CustodianId[]).map((c) => (
          <li key={c} className={`grid grid-cols-[7.5rem_1fr] gap-3 px-4 py-2.5 ${c === "cea" && !hasCuenta ? "opacity-60" : ""}`}>
            <span className="font-semibold">{nodeLabel(c)}</span>
            <span>
              recibirá <strong>{ASK[c].recibe}</strong>, cifrada para ellos. Pregunta: {ASK[c].pregunta}
              {c === "cea" && !hasCuenta && <span className="block text-sm text-muted-foreground">Sin cuenta no se le pregunta nada.</span>}
            </span>
          </li>
        ))}
        <li className="grid grid-cols-[7.5rem_1fr] gap-3 bg-muted/60 px-4 py-2.5">
          <span className="font-semibold">SEJUVE</span>
          <span>
            recibirá <strong>dos respuestas sí/no firmadas</strong>. Ningún documento.
          </span>
        </li>
      </ul>
    </section>
  );
}

function Quota() {
  const s = usePanelState();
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

function TextField({ c, f, label, hint, placeholder, optional }: { c: VerifyController; f: F; label: string; hint?: string; placeholder: string; optional?: boolean }) {
  const value = f === "folio" ? c.folio : f === "curp" ? c.curp : c.cuenta;
  const err = c.errors[f];
  const id = `v-${f}`;
  return (
    <Field data-invalid={Boolean(err) || undefined}>
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel htmlFor={id} className="text-[15px]">
          {label} {optional && <span className="font-normal text-muted-foreground">(opcional)</span>}
        </FieldLabel>
        {c.scripted === f && <span className="font-mono text-[11px] text-signal-ink">capturado por el guion</span>}
        {f === "folio" && c.scripted !== f && (
          <button type="button" className="text-sm text-brand-2 underline-offset-4 hover:underline dark:text-brand-3" onClick={c.newFolio}>
            Generar folio
          </button>
        )}
      </div>
      <Input
        id={id}
        value={value}
        onChange={(e) => c.setField(f, e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
        inputMode={f === "cuenta" ? "numeric" : "text"}
        aria-invalid={Boolean(err) || undefined}
        aria-describedby={hint ? `${id}-d` : undefined}
        className="h-11 font-mono text-base tracking-wide md:text-base"
      />
      {hint && <FieldDescription id={`${id}-d`}>{hint}</FieldDescription>}
      {err && <FieldError>{err}</FieldError>}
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
  if (f.kind === "sin_conexion")
    return (
      <Band tone="neutral" icon={<Unplug className="size-5" />} title="No hay conexión con el nodo de SEJUVE. No se envió nada.">
        <Button variant="outline" size="sm" className="mt-2" onClick={onRetry}>
          <RefreshCw /> Reintentar
        </Button>
      </Band>
    );
  if (f.kind === "vencida")
    return (
      <Band tone="blocked" icon={<OctagonX className="size-5" />} title="La configuración firmada venció. No se puede consultar hasta que el admin del nodo la renueve.">
        <p className="font-mono text-xs text-muted-foreground">{f.code}</p>
      </Band>
    );
  if (f.kind === "politica_local")
    return (
      <Band tone="blocked" icon={<OctagonX className="size-5" />} title={`Bloqueado en SEJUVE: ${reasonLabel(f.code)}.`}>
        <p className="font-mono text-xs text-muted-foreground">{f.code} · no salió ninguna pregunta</p>
      </Band>
    );
  if (f.kind === "error")
    return (
      <Band tone="neutral" icon={<Unplug className="size-5" />} title="El nodo contestó algo inesperado. No se guardó ningún resultado.">
        <p className="font-mono text-xs break-all text-muted-foreground">{f.message}</p>
      </Band>
    );
  return null;
}

export function VerifyForm({ c, compact = false }: { c: VerifyController; compact?: boolean }) {
  const s = usePanelState();
  const locked = c.failure?.kind === "limite" || c.failure?.kind === "vencida" || (s.limitUntil !== null && s.limitUntil > Date.now());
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
        <TextField c={c} f="folio" label="Folio del trámite" placeholder="SEJ-2026-3f9a1c7e5b2d" />
        <TextField c={c} f="curp" label="CURP" placeholder="18 caracteres" hint={compact ? undefined : "Nunca se guarda en este navegador ni va en la dirección. Después se muestra enmascarada."} />
        <TextField c={c} f="cuenta" label="Cuenta CEA" optional placeholder="100200300" hint={compact ? undefined : "El número que viene en el recibo de agua. Si no la trae, la residencia se revisa con el comprobante, como hoy."} />
      </fieldset>
      {!compact && <OutboundPreview hasCuenta={Boolean(c.cuenta) || c.phase !== "editando"} />}
      {c.failure?.kind !== "vencida" && (
        <div className="space-y-3">
          {!compact && <Quota />}
          <Button
            type="submit"
            size="lg"
            disabled={locked || busy}
            className={`h-12 w-full text-base font-semibold ${c.pressing ? "translate-y-px ring-3 ring-ring/50" : ""}`}
          >
            {busy ? (
              <>
                <Spinner /> Consultando…
              </>
            ) : (
              "Verificar"
            )}
          </Button>
        </div>
      )}
    </form>
  );
}

// ---------------------------------------------------------------- resultado

const STEPS = ["Sellada", "Enviada", "Firmada"];

function StepTrack({ step, outcome }: { step: number; outcome: CustodianOutcome | null }) {
  const reduce = useReducedMotion();
  const last = outcome?.status === "deny" ? "Bloqueada" : outcome?.status === "unavailable" ? "Sin respuesta" : outcome?.status === "skipped" ? "No enviada" : STEPS[2];
  const labels = [STEPS[0], STEPS[1], last];
  const bad = outcome?.status === "deny";
  const gray = outcome?.status === "unavailable" || outcome?.status === "skipped";
  return (
    <ol className="flex items-center gap-0" aria-label="Avance de la consulta">
      {labels.map((l, i) => {
        const done = step > i || (i === 2 && step >= 3);
        const isLast = i === 2;
        return (
          <li key={i} className="flex items-center">
            <span className="flex items-center gap-1.5">
              <motion.span
                initial={false}
                animate={{ scale: done ? 1 : 0.85 }}
                transition={reduce ? { duration: 0 } : spring.snappy}
                className={`block size-2.5 rounded-full ${done ? (isLast && bad ? "bg-blocked" : isLast && gray ? "bg-muted-foreground" : "bg-foreground") : "border border-muted-foreground"}`}
              />
              <span className={`text-xs ${done ? "text-foreground" : "text-muted-foreground"}`}>{l}</span>
            </span>
            {i < 2 && <span className={`mx-2 h-0.5 w-6 ${step > i + 1 ? "bg-foreground" : "bg-border"}`} />}
          </li>
        );
      })}
    </ol>
  );
}

function ReceiptSheet({ c, o, open, onOpenChange }: { c: CustodianId; o: Extract<CustodianOutcome, { status: "allow" }>; open: boolean; onOpenChange: (v: boolean) => void }) {
  const until = new Date(o.signedAt + 10 * 60_000);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b">
          <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Comprobante firmado</p>
          <SheetTitle className="text-xl">{nodeLabel(c)}</SheetTitle>
          <SheetDescription>Lo que firmó la dependencia dueña del dato. Sirve para este trámite y vence a los 10 minutos.</SheetDescription>
        </SheetHeader>
        <dl className="grid grid-cols-[9rem_1fr] gap-x-4 gap-y-2.5 px-4 text-sm">
          <dt className="text-muted-foreground">Emisor</dt>
          <dd>{nodeLabel(c)} · llave del directorio v1</dd>
          <dt className="text-muted-foreground">Pregunta</dt>
          <dd>{ASK[c].pregunta}</dd>
          <dt className="text-muted-foreground">Respuesta</dt>
          <dd className="font-medium">{o.value ? "Sí" : "No se pudo confirmar"}</dd>
          <dt className="text-muted-foreground">in_reply_to</dt>
          <dd className="font-mono text-xs break-all">{o.tx_id}</dd>
          <dt className="text-muted-foreground">Firmado</dt>
          <dd className="font-mono text-xs">{fmtHora(o.signedAt)}</dd>
          <dt className="text-muted-foreground">Válido hasta</dt>
          <dd className="font-mono text-xs">{fmtHora(until.getTime())}</dd>
          <dt className="text-muted-foreground">Firma</dt>
          <dd className="flex items-center gap-1.5 text-ok">
            <Check className="size-4" /> verificada por el nodo de SEJUVE (EdDSA)
          </dd>
          <dt className="text-muted-foreground">JWS</dt>
          <dd className="font-mono text-[11px] break-all text-muted-foreground">{o.assertion.slice(0, 160)}…</dd>
        </dl>
        <p className="mx-4 border-l-4 border-border pl-3 text-sm text-muted-foreground">
          El comprobante no trae la CURP ni la fecha de nacimiento: solo la respuesta, a qué pregunta y a qué consulta contesta.
        </p>
      </SheetContent>
    </Sheet>
  );
}

export function ResultRow({ r, c, onRetry }: { r: Row; c: VerifyController; onRetry: () => void }) {
  const [open, setOpen] = useState(false);
  const o = r.outcome;
  const name = nodeLabel(r.custodian);
  const a = ASK[r.custodian];
  let tone = "border-border";
  let icon: React.ReactNode = <Spinner className="size-5 text-muted-foreground" />;
  let title = "Consultando…";
  let body: React.ReactNode = null;
  if (o?.status === "allow" && o.value) {
    tone = "border-ok";
    icon = <Check className="size-6 text-ok" strokeWidth={2.5} />;
    title = `Confirmado por ${name}`;
    body = (
      <p className="font-mono text-xs text-muted-foreground">
        Firmado {fmtHora(o.signedAt)} · válido para este trámite hasta {fmtHora(o.signedAt + 10 * 60_000)}
      </p>
    );
  } else if (o?.status === "allow") {
    tone = "border-signal";
    icon = <UserRound className="size-6 text-signal-ink" />;
    title = `${name} no pudo confirmar ${a.requisito}.`;
    body = (
      <p className="text-[15px]">
        <strong>Esto no rechaza la solicitud.</strong> Pide {a.doc} como hoy y marca el caso para revisión documental.
      </p>
    );
  } else if (o?.status === "unavailable") {
    tone = "border-muted-foreground";
    icon = <Clock className="size-6 text-muted-foreground" />;
    title = `${name} no respondió en 5 s.`;
    body = <p className="text-[15px]">{r.custodian === "cea" ? "La residencia" : "La edad"} se revisa con {a.doc}, como hoy.</p>;
  } else if (o?.status === "deny") {
    tone = "border-blocked";
    icon = <span className="mt-2 block h-2 w-6 rounded-[1px] bg-blocked" aria-hidden />;
    title = o.code === "FOLIO_SUBJECT_MISMATCH" ? "Ese folio ya está asociado a otra persona." : "Bloqueado: no hay fundamento legal para esa pregunta.";
    body = (
      <p className="text-sm text-muted-foreground">
        <span className="font-mono text-xs text-blocked">{o.code}</span> · Quedó registrado en la bitácora de SEJUVE y de {name}.
      </p>
    );
  } else if (o?.status === "skipped") {
    tone = "border-border";
    icon = <Minus className="size-6 text-muted-foreground" />;
    title = `No se consultó a ${name}: falta la cuenta.`;
    body = <p className="text-[15px] text-muted-foreground">Si la trae, agrégala y vuelve a verificar. Si no, la residencia se revisa con el comprobante.</p>;
  }
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: ease.out }}
      className={`border-l-4 ${tone} bg-card py-4 pr-4 pl-5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span className="text-lg font-semibold">{name}</span>
        <StepTrack step={r.step} outcome={o} />
      </div>
      <div className="mt-3 flex gap-3">
        <span className="w-6 shrink-0 pt-0.5">{icon}</span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-[17px] leading-snug font-semibold">{title}</p>
          {body}
          <div className="flex flex-wrap gap-2 pt-1">
            {o?.status === "allow" && (
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                Ver comprobante
              </Button>
            )}
            {o?.status === "allow" && !o.value && (
              <Button size="sm" variant={c.reviewMarked ? "outline" : "default"} disabled={c.reviewMarked} onClick={c.markForReview} className={c.reviewMarked ? "" : "bg-signal text-brand hover:bg-signal/85"}>
                {c.reviewMarked ? "Marcado para revisión documental" : "Marcar para revisión documental"}
              </Button>
            )}
            {o?.status === "unavailable" && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw /> Reintentar (cuenta como otra consulta)
              </Button>
            )}
            {o?.status === "deny" && <span className="font-mono text-[11px] text-muted-foreground">tx {o.tx_id.slice(0, 12)}…</span>}
          </div>
        </div>
      </div>
      {o?.status === "allow" && <ReceiptSheet c={r.custodian} o={o} open={open} onOpenChange={setOpen} />}
    </motion.li>
  );
}

function LimitScreen({ until }: { until: number }) {
  const now = useNow(1000);
  const left = Math.max(0, until - now);
  const mm = Math.floor(left / 60000);
  const ss = Math.floor((left % 60000) / 1000);
  return (
    <div role="alert" className="border-l-4 border-blocked py-2 pl-6">
      <p className="font-mono text-xs tracking-wider text-blocked uppercase">Límite por funcionario · RATE_LIMIT</p>
      <h3 className="mt-2 text-3xl font-semibold tracking-tight">Llegaste al límite de 30 consultas por hora.</h3>
      <p className="mt-3 text-lg">
        Podrás volver a consultar en <span className="font-mono font-semibold tabular">{mm}:{String(ss).padStart(2, "0")}</span>.
      </p>
      <p className="mt-2 text-muted-foreground">Tu supervisora fue notificada. El folio y los datos capturados no se pierden.</p>
      <p className="mt-6 border-t pt-3 text-sm text-muted-foreground">La consulta se detuvo en SEJUVE: no salió ninguna pregunta a otra dependencia.</p>
    </div>
  );
}

export function VerifyResult({ c, compact = false }: { c: VerifyController; compact?: boolean }) {
  const s = usePanelState();
  if (c.failure?.kind === "limite" || (s.limitUntil && s.limitUntil > Date.now() && c.phase === "editando" && c.rows.length === 0 && c.failure)) {
    return <LimitScreen until={s.limitUntil ?? Date.now() + (c.failure?.kind === "limite" ? c.failure.retryAfterS * 1000 : 0)} />;
  }
  if (c.rows.length === 0) {
    return (
      <div className="flex h-full min-h-60 flex-col justify-center border-l-4 border-dashed border-border pl-6">
        <p className="text-xl font-semibold">El resultado aparece aquí, una fila por dependencia.</p>
        <p className="mt-2 max-w-prose text-muted-foreground">
          Cada dependencia contesta por su cuenta y puede salir distinto. Un “no” nunca rechaza la solicitud: manda el caso a revisión documental.
        </p>
      </div>
    );
  }
  const sm = c.summary;
  return (
    <div className="space-y-4" aria-live="polite">
      <AnimatePresence>
        {sm && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: ease.out }}
            className={`rounded-lg ${compact ? "px-4 py-3" : "px-5 py-4"} ${sm.tone === "ok" ? "bg-ok/10" : sm.tone === "revision" ? "bg-signal/15" : sm.tone === "bloqueado" ? "bg-blocked/10" : "bg-muted"}`}
          >
            <p className="font-mono text-xs text-muted-foreground">
              Trámite {c.folio || "—"} · {c.curpMasked}
            </p>
            <p className={`mt-1 ${compact ? "text-xl" : "text-2xl"} leading-tight font-semibold tracking-tight ${sm.tone === "ok" ? "text-ok" : sm.tone === "revision" ? "text-signal-ink" : sm.tone === "bloqueado" ? "text-blocked" : ""}`}>{sm.title}</p>
            {!compact && <p className="mt-1 text-[15px]">{sm.detail}</p>}
          </motion.div>
        )}
      </AnimatePresence>
      <ul className="space-y-3">
        {c.rows.map((r) => (
          <ResultRow key={r.custodian} r={r} c={c} onRetry={() => void c.submit()} />
        ))}
      </ul>
      {c.phase === "listo" && !compact && (
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button variant="outline" onClick={() => c.reset()}>
            Nuevo trámite
          </Button>
          <span className="text-sm text-muted-foreground">La CURP ya se borró de esta pantalla.</span>
        </div>
      )}
    </div>
  );
}

/** Vista completa de la operadora. `stacked` para la columna angosta del escenario. */
export function VerifyWorkbench({ c, stacked = false }: { c: VerifyController; stacked?: boolean }) {
  return (
    <div className={stacked ? "space-y-6" : "grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:gap-12"}>
      <div className="space-y-6">
        <PurposeHeader />
        <VerifyForm c={c} />
      </div>
      <section aria-label="Resultado" className={stacked ? "" : "lg:pt-2"}>
        <VerifyResult c={c} />
      </section>
    </div>
  );
}
