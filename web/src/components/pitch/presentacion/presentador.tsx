"use client";
/**
 * Vista de presentador (`/pitch/presentador/`): la laptop de quien habla mientras el proyector muestra
 * `/pitch/`. Se lee de reojo a metro y medio: lo que se dice ahora, lo que sigue, el reloj contra los
 * 3:00 y el plan por escena.
 *
 * No monta escenas: sigue a la ventana del público por `BroadcastChannel` (mismo origen, sin red) y le
 * manda órdenes (siguiente, anterior, negro, automático…). Sin ventana del público no hay nada que
 * seguir: lo dice y ofrece abrirla donde iba. Con más de una abierta sigue a una sola (la que se está
 * viendo; `elegirPublico`), solo a ella le manda las órdenes, y avisa. El reloj se escribe por ref;
 * React solo repinta al cambiar de posición o de aviso.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { CATALOGO } from "../catalogo";
import { abrirCanal, elegirPublico, type EstadoPitch, type MensajePitch, type Orden, type PublicoVisto } from "./canal";
import { AVISO, PRESUPUESTO, hashDe, minutos, planDe, siguientePosicion } from "./plan";
import { enAnexo, ESCENAS_PITCH, RECORRIDO } from "./secuencia";
import { AVANZA, RETROCEDE, alternarPantallaCompleta } from "./teclas";
import { useTemaPitch } from "./tema";

const PLAN = planDe(ESCENAS_PITCH);
const TITULO = new Map(CATALOGO.map((m) => [m.id, m.titulo]));
const titulo = (i: number) => TITULO.get(RECORRIDO[i].momento) ?? RECORRIDO[i].nombre;
const IDS = RECORRIDO.map((e) => e.id).join();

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

/** aviso cuando contestan dos o más ventanas del público (una pestaña de ensayo olvidada) */
const UN_PUBLICO_MAS = "Hay más de una pantalla del público abierta";

