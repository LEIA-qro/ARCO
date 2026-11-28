"use client";
/**
 * Escenario del Modo demo. Un guion declarativo que escribe y oprime los MISMOS controles de las
 * vistas reales (formulario de la operadora, integridad, evidencia); la partitura reacciona a los
 * eventos que esas acciones generan. Avanza solo con sus tiempos; → / espacio / PageDown adelantan
 * el paso en curso (lo terminan rápido, nunca lo deshacen). Nunca retrocede sobre algo ya enviado.
 */
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { ArcoLockup } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { newFolio } from "@/lib/arco/client";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { ease } from "@/lib/motion";
import { PURPOSE, unauthorizedPredial, VerifyFailed } from "../lib/api";
import { EvidencePanel, IsoControlList, useEvidence, type EvidenceController } from "../evidencia/evidence";
import { IntegrityPanel, useIntegrity, type IntegrityController } from "../integridad/integrity";
import { tamperDelete } from "../lib/ledger";
import { usePanelEvents, usePanelHubStatus, useQueryParam } from "../lib/hooks";
import { resetDemoSession, setPanelState, setRole, usePanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";
import { Partitura } from "../partitura/partitura";
import { KpiStrip } from "../red/kpi-strip";
import { MetaSign } from "../red/red-view";
import { useVerify, type VerifyController } from "../verificar/use-verify";
import { VerifyForm, VerifyResult } from "../verificar/verify-view";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Who = "nadie" | "operadora" | "cliente" | "dpo";

interface StepDef {
  caption: string;
  /** subtítulo alterno a mitad del paso (paso 3) */
  who: Who;
}

const STEPS: StepDef[] = [
  { caption: "Cuatro dependencias corriendo en nuestras laptops, sin internet.", who: "nadie" },
  { caption: "Una joven pide el apoyo. SEJUVE verifica sin pedirle documentos.", who: "operadora" },
  { caption: "Un funcionario curioso pregunta a Finanzas si esta persona debe predial.", who: "cliente" },
  { caption: "Alguien borra ese registro directamente en la base.", who: "dpo" },
  { caption: "Cada consulta deja evidencia ISO 27001, exportable con un botón.", who: "dpo" },
  { caption: "ARCO: verificar sin copiar.", who: "nadie" },
];
const LAST = STEPS.length - 1;

interface Attack {
  status: "listo" | "enviando" | "bloqueado" | "error";
  tx_id?: string;
  code?: string;
  message?: string;
}

export function DemoStage() {
  const events = usePanelEvents();
  const s = usePanelState();
  const verify = useVerify();
  const integ = useIntegrity();
  const evid = useEvidence();
  const [step, setStep] = useState(0);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [caption, setCaption] = useState(STEPS[0].caption);
  const [attack, setAttack] = useState<Attack>({ status: "listo" });
  const [tampered, setTampered] = useState<number | null>(null);
  const [preflight, setPreflight] = useState<null | "revisando" | "ok">(null);
  const [focus, setFocus] = useState<string[] | null>(null);
  // el escenario muestra solo lo de esta sesión: antes de correr, la partitura está quieta
  const [mountedAt] = useState(() => Date.now());
  const since = (s.sessionStart ?? mountedAt) / 1000 - 1;
  const breaks = useMemo(
    () => s.chainChecks.filter((x) => !x.ok && x.breakTs && x.breakAt).map((x) => ({ ts: x.breakTs as number, seq: x.breakAt as number })).filter((x, i, a) => a.findIndex((y) => y.seq === x.seq) === i),
    [s.chainChecks],
  );
  const stageEvents = useMemo(() => events.filter((e) => e.ts >= since), [events, since]);

  // las acciones del guion siempre ven los controladores más recientes
  const refs = useRef({ verify, integ, evid });
  refs.current = { verify, integ, evid };
  const ctl = useRef({ skip: false, paused: false, target: 0, epoch: 0 });
  const attackTx = useRef<string | null>(null);

  // el escenario no lleva tráfico de fondo: solo lo que hace el guion
  useEffect(() => {
    const store = getPanelStore();
    store.setAmbient(false);
    return () => store.setAmbient(true);
  }, []);

  const wait = useCallback(async (ms: number) => {
    const epoch = ctl.current.epoch;
    let left = ms;
    while (left > 0) {
      if (ctl.current.skip || ctl.current.epoch !== epoch) return;
      await sleep(50);
      if (!ctl.current.paused) left -= 50;
    }
  }, []);

  const fast = () => ctl.current.skip;

  const doAttack = useCallback(async () => {
    setAttack({ status: "enviando" });
    try {
      const r = await unauthorizedPredial({ folio: newFolio(), purpose_code: PURPOSE, curp: MOCK_APPLICANTS.elegible.curp });
      attackTx.current = r.tx_id;
      setAttack({ status: "bloqueado", tx_id: r.tx_id, code: r.code });
      setFocus([r.tx_id]);
      return r.tx_id;
    } catch (e) {
      setAttack({ status: "error", message: e instanceof VerifyFailed ? e.failure.kind : String(e) });
      return null;
    }
  }, []);

  const runStep = useCallback(
    async (i: number): Promise<void> => {
      ctl.current.skip = i < ctl.current.target;
      setStep(i);
      setCaption(STEPS[i].caption);
      const who = STEPS[i].who;
      if (who === "operadora") {
        setRole("operador");
      } else if (who === "cliente") {
        setPanelState({ role: "operador", persona: "cliente_alterado" });
      } else if (who === "dpo") setRole("dpo");

      if (i === 1) {
        setFocus(null);
        await wait(900);
        const c = refs.current.verify;
        await c.typeInto("folio", newFolio(), fast() ? 0 : 25);
        await c.typeInto("curp", MOCK_APPLICANTS.elegible.curp, fast() ? 0 : 25);
        await c.typeInto("cuenta", MOCK_APPLICANTS.elegible.cuenta_cea, fast() ? 0 : 25);
        await wait(500);
        await refs.current.verify.press();
        await wait(9000);
      } else if (i === 2) {
        setFocus(null);
        await wait(1400);
        await doAttack();
        await wait(11000);
      } else if (i === 3) {
        await wait(1500);
        const tx = attackTx.current;
        const seq = tx ? tamperDelete("sejuve", tx) : null;
        setTampered(seq);
        await wait(4500);
        setCaption("La cadena se rompe, la bitácora de Finanzas no coincide, y lo detectamos.");
        await refs.current.integ.press(fast());
        await wait(9000);
      } else if (i === 4) {
        setFocus(null);
        await wait(2500);
        await refs.current.evid.press(fast());
        await wait(10000);
      }
    },
    [wait, doAttack],
  );

  const start = useCallback(async () => {
    if (running) return;
    const epoch = ++ctl.current.epoch;
    setRunning(true);
    setPaused(false);
    ctl.current.paused = false;
    setPreflight("revisando");
    await sleep(ctl.current.target > 0 ? 50 : 900);
    setPreflight("ok");
    resetDemoSession();
    setTampered(null);
    setAttack({ status: "listo" });
    refs.current.verify.reset();
    for (let i = 1; i <= LAST; i++) {
      if (ctl.current.epoch !== epoch) return;
      await runStep(i);
    }
    setRunning(false);
  }, [running, runStep]);

  const advance = useCallback(() => {
    if (!running) {
      if (step === 0) void start();
      return;
    }
    ctl.current.skip = true;
  }, [running, step, start]);

  const reset = useCallback(() => {
    ctl.current.epoch++;
    ctl.current.skip = false;
    ctl.current.target = 0;
    setRunning(false);
    setPaused(false);
    ctl.current.paused = false;
    setStep(0);
    setCaption(STEPS[0].caption);
    setPreflight(null);
    setAttack({ status: "listo" });
    setTampered(null);
    setFocus(null);
    refs.current.verify.reset();
    setPanelState({ persona: "rol" });
  }, []);

  // clicker del presentador
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        if (t && t.tagName === "BUTTON" && e.key === " ") return;
        e.preventDefault();
        advance();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance]);

  // ?paso=N para revisar y ensayar: corre rápido hasta N y ahí sigue a su ritmo
  const paso = useQueryParam("paso");
  const auto = useRef(false);
  useEffect(() => {
    if (!paso || auto.current) return;
    const n = Number(paso);
    if (!Number.isFinite(n) || n < 1) return;
    auto.current = true;
    ctl.current.target = Math.min(LAST, n);
    void start();
  }, [paso, start]);

  useEffect(() => () => setPanelState({ persona: "rol" }), []);

  return (
    <div className="flex h-[calc(100svh-5.5rem)] min-h-[600px] flex-col">
      <div className="border-b px-5 pt-3 pb-3 md:px-8">
        <KpiStrip events={events} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section aria-label="Pantalla del rol" className="flex min-h-0 flex-col border-b lg:w-[38%] lg:border-r lg:border-b-0">
          <RoleHeader who={STEPS[step].who} />
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-3 pb-5 md:px-6">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.35, ease: ease.out }}>
                {step === 0 && <Intro preflight={preflight} onStart={() => void start()} />}
                {step === 1 && <StageVerify c={verify} />}
                {step === 2 && <AttackPane a={attack} onFire={() => void doAttack()} />}
                {step === 3 && <StageIntegrity c={integ} tampered={tampered} />}
                {step === 4 && <StageEvidence c={evid} />}
                {step === 5 && <Closing />}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
        <section aria-label="Partitura de custodia" className="relative flex min-h-[360px] min-w-0 flex-1 flex-col">
          <div className="px-4 pt-3 pb-1">
            <MetaSign />
          </div>
          <Partitura events={stageEvents} windowS={step === LAST ? 150 : 45} focus={focus} breaks={breaks} className="min-h-0 flex-1 px-2 pb-1" />
        </section>
      </div>
      <footer className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t bg-background px-5 py-3 md:px-8">
        <p className="min-w-0 flex-1" aria-live="polite">
          <span className="mr-3 font-mono text-sm text-muted-foreground tabular">{step} de {LAST}</span>
          <span className="text-[clamp(1.25rem,1.9vw,1.75rem)] leading-tight font-semibold tracking-tight">{caption}</span>
        </p>
        <div className="flex items-center gap-2">
          {!running && step === 0 ? (
            <Button size="lg" className="h-11 px-5 text-base font-semibold" onClick={() => void start()}>
              <Play /> Correr demostración
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="icon-lg"
                aria-label={paused ? "Reanudar" : "Pausa"}
                disabled={!running}
                onClick={() => {
                  ctl.current.paused = !paused;
                  setPaused(!paused);
                }}
              >
                {paused ? <Play /> : <Pause />}
              </Button>
              <Button variant="outline" size="lg" onClick={advance} disabled={!running}>
                <SkipForward /> Siguiente <Kbd>→</Kbd>
              </Button>
              <Button variant="ghost" size="icon-lg" aria-label="Reiniciar" onClick={reset}>
                <RotateCcw />
              </Button>
            </>
          )}
        </div>
      </footer>
      <span className="sr-only">{s.role}</span>
    </div>
  );
}

