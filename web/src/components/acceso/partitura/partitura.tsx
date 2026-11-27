"use client";
/**
 * Display del acceso: la partitura de ARCO en reposo. Cada dependencia es un carril de custodia, el
 * tiempo corre de izquierda a derecha y el borde derecho es "ahora". Las consultas son puntadas que
 * bajan de SEJUVE al carril del custodio y regresan con un sello; la de Finanzas se detiene en la
 * frontera. Es una simulación etiquetada: antes de iniciar sesión no se muestra el stream real.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "cn";
import { ease, dur } from "@/lib/motion";
import { CARRILES, FASE, FRASES, ROTACION, conteos, escenaActual, puntadasVisibles, tipoEscena, type Carril, type Puntada } from "./simulacion";

const NOMBRES: Record<Carril, { nombre: string; sub: string }> = {
  directorio: { nombre: "Directorio", sub: "registro firmado" },
  sejuve: { nombre: "SEJUVE", sub: "pregunta · trámite" },
  registro_civil: { nombre: "Registro Civil", sub: "custodia · actas" },
  cea: { nombre: "CEA", sub: "custodia · agua" },
  finanzas: { nombre: "Finanzas", sub: "custodia · predial" },
};

/** reloj inicial: la ventana ya tiene historia (tres ciclos) y la escena en curso es una permitida */
const T_INICIO = 57.2;
const VENTANA_MIN = 48;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
/** rebote corto para el sello (aprox. de spring.snappy, calculado del reloj para que sea determinista) */
const pop = (x: number) => (x >= 1 ? 1 : 1 + 0.35 * Math.sin(Math.PI * x) * (1 - x) - (1 - easeOut(x)));