export function Presentador() {
  useTemaPitch();
  const [estado, setEstado] = useState<EstadoPitch | null>(null);
  const [conectada, setConectada] = useState(false);
  const [publicos, setPublicos] = useState(0);
  const [tiempo, setTiempo] = useState<Tiempo>("espera");
  const canal = useRef<ReturnType<typeof abrirCanal>>(null);
  const vistos = useRef(new Map<string, PublicoVisto>());
  const elegido = useRef<string | null>(null);
  const actual = useRef<EstadoPitch | null>(null);
  const reloj = useRef<HTMLSpanElement>(null);
  const resta = useRef<HTMLSpanElement>(null);
  const clic = useRef<HTMLSpanElement>(null);

  // solo la ventana que se sigue obedece (una pestaña de ensayo olvidada no se mueve)
  const ordenar = useCallback((orden: Orden) => canal.current?.enviar({ tipo: "orden", orden, para: elegido.current ?? undefined }), []);

  useEffect(() => {
    const decidir = () => {
      const { elegido: id, vivos } = elegirPublico(vistos.current, Date.now(), SILENCIO_MS);
      elegido.current = id;
      setPublicos(vivos);
      setConectada(id !== null);
      const m = id ? (vistos.current.get(id)?.estado ?? null) : null;
      if (!m) return;
      const a = actual.current;
      if (a && a.id === m.id && a.i === m.i && a.beat === m.beat && a.origen === m.origen && a.auto === m.auto && a.negro === m.negro) return;
      actual.current = m;
      setEstado(m);
    };
    const recibir = (m: MensajePitch) => {
      if (m.tipo !== "estado" || typeof m.id !== "string") return;
      vistos.current.set(m.id, { estado: m, visto: Date.now() });
      decidir();
    };
    const c = abrirCanal(recibir);
    canal.current = c;
    c?.enviar({ tipo: "hola" });
    const saludo = setInterval(() => {
      c?.enviar({ tipo: "hola" });
      // las que callaron salen de la cuenta
      for (const [id, v] of vistos.current) if (Date.now() - v.visto > 3 * SILENCIO_MS) vistos.current.delete(id);
      decidir();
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
    // como en /pitch/: un botón que tomó el foco con el ratón no se queda con el Enter ni el espacio
    // del clicker (avanzar no puede convertirse en «Anterior»); solo si se llegó a él con Tab
    let tabulando = false;
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Tab") tabulando = true;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const enControl = e.target instanceof HTMLElement && e.target.closest("a, button");
      if (enControl && tabulando && (k === "Enter" || k === " ")) return;
      if (e.repeat) {
        if (AVANZA.has(k) || RETROCEDE.has(k) || ["Home", "End", "r", "a", "b", ".", "f", "F5"].includes(k)) e.preventDefault();
        return;
      }
      if (AVANZA.has(k)) ordenar("siguiente");
      else if (RETROCEDE.has(k)) ordenar("anterior");
      else if (k === "Home") ordenar("inicio");
      else if (k === "End") ordenar("fin");
      else if (k === "r") ordenar("reiniciar");
      else if (k === "b" || k === ".") ordenar("negro");
      else if (k === "a") ordenar("auto");
      else if (k === "f") alternarPantallaCompleta();
      else if (k !== "F5") return;
      e.preventDefault();
      if (enControl && document.activeElement instanceof HTMLElement) document.activeElement.blur();
    };
    const puntero = () => {
      tabulando = false;
    };
    window.addEventListener("keydown", tecla);
    window.addEventListener("pointerdown", puntero, { passive: true });
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("pointerdown", puntero);
    };
  }, [ordenar]);

  /** un botón usado con el ratón suelta el foco: la siguiente tecla del clicker vuelve a ser del clicker */
  const boton = (orden: Orden) => (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.blur();
    ordenar(orden);
  };

  const otraSecuencia = estado !== null && estado.secuencia.join() !== IDS;
  const i = estado && !otraSecuencia ? estado.i : -1;
  const beat = estado?.beat ?? 0;
  const escena = i >= 0 ? (RECORRIDO[i] ?? null) : null;

  const guion = useMemo(() => {
    if (!escena) return { ahora: null, sigue: null, sola: false, otra: null as string | null };
    const sig = siguientePosicion({ i, beat }, RECORRIDO);
    return {
      ahora: escena.notas?.[beat] ?? null,
      sigue: sig ? (RECORRIDO[sig.i].notas?.[sig.beat] ?? null) : null,
      // sin espera, el beat siguiente entra solo
      sola: escena.beats[beat].hold === undefined && beat < escena.beats.length - 1,
      otra: sig && sig.i !== i ? titulo(sig.i) : null,
    };
  }, [escena, i, beat]);

  return (
    // alto fijo de la ventana: una nota larga se encoge o se corta, pero «lo que sigue» y los botones
    // nunca se salen de la pantalla (1366×768, 1280×720)
    <main translate="no" className="flex h-dvh flex-col overflow-hidden bg-background text-foreground selection:bg-signal selection:text-signal-foreground">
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
        <div className="flex flex-col items-end gap-1.5" aria-live="polite">
          <p className="flex items-center gap-3 text-base text-muted-foreground">
            <span aria-hidden="true" className={cn("size-2.5 rounded-full", conectada ? "bg-ok" : "border border-muted-foreground")} />
            {conectada ? `Pantalla del público conectada${estado?.auto ? " · automático" : ""}` : "Sin pantalla del público"}
            {conectada && estado?.negro && <span className="rounded-md bg-foreground px-2 py-0.5 font-medium text-background">En negro</span>}
          </p>
          {publicos > 1 && (
            <p className="text-base font-medium text-foreground">
              {UN_PUBLICO_MAS} ({publicos}): sigo a la que se ve. Cierra las que sobran.
            </p>
          )}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 gap-x-12 gap-y-8 overflow-hidden px-6 py-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:px-10">
        <section aria-label="Guion" className="flex min-h-0 min-w-0 flex-col overflow-hidden">
          {!conectada || otraSecuencia ? (
            <SinPublico otraSecuencia={otraSecuencia} ultimo={actual.current} />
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
              <p
                className={cn(
                  "mt-4 min-h-0 max-w-[36ch] overflow-hidden leading-[1.22] font-medium text-pretty",
                  // una nota larga (el gancho, Finanzas) baja de cuerpo para caber en una laptop de 768 px de alto
                  (guion.ahora?.length ?? 0) > 150 ? "text-[clamp(1.25rem,min(2.4vw,3.6vh),2.25rem)]" : "text-[clamp(1.5rem,min(3.4vw,5vh),2.75rem)]",
                )}
              >
                {guion.ahora ? <Nota texto={guion.ahora} /> : "Sin nota para este paso."}
              </p>
              <div className="mt-auto shrink-0 border-t pt-6">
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
                <p className="mt-2 line-clamp-2 max-w-[60ch] text-[clamp(1.125rem,min(1.9vw,3vh),1.5rem)] leading-snug text-muted-foreground">
                  {guion.sigue ?? "Se queda en pantalla para las preguntas."}
                </p>
              </div>
            </>
          )}
        </section>

        <aside aria-label="Plan por escena" className="min-h-0 overflow-hidden lg:border-l lg:pl-10">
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
            {RECORRIDO.map((e, k) =>
              enAnexo(k) ? (
                <li
                  key={e.id}
                  aria-current={k === i ? "step" : undefined}
                  className={cn("flex items-baseline justify-between gap-4 border-t border-dashed py-2.5 text-lg", k === i ? "font-medium text-foreground" : "text-muted-foreground")}
                >
                  <span className="flex min-w-0 items-baseline gap-3">
                    <span aria-hidden="true" className={cn("size-2 shrink-0 translate-y-[-0.15em] rounded-full", k === i ? "bg-signal" : "bg-transparent")} />
                    <span className="truncate">{titulo(k)}</span>
                  </span>
                  <span className="shrink-0 text-base">anexo</span>
                </li>
              ) : null,
            )}
          </ol>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Tiempos de la corrida automática: {minutos(PLAN.total)} de {minutos(PRESUPUESTO)}.
          </p>
        </aside>
      </div>

      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-t px-6 py-4 lg:px-10">
        <div className="flex gap-3">
          <Button variant="outline" size="lg" className="h-12 px-5 text-base" disabled={!conectada} onClick={boton("anterior")}>
            Anterior
          </Button>
          <Button size="lg" className="h-12 min-w-44 px-6 text-base" disabled={!conectada} onClick={boton("siguiente")}>
            Siguiente
          </Button>
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" className="h-10 text-sm text-muted-foreground" disabled={!conectada} onClick={boton("negro")}>
            {estado?.negro ? "Quitar el negro" : "Pantalla en negro"}
          </Button>
          <Button variant="ghost" className="h-10 text-sm text-muted-foreground" disabled={!conectada || !escena} onClick={boton("reiniciar")}>
            Reiniciar escena
          </Button>
          <Button variant="ghost" className="h-10 text-sm text-muted-foreground" disabled={!conectada || !escena} onClick={boton("inicio")}>
            Volver al inicio
          </Button>
        </div>
      </footer>
    </main>
  );
}