function RoleHeader({ who }: { who: Who }) {
  const t: Record<Who, { name: string; node: string; tag?: string }> = {
    nadie: { name: "Vista de demostración", node: "Cuatro nodos · un observador" },
    operadora: { name: "Operadora de trámite", node: "SEJUVE" },
    cliente: { name: "Cliente alterado", node: "SEJUVE", tag: "Intento" },
    dpo: { name: "Oficial de Protección de Datos", node: "SEJUVE" },
  };
  const x = t[who];
  return (
    <div className="flex items-end justify-between gap-3 border-b px-5 pt-4 pb-3 md:px-6">
      <div>
        <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">{x.node}</p>
        <p className="text-2xl font-semibold tracking-tight">{x.name}</p>
      </div>
      {x.tag && <span className="rounded-sm bg-signal px-2 py-0.5 text-sm font-semibold text-brand">{x.tag}</span>}
    </div>
  );
}

function Intro({ preflight, onStart }: { preflight: null | "revisando" | "ok"; onStart: () => void }) {
  const st = usePanelHubStatus();
  const mock = getPanelStore().source === "mock";
  const items = ["SEJUVE", "Registro Civil", "CEA", "Finanzas", "Hub (observador)"];
  return (
    <div className="space-y-6 pt-2">
      <p className="text-[clamp(1.5rem,2.2vw,2.25rem)] leading-tight font-semibold tracking-tight">Cada dependencia es un carril. El dato vive en el suyo; solo la puntada cruza.</p>
      <ul className="space-y-1.5">
        {items.map((n) => (
          <li key={n} className="flex items-center gap-2.5 text-[17px]">
            {preflight === "ok" || (preflight === null && (mock || st.state === "abierto")) ? <Check className="size-5 text-ok" /> : <span className="size-5 rounded-full border border-border" />}
            {n}
            <span className="font-mono text-xs text-muted-foreground">{mock ? "simulado" : n.startsWith("Hub") ? st.state : "se comprueba al verificar"}</span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">Al correr, las cifras cuentan desde este momento. No se borra ninguna bitácora.</p>
      <Button size="lg" className="h-12 px-6 text-base font-semibold" onClick={onStart}>
        <Play /> Correr demostración
      </Button>
    </div>
  );
}

function StageVerify({ c }: { c: VerifyController }) {
  return (
    <div className="space-y-4">
      <p className="font-mono text-xs text-muted-foreground">Finalidad: Programa Juventudes 2026 · SEJUVE-JUVENTUDES-2026</p>
      {c.rows.length === 0 ? <VerifyForm c={c} compact /> : <VerifyResult c={c} compact />}
    </div>
  );
}

function AttackPane({ a, onFire }: { a: Attack; onFire: () => void }) {
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-1.5 text-[15px]">
        <dt className="text-muted-foreground">Pregunta a</dt>
        <dd className="font-semibold">Finanzas</dd>
        <dt className="text-muted-foreground">Pregunta</dt>
        <dd>¿Esta persona debe predial?</dd>
        <dt className="text-muted-foreground">Finalidad</dt>
        <dd>Juventudes 2026 (no hay póliza con Finanzas)</dd>
      </dl>
      <Button size="lg" variant="outline" className="h-12 w-full border-signal text-base font-semibold" disabled={a.status !== "listo"} onClick={onFire}>
        Consultar predial a Finanzas
      </Button>
      {a.status === "bloqueado" && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: ease.out }} className="border-l-4 border-blocked py-1 pl-5" role="status">
          <p className="flex items-center gap-3 text-2xl font-semibold tracking-tight text-blocked">
            <span className="block h-2.5 w-8 rounded-[1px] bg-blocked" aria-hidden />
            Bloqueado
          </p>
          <p className="mt-2 text-[17px] font-medium">No hay fundamento legal para esa pregunta.</p>
          <p className="mt-1 text-[15px] text-muted-foreground">
            <span className="font-mono text-sm text-blocked">{a.code}</span> · quedó registrado en la bitácora de SEJUVE y en la de Finanzas, con el mismo tx_id.
          </p>
          <p className="mt-3 text-lg font-semibold">Finanzas: 0 registros leídos.</p>
        </motion.div>
      )}
      {a.status === "error" && <p className="text-blocked">No se pudo enviar: {a.message}</p>}
    </div>
  );
}

