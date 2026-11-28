"use client";
/**
 * Vista de presentador (`/pitch/presentador/`): la laptop de quien habla mientras el proyector muestra
 * `/pitch/`. Se lee de reojo a metro y medio: lo que se dice ahora, lo que sigue, el reloj contra los
 * 3:00 y el plan por escena.
 *
 * No monta escenas: sigue a la ventana del público por `BroadcastChannel` (mismo origen, sin red) y le
 * manda órdenes (siguiente, anterior…). Sin ventana del público no hay nada que seguir: lo dice y
 * ofrece abrirla. El reloj se escribe por ref; React solo repinta al cambiar de posición o de aviso.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { CATALOGO } from "../catalogo";
import { abrirCanal, type EstadoPitch, type MensajePitch, type Orden } from "./canal";
import { AVISO, PRESUPUESTO, minutos, planDe, siguientePosicion } from "./plan";
import { ESCENAS_PITCH, SECUENCIA } from "./secuencia";
import { AVANZA, RETROCEDE, alternarPantallaCompleta } from "./teclas";
import { useTemaPitch } from "./tema";

const PLAN = planDe(ESCENAS_PITCH);
const TITULO = new Map(CATALOGO.map((m) => [m.id, m.titulo]));
const titulo = (i: number) => TITULO.get(ESCENAS_PITCH[i].momento) ?? ESCENAS_PITCH[i].nombre;

/** cada cuánto saluda a la ventana del público, y cuánto silencio la da por cerrada */
const SALUDO_MS = 1500;
const SILENCIO_MS = 4000;

type Tiempo = "espera" | "corre" | "aviso" | "cumplido";

const tiempoDe = (s: number | null): Tiempo => (s === null ? "espera" : s >= PRESUPUESTO ? "cumplido" : s >= AVISO ? "aviso" : "corre");

/**
 * Una nota puede abrir con una acotación entre paréntesis («(clic) …la consulta viaja…», o entera:
 * «(en silencio; clic para arrancar el contador)»). La acotación no se dice: va más tenue que la voz.
 */
function Nota({ texto }: { texto: string }) {
  const m = texto.match(/^(\([^)]*\))\s*([\s\S]*)$/);
  if (!m) return <>{texto}</>;
  return (
    <>
      <span className="font-normal text-muted-foreground">{m[1]}</span>
      {m[2] && ` ${m[2]}`}
    </>
  );
}