/**
 * La ventana del público se abre en su propia ventana (no en una pestaña de esta) y, si ya había
 * empezado, donde iba: el hash da el punto y `?origen=` el reloj (la pestaña nueva no tiene el suyo).
 */
function abrirPublico(ultimo: EstadoPitch | null) {
  const e = ultimo && ultimo.i >= 0 ? RECORRIDO[ultimo.i] : null;
  const url = e && ultimo ? `/pitch/${ultimo.origen ? `?origen=${ultimo.origen}` : ""}${hashDe(e.id, ultimo.beat)}` : "/pitch/";
  window.open(url, "arco-pitch", "popup,width=1280,height=720");
}

function SinPublico({ otraSecuencia, ultimo }: { otraSecuencia: boolean; ultimo: EstadoPitch | null }) {
  const donde = ultimo && ultimo.i >= 0 ? RECORRIDO[ultimo.i] : null;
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
        <Button
          size="lg"
          className="mt-8 h-12 px-6 text-base"
          onClick={(e) => {
            e.currentTarget.blur();
            abrirPublico(ultimo);
          }}
        >
          {donde ? `Abrir la presentación donde iba (${titulo(ultimo!.i)}, paso ${ultimo!.beat + 1})` : "Abrir la presentación"}
        </Button>
      )}
    </div>
  );
}