function StageIntegrity({ c, tampered }: { c: IntegrityController; tampered: number | null }) {
  return (
    <div className="space-y-5">
      {tampered !== null ? (
        <p className="border-l-4 border-signal py-1 pl-4 text-[15px]">
          Alguien borró la entrada <span className="font-mono font-semibold">seq {tampered}</span> directamente en la base de SEJUVE. No se emitió ningún evento: el mapa no cambia.
        </p>
      ) : (
        <p className="text-[15px] text-muted-foreground">La bitácora de SEJUVE, tal como está en su base.</p>
      )}
      <IntegrityPanel c={c} compact />
    </div>
  );
}

function StageEvidence({ c }: { c: EvidenceController }) {
  const events = usePanelEvents();
  return (
    <div className="space-y-5">
      <div>
        <h3 className="mb-1 text-[15px] font-semibold">Controles con evidencia en esta sesión</h3>
        <IsoControlList events={events} limit={6} />
      </div>
      <EvidencePanel c={c} compact />
    </div>
  );
}

function Closing() {
  return (
    <div className="space-y-6 pt-4">
      <ArcoLockup className="h-20 w-auto text-brand dark:text-foreground" />
      <p className="text-[clamp(2rem,3vw,3rem)] leading-[1.05] font-semibold tracking-tight">Verificar sin copiar.</p>
      <ul className="space-y-2 text-[17px]">
        <li>El dato se quedó en su carril.</li>
        <li>Lo que no tenía fundamento se bloqueó y quedó en dos bitácoras.</li>
        <li>El registro borrado se detectó.</li>
        <li>La evidencia sale con un botón. Software libre.</li>
      </ul>
    </div>
  );
}
