"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Check, Clock, Minus, OctagonX, RefreshCw, ScanSearch, Unplug, UserRound } from "lucide-react";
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
import { getPanelStore } from "../lib/source";
import type { Field as F, Row, VerifyController } from "./use-verify";

const ASK: Record<CustodianId, { recibe: string; pregunta: string; requisito: string; doc: string }> = {
  registro_civil: { recibe: "solo la CURP", pregunta: "¿tiene entre 18 y 29 años?", requisito: "la edad", doc: "el acta" },
  cea: { recibe: "solo la cuenta", pregunta: "¿está activa en un municipio de Querétaro?", requisito: "la residencia", doc: "el comprobante de domicilio" },
};

// ---------------------------------------------------------------- encabezado y "lo que va a salir"

export function PurposeHeader() {
  return (
    <header className="border-l-4 border-ring pl-4">
      <h2 className="text-2xl font-semibold tracking-tight">Programa Juventudes 2026</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        LPDPPSO-Qro arts. 16, 63 y 64 ·{" "}
        <a className="text-brand-2 underline-offset-4 hover:underline dark:text-brand-3" href="#aviso" onClick={(e) => e.preventDefault()}>
          Aviso de privacidad
        </a>
      </p>
    </header>
  );
}

function OutboundPreview({ hasCuenta }: { hasCuenta: boolean }) {
  return (
    <section aria-labelledby="sale" className="rounded-lg border">
      <h3 id="sale" className="border-b px-4 py-2.5 text-[17px] font-semibold">
        Lo que va a salir
      </h3>
      <ul className="divide-y text-[17px]">
        {(["registro_civil", "cea"] as CustodianId[]).map((c) => (
          <li key={c} className={`grid grid-cols-[8.5rem_1fr] gap-3 px-4 py-3 ${c === "cea" && !hasCuenta ? "opacity-60" : ""}`}>
            <span className="font-semibold">{nodeLabel(c)}</span>
            <span>
              <strong>{ASK[c].recibe}</strong>, cifrada · {ASK[c].pregunta}
              {c === "cea" && !hasCuenta && <span className="block text-[15px] text-muted-foreground">Sin cuenta no se le pregunta.</span>}
            </span>
          </li>
        ))}
        <li className="grid grid-cols-[8.5rem_1fr] gap-3 bg-muted/60 px-4 py-3">
          <span className="font-semibold">SEJUVE</span>
          <span>
            recibe <strong>dos sí/no firmados</strong>
          </span>
        </li>
      </ul>
    </section>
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

function TextField({ c, f, label, hint, placeholder, optional }: { c: VerifyController; f: F; label: string; hint?: string; placeholder: string; optional?: boolean }) {
  const value = f === "folio" ? c.folio : f === "curp" ? c.curp : c.cuenta;
  // la CURP se borra al mostrar el resultado: el campo enseña la enmascarada (se puede escribir otra)
  const masked = f === "curp" && !value && c.curpMasked ? c.curpMasked : null;
  const err = c.errors[f];
  const id = `v-${f}`;
  return (
    <Field data-invalid={Boolean(err) || undefined}>
      <div className="flex items-baseline justify-between gap-2">
        <FieldLabel htmlFor={id} className="text-[15px]">
          {label} {optional && <span className="font-normal text-muted-foreground">(opcional)</span>}
          {masked && <span className="font-normal text-muted-foreground">· consultada</span>}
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
        placeholder={masked ?? placeholder}
        autoComplete="off"
        spellCheck={false}
        inputMode={f === "cuenta" ? "numeric" : "text"}
        aria-invalid={Boolean(err) || undefined}
        aria-describedby={hint ? `${id}-d` : undefined}
        className={`h-11 font-mono text-base tracking-wide md:text-base ${masked ? "placeholder:text-foreground/70" : ""}`}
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
      <Band tone="blocked" icon={<OctagonX className="size-5" />} title="La configuración firmada venció. El admin del nodo debe renovarla.">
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
      <Band tone="neutral" icon={<Unplug className="size-5" />} title="El nodo contestó algo inesperado. No se guardó nada.">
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
        <TextField c={c} f="curp" label="CURP" placeholder="18 caracteres" />
        <TextField c={c} f="cuenta" label="Cuenta CEA" optional placeholder="100200300" hint={compact ? undefined : "Viene en el recibo de agua."} />
      </fieldset>
      {c.failure?.kind !== "vencida" && (
        <div className="space-y-3">
          {!compact && <Quota />}
          <Button
            type="submit"
            size="lg"
            disabled={locked || busy}
            className={`h-12 w-full text-base font-semibold dark:bg-signal dark:text-signal-foreground dark:hover:brightness-110 ${c.pressing ? "translate-y-px ring-3 ring-ring/50" : ""}`}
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
  const mock = getPanelStore().source === "mock";
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader className="border-b">
          <SheetTitle className="text-xl">{nodeLabel(c)}</SheetTitle>
          <SheetDescription>Comprobante de este trámite</SheetDescription>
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
          {mock ? (
            <dd className="text-muted-foreground">simulada: sin firma real</dd>
          ) : (
            <dd className="flex items-center gap-1.5 text-ok">
              <Check className="size-4" /> verificada por el nodo de SEJUVE (EdDSA)
            </dd>
          )}
          <dt className="text-muted-foreground">JWS</dt>
          <dd className="font-mono text-[11px] break-all text-muted-foreground">{o.assertion.slice(0, 160)}…</dd>
        </dl>
        <p className="mx-4 border-l-4 border-border pl-3 text-sm text-muted-foreground">No trae la CURP ni la fecha de nacimiento.</p>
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
  let tone = "";
  let titleTone = "";
  let icon: React.ReactNode = (
    <span className="grid size-9 place-items-center">
      <Spinner className="size-5 text-muted-foreground" />
    </span>
  );
  let title = `Consultando a ${name}…`;
  let body: React.ReactNode = null;
  if (o?.status === "allow" && o.value) {
    tone = "border-ok/50";
    titleTone = "text-ok";
    icon = (
      <StatusIcon tone="ok">
        <Check className="size-5" strokeWidth={3} />
      </StatusIcon>
    );
    title = `Confirmado por ${name}`;
    body = (
      <p className="font-mono text-xs text-muted-foreground">
        Firmado {fmtHora(o.signedAt)} · vence {fmtHora(o.signedAt + 10 * 60_000)}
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
    title = `${name} no respondió en 5 s.`;
    body = <p className="text-[15px]">Revisa {a.doc}.</p>;
  } else if (o?.status === "deny") {
    tone = "border-blocked/60 border-l-[6px]";
    titleTone = "text-blocked";
    icon = (
      <StatusIcon tone="blocked">
        <OctagonX className="size-5" />
      </StatusIcon>
    );
    title = o.code === "FOLIO_SUBJECT_MISMATCH" ? "Ese folio ya está asociado a otra persona." : "Bloqueado: no hay fundamento legal para esa pregunta.";
    body = <p className="text-sm text-muted-foreground">Quedó en ambas bitácoras.</p>;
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
        {!o && <StepTrack step={r.step} outcome={o} />}
        <p className={`text-lg leading-snug font-semibold ${titleTone}`}>{title}</p>
        {body}
        {(o?.status === "allow" || o?.status === "unavailable") && (
          <div className="flex flex-wrap gap-2 pt-1">
            {o?.status === "allow" && (
              <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
                Ver comprobante
              </Button>
            )}
            {o?.status === "allow" && !o.value && (
              <Button size="sm" variant={c.reviewMarked ? "outline" : "default"} disabled={c.reviewMarked} onClick={c.markForReview} className={c.reviewMarked ? "" : "bg-signal text-signal-foreground hover:brightness-110"}>
                {c.reviewMarked ? "Marcado para revisión documental" : "Marcar para revisión documental"}
              </Button>
            )}
            {o?.status === "unavailable" && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <RefreshCw /> Reintentar (usa otra consulta)
              </Button>
            )}
          </div>
        )}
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
      <h3 className="text-3xl font-semibold tracking-tight">Llegaste al límite de 30 consultas por hora.</h3>
      <p className="mt-3 text-lg">
        Podrás volver a consultar en <span className="font-mono font-semibold tabular">{mm}:{String(ss).padStart(2, "0")}</span>.
      </p>
      <p className="mt-2 text-muted-foreground">Se avisó a tu supervisora. Lo capturado no se pierde.</p>
    </div>
  );
}

export function VerifyResult({ c, compact = false }: { c: VerifyController; compact?: boolean }) {
  const s = usePanelState();
  if (c.failure?.kind === "limite" || (s.limitUntil && s.limitUntil > Date.now() && c.phase === "editando" && c.rows.length === 0 && c.failure)) {
    return <LimitScreen until={s.limitUntil ?? Date.now() + (c.failure?.kind === "limite" ? c.failure.retryAfterS * 1000 : 0)} />;
  }
  if (c.rows.length === 0) {
    return compact ? null : <OutboundPreview hasCuenta={Boolean(c.cuenta)} />;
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
            {!compact && sm.detail && <p className="mt-1 text-[15px]">{sm.detail}</p>}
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