function useReloj(congelado: boolean) {
  const [t, setT] = useState(T_INICIO);
  useEffect(() => {
    if (congelado) return;
    let raf = 0;
    let prev = performance.now();
    let acumulado = 0;
    const loop = (now: number) => {
      // con la pestaña oculta el navegador no llama rAF; el tope evita saltos al volver
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      acumulado += dt;
      if (acumulado >= 1 / 40) {
        const paso = acumulado;
        acumulado = 0;
        setT((v) => v + paso);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [congelado]);
  return congelado ? T_INICIO : t;
}

function useTamano<T extends HTMLElement>(clave: unknown) {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // primera medida en el acto (antes de pintar), no hasta el primer aviso del ResizeObserver
    const r = el.getBoundingClientRect();
    setSize({ w: Math.round(r.width), h: Math.round(r.height) });
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [clave]);
  return { ref, size };
}

interface Geometria {
  w: number;
  h: number;
  gutter: number;
  nowX: number;
  pxs: number;
  ventana: number;
  carriles: Record<Carril, { y: number; h: number; c: number }>;
  ejeY: number;
}

function geometria(w: number, h: number): Geometria {
  const gutter = Math.round(Math.min(240, Math.max(150, w * 0.17)));
  const nowX = w - 8;
  const ancho = nowX - gutter - 16;
  const pxs = Math.max(22, ancho / VENTANA_MIN);
  const ventana = ancho / pxs;
  const eje = 26;
  const gap = Math.max(8, Math.min(16, h * 0.02));
  const pesos: Record<Carril, number> = { directorio: 0.55, sejuve: 1, registro_civil: 1, cea: 1, finanzas: 1 };
  const total = CARRILES.reduce((s, c) => s + pesos[c], 0);
  const util = h - eje - gap * (CARRILES.length - 1);
  let y = 0;
  const carriles = {} as Geometria["carriles"];
  for (const c of CARRILES) {
    const lh = (util * pesos[c]) / total;
    carriles[c] = { y, h: lh, c: y + lh / 2 };
    y += lh + gap;
  }
  return { w, h, gutter, nowX, pxs, ventana, carriles, ejeY: h - eje + 6 };
}

function PuntadaSvg({ p, t, g, etiqueta }: { p: Puntada; t: number; g: Geometria; etiqueta: boolean }) {
  const a = t - p.t;
  const x = g.nowX - a * g.pxs;
  const wTick = Math.max(14, FASE.subida * g.pxs * 0.9);
  const yTop = g.carriles.sejuve.c;
  const dest = g.carriles[p.custodio];
  const yBot = p.bloqueada ? dest.y + 1 : dest.c;
  const d = easeOut(clamp01(a / FASE.bajada));
  const yTip = yTop + (yBot - yTop) * d;
  const decidida = a >= FASE.bajada;
  const tick = easeOut(clamp01((a - FASE.bajada) / 0.2));
  const u = easeOut(clamp01((a - FASE.subida) / (FASE.fin - FASE.subida)));
  const xUp = x + wTick;
  const yUp = yBot + (yTop - yBot) * u;
  const sello = clamp01((a - FASE.fin) / 0.35);

  // carriles que la puntada atraviesa sin tocar: se interrumpe su línea de pauta
  const cruzados = CARRILES.filter((c) => c !== "directorio" && c !== "sejuve" && c !== p.custodio && g.carriles[c].c > yTop && g.carriles[c].c < yBot);

  const ida = "text-brand-2 dark:text-brand-3";
  const regreso = p.bloqueada ? "text-blocked" : "text-ok";

  return (
    <g>
      {cruzados.map((c) => (
        <g key={c} className="text-background">
          {yTip > g.carriles[c].c && <line x1={x} x2={x} y1={g.carriles[c].c - 5} y2={g.carriles[c].c + 5} stroke="currentColor" strokeWidth={7} />}
          {u > 0 && yUp < g.carriles[c].c && <line x1={xUp} x2={xUp} y1={g.carriles[c].c - 5} y2={g.carriles[c].c + 5} stroke="currentColor" strokeWidth={7} />}
        </g>
      ))}
      {/* la pregunta sale de SEJUVE */}
      <circle cx={x} cy={yTop} r={3.5} className={ida} fill="currentColor" />
      <line x1={x} x2={x} y1={yTop} y2={yTip} className={ida} stroke="currentColor" strokeWidth={2} strokeLinecap="round" />
      {/* sobre sellado en la punta mientras baja */}
      {!decidida && <rect x={x - 6} y={yTip - 4} width={12} height={8} rx={1.5} className={ida} fill="currentColor" />}

      {decidida && !p.bloqueada && (
        <g className="text-foreground">
          <line x1={x} x2={x + wTick * tick} y1={yBot} y2={yBot} stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" />
          <circle cx={x} cy={yBot} r={3} fill="currentColor" />
        </g>
      )}
      {decidida && p.bloqueada && (
        <g className="text-blocked">
          <line x1={x - 13} x2={x + wTick + 13} y1={yBot} y2={yBot} stroke="currentColor" strokeWidth={4} strokeLinecap="round" />
          {/* el sobre rebota en la frontera y se apaga */}
          {a < FASE.subida + 0.3 && (
            <rect x={x - 6} y={yBot - 14 - 10 * easeOut(clamp01((a - FASE.bajada) / 0.3))} width={12} height={8} rx={1.5} fill="currentColor" opacity={1 - clamp01((a - FASE.bajada) / 0.6)} />
          )}
        </g>
      )}

      {u > 0 && (
        <g className={regreso}>
          <line x1={xUp} x2={xUp} y1={yBot} y2={yUp} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeDasharray={p.bloqueada ? "4 4" : undefined} />
        </g>
      )}
      {sello > 0 && (
        <g className={regreso} transform={`translate(${xUp} ${yTop}) scale(${pop(sello)})`}>
          {p.bloqueada ? (
            <circle r={5.5} fill="none" stroke="currentColor" strokeWidth={2} />
          ) : (
            <>
              <circle r={10} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
              <circle r={5.5} fill="currentColor" />
            </>
          )}
        </g>
      )}

      {etiqueta && decidida && (
        <text
          x={x - 18}
          y={p.bloqueada ? yBot + 18 : yBot - 10}
          textAnchor="end"
          stroke="var(--background)"
          strokeWidth={5}
          paintOrder="stroke"
          className={cn("font-mono", p.bloqueada ? "fill-blocked" : "fill-muted-foreground")}
          fontSize={12}
          fontWeight={p.bloqueada ? 600 : 400}
        >
          {p.bloqueada ? "POLICY_NO_PURPOSE · bloqueada" : p.predicado}
        </text>
      )}
    </g>
  );
}

function Pauta({ g, t }: { g: Geometria; t: number }) {
  const puntadas = puntadasVisibles(t, g.ventana).filter((p) => g.nowX - (t - p.t) * g.pxs > g.gutter - 40);
  // la etiqueta solo en la puntada más reciente de cada carril
  const ultimas = new Map<string, string>();
  for (const p of puntadas) ultimas.set(p.custodio, p.id);
  const ticks = [];
  for (let s = 0; s * g.pxs <= g.nowX - g.gutter - 30; s += 10) ticks.push(s);
  const clipId = "partitura-clip";
  return (
    <svg width={g.w} height={g.h} className="absolute inset-0 overflow-visible" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <rect x={g.gutter} y={-20} width={g.nowX - g.gutter + 40} height={g.h + 40} />
        </clipPath>
        <linearGradient id="partitura-fade" x1="0" x2="1">
          <stop offset="0" stopColor="black" />
          <stop offset="0.12" stopColor="white" />
        </linearGradient>
        <mask id="partitura-mask" maskUnits="userSpaceOnUse" x={g.gutter} y={-20} width={g.nowX - g.gutter + 40} height={g.h + 40}>
          <rect x={g.gutter} y={-20} width={g.nowX - g.gutter + 40} height={g.h + 40} fill="url(#partitura-fade)" />
        </mask>
      </defs>

      {/* bandas de custodia y línea de pauta */}
      {CARRILES.map((c) => {
        const l = g.carriles[c];
        const dir = c === "directorio";
        return (
          <g key={c}>
            <rect
              x={g.gutter}
              y={l.y}
              width={g.nowX - g.gutter}
              height={l.h}
              rx={6}
              className={dir ? "text-border" : "fill-background"}
              fill={dir ? "none" : undefined}
              stroke={dir ? "currentColor" : undefined}
              strokeDasharray={dir ? "3 5" : undefined}
            />
            {!dir && <line x1={g.gutter + 14} x2={g.nowX - 14} y1={l.c} y2={l.c} className="text-border" stroke="currentColor" strokeWidth={1} />}
            {dir && (
              <text x={g.nowX - 16} y={l.c + 4} textAnchor="end" className="fill-muted-foreground font-mono" fontSize={12}>
                fuera del camino del dato
              </text>
            )}
          </g>
        );
      })}

      <g clipPath={`url(#${clipId})`} mask="url(#partitura-mask)">
        {puntadas.map((p) => (
          <PuntadaSvg key={p.id} p={p} t={t} g={g} etiqueta={ultimas.get(p.custodio) === p.id} />
        ))}
      </g>

      {/* ahora */}
      <line x1={g.nowX} x2={g.nowX} y1={-14} y2={g.ejeY - 10} className="text-foreground" stroke="currentColor" strokeWidth={1.5} />
      <text x={g.nowX} y={-20} textAnchor="end" className="fill-foreground font-mono" fontSize={12} fontWeight={600}>
        ahora
      </text>

      {/* eje de tiempo, relativo a ahora */}
      {ticks.map((s) => {
        const x = g.nowX - s * g.pxs;
        return (
          <g key={s} className="text-muted-foreground">
            <line x1={x} x2={x} y1={g.ejeY - 8} y2={g.ejeY - 2} stroke="currentColor" />
            {s > 0 && (
              <text x={x} y={g.ejeY + 12} textAnchor="middle" className="fill-muted-foreground font-mono tabular" fontSize={12}>
                −{s} s
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function Partitura({ forzarQuieto = false, className }: { forzarQuieto?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const quieto = !!reduce || forzarQuieto;
  const t = useReloj(quieto);
  const { ref, size } = useTamano<HTMLDivElement>(quieto);
  const g = size && size.w > 0 && size.h > 0 ? geometria(size.w, size.h) : null;
  const k = escenaActual(t);
  const frase = FRASES[tipoEscena(k)];
  const c = conteos(t);

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex items-center justify-between gap-4">
        <p className="font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">ARCO · la red, en reposo</p>
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1 font-mono text-xs font-medium text-foreground">
          <span className="size-2 rounded-full border-[1.5px] border-current" aria-hidden="true" />
          Simulación · solo metadatos
        </span>
      </div>

      <h2 className="mt-[clamp(1rem,3vh,2.5rem)] text-[clamp(2.25rem,3.6vw,4.5rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-brand dark:text-foreground">
        Verificar sin copiar.
        <span className="mt-2 block max-w-[34ch] text-[0.52em] leading-[1.15] tracking-[-0.02em] text-muted-foreground">El dato vive en su carril. Solo la puntada cruza.</span>
      </h2>

      {/* la partitura: nombres de carril en HTML, dibujo en SVG medido */}
      <div ref={ref} className="relative mt-[clamp(2rem,5vh,4rem)] min-h-[260px] flex-1">
        {g && (
          <>
            {CARRILES.map((cr) => {
              const l = g.carriles[cr];
              const dir = cr === "directorio";
              return (
                <div key={cr} className="absolute left-0 flex flex-col justify-center pr-4" style={{ top: l.y, height: l.h, width: g.gutter }}>
                  <span className={cn("leading-tight font-semibold tracking-tight", dir ? "text-[clamp(0.95rem,1.1vw,1.2rem)] text-muted-foreground" : "text-[clamp(1.05rem,1.45vw,1.6rem)] text-foreground", cr === "sejuve" && "text-brand dark:text-foreground")}>
                    {NOMBRES[cr].nombre}
                  </span>
                  {l.h >= 44 && <span className="mt-0.5 truncate font-mono text-[0.7rem] text-muted-foreground xl:text-xs">{NOMBRES[cr].sub}</span>}
                </div>
              );
            })}
            <Pauta g={g} t={t} />
          </>
        )}
      </div>

      {/* lo que acaba de pasar, en palabras */}
      <div className="mt-[clamp(1.25rem,3vh,2.25rem)] grid gap-x-12 gap-y-6 border-t border-border pt-[clamp(1rem,2.5vh,1.75rem)] lg:grid-cols-[minmax(0,1fr)_auto]">
        {quieto ? (
          <ol className="max-w-[64ch] list-decimal space-y-1 pl-5 text-[clamp(0.85rem,1vw,1.05rem)] leading-snug text-foreground marker:font-mono marker:text-muted-foreground">
            {ROTACION.map((tipo) => (
              <li key={tipo}>{FRASES[tipo].texto}</li>
            ))}
          </ol>
        ) : (
          <div className="min-h-[5.5rem] max-lg:hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: dur.base, ease: ease.out }}>
                <p className="max-w-[52ch] text-[clamp(1.05rem,1.35vw,1.5rem)] leading-snug font-medium text-balance text-foreground">{frase.texto}</p>
                <p className="mt-2 font-mono text-xs text-muted-foreground">{frase.meta}</p>
              </motion.div>
            </AnimatePresence>
          </div>
        )}
        <dl className="flex items-end gap-[clamp(1.5rem,2.5vw,3rem)]">
          <Cifra etiqueta="Respuestas firmadas" valor={c.firmadas} />
          <Cifra etiqueta="Bloqueadas" valor={c.bloqueadas} tono="text-blocked" />
          <Cifra etiqueta="Datos personales recibidos por SEJUVE" valor={0} destacado />
        </dl>
      </div>
    </div>
  );
}

function Cifra({ etiqueta, valor, tono, destacado }: { etiqueta: string; valor: number; tono?: string; destacado?: boolean }) {
  return (
    <div className={cn("flex flex-col-reverse", destacado && "max-w-[14ch]")}>
      <dt className="mt-1 text-xs leading-tight text-muted-foreground">{etiqueta}</dt>
      <dd className={cn("text-[clamp(1.75rem,2.6vw,3rem)] leading-none font-semibold tracking-tight tabular", tono ?? "text-foreground", destacado && "text-brand dark:text-foreground")}>{valor}</dd>
    </div>
  );
}