export function Presentador() {
  useTemaPitch();
  const [estado, setEstado] = useState<EstadoPitch | null>(null);
  const [conectada, setConectada] = useState(false);
  const [tiempo, setTiempo] = useState<Tiempo>("espera");
  const canal = useRef<ReturnType<typeof abrirCanal>>(null);
  const visto = useRef(0);
  const actual = useRef<EstadoPitch | null>(null);
  const reloj = useRef<HTMLSpanElement>(null);
  const resta = useRef<HTMLSpanElement>(null);
  const clic = useRef<HTMLSpanElement>(null);

  const ordenar = useCallback((orden: Orden) => canal.current?.enviar({ tipo: "orden", orden }), []);

  useEffect(() => {
    const recibir = (m: MensajePitch) => {
      if (m.tipo !== "estado") return;
      visto.current = Date.now();
      setConectada(true);
      const a = actual.current;
      if (a && a.i === m.i && a.beat === m.beat && a.origen === m.origen && a.auto === m.auto) return;
      actual.current = m;
      setEstado(m);
    };
    const c = abrirCanal(recibir);
    canal.current = c;
    c?.enviar({ tipo: "hola" });
    const saludo = setInterval(() => {
      c?.enviar({ tipo: "hola" });
      if (Date.now() - visto.current > SILENCIO_MS) setConectada(false);
    }, SALUDO_MS);
    return () => {
      clearInterval(saludo);
      c?.cerrar();
      canal.current = null;
    };
  }, []);

  // el reloj: texto por ref cuatro veces por segundo; React solo se entera al cruzar un aviso
  useEffect(() => {
    const pintar = () => {
      const e = actual.current;
      const s = e?.origen ? (Date.now() - e.origen) / 1000 : null;
      if (reloj.current) reloj.current.textContent = minutos(s ?? 0);
      if (resta.current) {
        resta.current.textContent =
          s === null ? `de ${minutos(PRESUPUESTO)}` : s >= PRESUPUESTO ? `${minutos(s - PRESUPUESTO)} de más` : `quedan ${minutos(PRESUPUESTO - s + 0.999)}`;
      }
      if (clic.current) {
        // cuánto falta, según el plan, para el clic que cierra este beat
        const t = e && e.i >= 0 ? PLAN.tramos[e.i] : null;
        const fin = t && e ? (t.beats[e.beat + 1] ?? t.fin) : null;
        const d = s === null || fin === null ? null : Math.round(s - fin);
        clic.current.textContent = d === null ? "" : d > 0 ? `clic del plan hace ${d} s` : `clic del plan en ${-d} s`;
        clic.current.dataset.tarde = d !== null && d > 3 ? "1" : "0";
      }
      setTiempo(tiempoDe(s));
    };
    pintar();
    const id = setInterval(pintar, 250);
    return () => clearInterval(id);
  }, [estado]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof HTMLElement && e.target.closest("a, button") && (e.key === "Enter" || e.key === " ")) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (AVANZA.has(k)) ordenar("siguiente");
      else if (RETROCEDE.has(k)) ordenar("anterior");
      else if (k === "Home") ordenar("inicio");
      else if (k === "End") ordenar("fin");
      else if (k === "r") ordenar("reiniciar");
      else if (k === "f") alternarPantallaCompleta();
      else if (k !== "F5") return;
      e.preventDefault();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ordenar]);

  const otraSecuencia = estado !== null && estado.secuencia.join() !== SECUENCIA.join();
  const i = estado && !otraSecuencia ? estado.i : -1;
  const beat = estado?.beat ?? 0;
  const escena = i >= 0 ? ESCENAS_PITCH[i] : null;

  const guion = useMemo(() => {
    if (!escena) return { ahora: null, sigue: null, sola: false, otra: null as string | null };
    const sig = siguientePosicion({ i, beat }, ESCENAS_PITCH);
    return {
      ahora: escena.notas?.[beat] ?? null,
      sigue: sig ? (ESCENAS_PITCH[sig.i].notas?.[sig.beat] ?? null) : null,
      // sin espera, el beat siguiente entra solo
      sola: escena.beats[beat].hold === undefined && beat < escena.beats.length - 1,
      otra: sig && sig.i !== i ? titulo(sig.i) : null,
    };
  }, [escena, i, beat]);

  return (
    <main className="flex min-h-dvh flex-col bg-background text-foreground selection:bg-signal selection:text-signal-foreground">
      <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 border-b px-6 pt-6 pb-5 lg:px-10">
        <div className="flex items-baseline gap-5">
          <h1 className="sr-only">Vista de presentador</h1>
          <span
            ref={reloj}
            role="timer"
            aria-label="Tiempo transcurrido"
            className={cn(
              "font-mono text-[clamp(4rem,9vw,6rem)] leading-none font-medium tracking-tight tabular-nums transition-colors duration-500",
              tiempo === "espera" && "text-muted-foreground",
              tiempo === "aviso" && "text-signal",
              tiempo === "cumplido" && "rounded-lg bg-foreground px-4 text-background",
            )}
          >
            0:00
          </span>
          <span className="flex flex-col gap-1.5 text-lg leading-none">
            <span ref={resta} className={cn("font-mono tabular-nums", tiempo === "aviso" || tiempo === "cumplido" ? "font-medium text-foreground" : "text-muted-foreground")}>
              de {minutos(PRESUPUESTO)}
            </span>
            <span className="text-muted-foreground">
              {tiempo === "espera" && "El reloj arranca con el primer clic del gancho"}
              {tiempo === "corre" && <span ref={clic} className="font-mono tabular-nums data-[tarde=1]:text-foreground" />}
              {tiempo === "aviso" && "Ve cerrando"}
              {tiempo === "cumplido" && "Tiempo cumplido"}
            </span>
          </span>
        </div>
        <p className="flex items-center gap-3 text-base text-muted-foreground" aria-live="polite">
          <span aria-hidden="true" className={cn("size-2.5 rounded-full", conectada ? "bg-ok" : "border border-muted-foreground")} />
          {conectada ? (estado?.auto ? "Pantalla del público conectada · automático" : "Pantalla del público conectada") : "Sin pantalla del público"}
        </p>
      </header>

      <div className="grid flex-1 gap-x-12 gap-y-8 px-6 py-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:px-10">
        <section aria-label="Guion" className="flex min-w-0 flex-col">
          {!conectada || otraSecuencia ? (
            <SinPublico otraSecuencia={otraSecuencia} />
          ) : !escena ? (
            <>
              <p className="max-w-[26ch] text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.2] font-medium text-balance">Todo listo. La pantalla del público espera el primer clic.</p>
              <p className="mt-6 max-w-[60ch] text-xl leading-snug text-muted-foreground">
                El primer clic muestra el gancho, en cero. El segundo arranca el contador y este reloj.
              </p>
            </>
          ) : (
            <>
              <p className="text-lg text-muted-foreground">
                <span className="font-medium text-foreground">{titulo(i)}</span>
                <span className="mx-2.5" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums">
                  paso {beat + 1} de {escena.beats.length}
                </span>
              </p>
              <p className="mt-4 max-w-[36ch] text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.22] font-medium text-pretty">
                {guion.ahora ? <Nota texto={guion.ahora} /> : "Sin nota para este paso."}
              </p>
              <div className="mt-auto border-t pt-6">
                <p className="text-lg text-muted-foreground">
                  {guion.sigue === null ? "Fin" : guion.sola ? "Entra sola" : "Al siguiente clic"}
                  {guion.otra && (
                    <>
                      <span className="mx-2.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-foreground">{guion.otra}</span>
                    </>
                  )}
                </p>
                <p className="mt-2 line-clamp-3 max-w-[60ch] text-2xl leading-snug text-muted-foreground">
                  {guion.sigue ?? "El cierre se queda en pantalla para las preguntas."}
                </p>
              </div>
            </>
          )}
        </section>

        <aside aria-label="Plan por escena" className="lg:border-l lg:pl-10">
          <ol className="flex flex-col">
            {ESCENAS_PITCH.map((e, k) => {
              const t = PLAN.tramos[k];
              const es = k === i;
              return (
                <li
                  key={e.id}
                  aria-current={es ? "step" : undefined}
                  className={cn("flex items-baseline justify-between gap-4 border-b py-2.5 text-lg last:border-b-0", es ? "font-medium text-foreground" : k < i ? "text-muted-foreground/60" : "text-muted-foreground")}
                >
                  <span className="flex min-w-0 items-baseline gap-3">
                    <span aria-hidden="true" className={cn("size-2 shrink-0 translate-y-[-0.15em] rounded-full", es ? "bg-signal" : "bg-transparent")} />
                    <span className="truncate">{titulo(k)}</span>
                  </span>
                  <span className="shrink-0 font-mono text-base tabular-nums">
                    {minutos(Math.max(0, t.inicio))}–{minutos(t.fin)}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Tiempos de la corrida automática: {minutos(PLAN.total)} de {minutos(PRESUPUESTO)}.
          </p>
        </aside>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-4 border-t px-6 py-4 lg:px-10">
        <div className="flex gap-3">
          <Button variant="outline" size="lg" className="h-12 px-5 text-base" disabled={!conectada} onClick={() => ordenar("anterior")}>
            Anterior
          </Button>
          <Button size="lg" className="h-12 min-w-44 px-6 text-base" disabled={!conectada} onClick={() => ordenar("siguiente")}>
            Siguiente
          </Button>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" className="h-10 text-sm text-muted-foreground" disabled={!conectada || !escena} onClick={() => ordenar("reiniciar")}>
            Reiniciar escena
          </Button>
          <Button variant="ghost" className="h-10 text-sm text-muted-foreground" disabled={!conectada || !escena} onClick={() => ordenar("inicio")}>
            Volver al inicio
          </Button>
        </div>
      </footer>
    </main>
  );
}

function SinPublico({ otraSecuencia }: { otraSecuencia: boolean }) {
  return (
    <div className="flex flex-col items-start">
      <p className="max-w-[24ch] text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.2] font-medium text-balance">
        {otraSecuencia ? "La pantalla del público tiene otra versión de la presentación." : "Abre la presentación en la pantalla del público."}
      </p>
      <p className="mt-5 max-w-[58ch] text-xl leading-snug text-muted-foreground">
        {otraSecuencia
          ? "Recarga las dos ventanas para que sigan la misma secuencia."
          : "Esta vista sigue a la ventana de la presentación en este mismo navegador. Ábrela, llévala al proyector y ponla en pantalla completa con F."}
      </p>
      {!otraSecuencia && (
        <Button size="lg" className="mt-8 h-12 px-6 text-base" onClick={() => window.open("/pitch/", "arco-pitch")}>
          Abrir la presentación
        </Button>
      )}
    </div>
  );
}
