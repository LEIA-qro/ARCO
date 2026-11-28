"use client";
/**
 * Display del acceso: la partitura de ARCO como diorama. Cada dependencia es una losa con grosor sobre
 * un plano inclinado; el tiempo corre a lo largo de las losas hacia "ahora". Cada consulta es una
 * puntada que se levanta de la losa de SEJUVE, vuela por encima de las demás y baja a la del custodio,
 * con su sombra plana sobre las losas; regresa con un sello. La de Finanzas choca contra una barrera en
 * el canto de su losa y no entra. Simulación etiquetada: antes de iniciar sesión no se muestra el
 * stream real.
 *
 * Ilusión de 3D sin `perspective` ni `rotate3d`: la escena se define en coordenadas de plano (x tiempo,
 * y profundidad, z altura) y cada punto se proyecta con una transformación afín (proyección
 * ortográfica de una rotación). Todo lo que tiene distinta altura se desplaza distinto al inclinar:
 * plano y sombras (z 0) < losas (z 0–T) < puntadas y sellos (z alto) < rótulos (z más alto). Ese es el
 * paralaje. La inclinación sale de resortes (`useSpring`) que siguen al puntero o, sin puntero, una
 * deriva lenta. Con movimiento reducido queda fija en la pose de reposo.
 */
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { CARRILES, FASE, puntadasVisibles, type Carril, type Puntada } from "./simulacion";

const NOMBRES: Record<Carril, string> = {
  directorio: "Directorio",
  sejuve: "SEJUVE",
  registro_civil: "Registro Civil",
  cea: "CEA",
  finanzas: "Finanzas",
};

/** reloj inicial: la ventana ya tiene historia y la escena en curso es una permitida */
const T_INICIO = 59;
/** segundos visibles a lo largo de las losas */
const VENTANA = 40;

// ---------------------------------------------------------------- escena en coordenadas de plano

const L = 1000; // largo de las losas (tiempo)
const GROSOR = 16; // alto de cada losa
const ROTULOS = 250; // espacio a la izquierda para los nombres
const PROF: Record<Carril, number> = { directorio: 64, sejuve: 132, registro_civil: 132, cea: 132, finanzas: 132 };
const HUECO = 58;
const U = L / VENTANA; // unidades por segundo
const W_PUNTADA = FASE.subida * U * 1.15;
/** la puntada nace un poco antes del extremo de la losa: sello y sobre nunca quedan cortados */
const INICIO_X = L - W_PUNTADA - 24;

const LOSAS = (() => {
  let y = 0;
  const out = {} as Record<Carril, { y0: number; y1: number; c: number }>;
  for (const c of CARRILES) {
    out[c] = { y0: y, y1: y + PROF[c], c: y + PROF[c] / 2 };
    y += PROF[c] + HUECO;
  }
  return out;
})();
const FONDO = LOSAS.finanzas.y1;

/** pose de reposo (grados): plano echado hacia atrás y girado un poco, ya se lee como volumen */
const REPOSO = { rx: 35, ry: -8, rz: -4 };
/** recorrido del puntero (grados): poco, para que sea un diorama y no un juguete */
const RECORRIDO = { rx: 5, ry: 7 };

type Vec = { x: number; y: number };
interface Proyeccion {
  p: (x: number, y: number, z: number) => Vec;
}

function proyector(rxDeg: number, ryDeg: number, rzDeg: number, k: number, ox: number, oy: number): Proyeccion {
  const rx = (rxDeg * Math.PI) / 180;
  const ry = (ryDeg * Math.PI) / 180;
  const rz = (rzDeg * Math.PI) / 180;
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(rx), Math.cos(rx), Math.sin(ry), Math.cos(ry), Math.sin(rz), Math.cos(rz)];
  // Rz, luego Rx (echar atrás), luego Ry; proyección ortográfica: dos filas de la matriz
  const a1 = cz * cy + sz * sx * sy;
  const a2 = -sz * cy + cz * sx * sy;
  const a3 = cx * sy;
  const b1 = sz * cx;
  const b2 = cz * cx;
  const b3 = -sx;
  return { p: (x, y, z) => ({ x: ox + k * (a1 * x + a2 * y + a3 * z), y: oy + k * (b1 * x + b2 * y + b3 * z) }) };
}

/** escala y origen fijos (calculados en la pose de reposo, con margen para la inclinación) */
function encuadre(w: number, h: number) {
  const base = proyector(REPOSO.rx, REPOSO.ry, REPOSO.rz, 1, 0, 0);
  const pts: Vec[] = [];
  for (const x of [-ROTULOS, L + 40]) for (const y of [-30, FONDO]) for (const z of [0, GROSOR + 70]) pts.push(base.p(x, y, z));
  const minX = Math.min(...pts.map((q) => q.x));
  const maxX = Math.max(...pts.map((q) => q.x));
  const minY = Math.min(...pts.map((q) => q.y));
  const maxY = Math.max(...pts.map((q) => q.y));
  const k = Math.min(w / (maxX - minX), h / (maxY - minY)) * 0.97;
  return { k, ox: (w - (maxX - minX) * k) / 2 - minX * k, // arriba: el diorama se pega al titular y el aire sobrante queda abajo, junto al cero
  oy: -minY * k };
}

const pts = (a: Vec[]) => a.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const pop = (x: number) => (x >= 1 ? 1 : easeOut(x) * (1 + 0.3 * Math.sin(Math.PI * x)));

/** arco 3D de yA a yB a la altura x; `s0..s1` recorta para el trazado progresivo */
function arco(P: Proyeccion, x: number, yA: number, zA: number, yB: number, zB: number, s1: number, sombra = false): Vec[] {
  const H = 90 + 0.3 * Math.abs(yB - yA);
  const out: Vec[] = [];
  const pasos = 28;
  for (let i = 0; i <= pasos; i++) {
    const s = (i / pasos) * s1;
    const y = yA + (yB - yA) * s;
    const z = sombra ? GROSOR : zA + (zB - zA) * s + H * 4 * s * (1 - s);
    out.push(P.p(x, y, z));
  }
  return out;
}

/** la sombra solo cae sobre las losas: se corta en los huecos */
function tramosSombra(P: Proyeccion, x: number, yA: number, yB: number, s1: number): Vec[][] {
  const tramos: Vec[][] = [];
  let actual: Vec[] = [];
  const pasos = 40;
  for (let i = 0; i <= pasos; i++) {
    const y = yA + (yB - yA) * (i / pasos) * s1;
    const sobre = CARRILES.some((c) => c !== "directorio" && y >= LOSAS[c].y0 && y <= LOSAS[c].y1);
    if (sobre) actual.push(P.p(x, y, GROSOR));
    else if (actual.length) {
      tramos.push(actual);
      actual = [];
    }
  }
  if (actual.length > 1) tramos.push(actual);
  return tramos;
}

// ---------------------------------------------------------------- piezas

function Losa({ P, c }: { P: Proyeccion; c: Carril }) {
  const l = LOSAS[c];
  const dir = c === "directorio";
  const top = [P.p(0, l.y0, GROSOR), P.p(L, l.y0, GROSOR), P.p(L, l.y1, GROSOR), P.p(0, l.y1, GROSOR)];
  if (dir) {
    return <polygon points={pts([P.p(0, l.y0, 0), P.p(L, l.y0, 0), P.p(L, l.y1, 0), P.p(0, l.y1, 0)])} fill="none" className="stroke-muted-foreground/40" strokeWidth={1.5} strokeDasharray="5 6" />;
  }
  const frente = [P.p(0, l.y1, GROSOR), P.p(L, l.y1, GROSOR), P.p(L, l.y1, 0), P.p(0, l.y1, 0)];
  const lado = [P.p(L, l.y0, GROSOR), P.p(L, l.y1, GROSOR), P.p(L, l.y1, 0), P.p(L, l.y0, 0)];
  const sombra = [P.p(14, l.y0 + 10, 0), P.p(L + 14, l.y0 + 10, 0), P.p(L + 14, l.y1 + 12, 0), P.p(14, l.y1 + 12, 0)];
  return (
    <g>
      <polygon points={pts(sombra)} className="fill-foreground/[0.06] dark:fill-black/50" />
      <polygon points={pts(frente)} className="fill-border stroke-border dark:fill-white/[0.07]" strokeWidth={1} strokeLinejoin="round" />
      <polygon points={pts(lado)} className="fill-input dark:fill-white/[0.1]" strokeLinejoin="round" />
      <polygon points={pts(top)} className="fill-background stroke-border" strokeWidth={1} strokeLinejoin="round" />
      <polyline points={pts([P.p(18, l.c, GROSOR), P.p(L - 18, l.c, GROSOR)])} className="stroke-border" strokeWidth={1.5} fill="none" />
    </g>
  );
}

function PuntadaSombra({ P, p, t }: { P: Proyeccion; p: Puntada; t: number }) {
  const a = t - p.t;
  const x = INICIO_X - a * U;
  const yS = LOSAS.sejuve.c;
  const yC = p.bloqueada ? LOSAS.finanzas.y0 : LOSAS[p.custodio].c;
  const d = easeOut(clamp01(a / FASE.bajada));
  const u = easeOut(clamp01((a - FASE.subida) / (FASE.fin - FASE.subida)));
  const op = desvanecer(a);
  return (
    <g className="text-foreground" opacity={op * 0.16} fill="none" stroke="currentColor" strokeWidth={5} strokeLinecap="round">
      {tramosSombra(P, x, yS, yC, d).map((tr, i) => (
        <polyline key={`d${i}`} points={pts(tr)} />
      ))}
      {u > 0 &&
        tramosSombra(P, x + W_PUNTADA, yC, yS, u).map((tr, i) => (
          <polyline key={`u${i}`} points={pts(tr)} />
        ))}
    </g>
  );
}

function desvanecer(a: number) {
  return 1 - clamp01((a / VENTANA - 0.78) / 0.2);
}

function PuntadaVuelo({ P, p, t, etiqueta }: { P: Proyeccion; p: Puntada; t: number; etiqueta: boolean }) {
  const a = t - p.t;
  const x = INICIO_X - a * U;
  const xUp = x + W_PUNTADA;
  const yS = LOSAS.sejuve.c;
  const zTop = GROSOR;
  const bloq = p.bloqueada;
  const yC = bloq ? LOSAS.finanzas.y0 - 2 : LOSAS[p.custodio].c;
  const zC = bloq ? GROSOR + 12 : zTop;
  const d = easeOut(clamp01(a / FASE.bajada));
  const decidida = a >= FASE.bajada;
  const tick = easeOut(clamp01((a - FASE.bajada) / 0.2));
  const u = easeOut(clamp01((a - FASE.subida) / (FASE.fin - FASE.subida)));
  const sello = clamp01((a - FASE.fin) / 0.4);
  const op = desvanecer(a);

  const ida = arco(P, x, yS, zTop, yC, zC, d);
  const punta = ida[ida.length - 1];
  const origen = P.p(x, yS, zTop);

  return (
    <g opacity={op}>
      {/* la pregunta sale de SEJUVE */}
      <circle cx={origen.x} cy={origen.y} r={5} className="fill-brand-2 dark:fill-brand-3" />
      <polyline points={pts(ida)} fill="none" className="stroke-brand-2 dark:stroke-brand-3" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      {!decidida && <rect x={punta.x - 9} y={punta.y - 6.5} width={18} height={13} rx={2} className="fill-brand-2 dark:fill-brand-3" />}

      {decidida && !bloq && (
        <g className="text-foreground">
          <polyline points={pts([P.p(x, yC, zTop), P.p(x + W_PUNTADA * tick, yC, zTop)])} stroke="currentColor" strokeWidth={5} strokeLinecap="round" fill="none" />
          <circle cx={P.p(x, yC, zTop).x} cy={P.p(x, yC, zTop).y} r={5} fill="currentColor" />
        </g>
      )}

      {decidida && bloq && <Barrera P={P} x={x} a={a} etiqueta={etiqueta} />}

      {u > 0 && (
        <polyline
          points={pts(arco(P, xUp, yC, zC, yS, zTop, u))}
          fill="none"
          className={bloq ? "stroke-blocked" : "stroke-ok"}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={bloq ? "7 7" : undefined}
        />
      )}
      {sello > 0 && (
        <g transform={`translate(${P.p(xUp, yS, zTop).x.toFixed(1)} ${P.p(xUp, yS, zTop).y.toFixed(1)}) scale(${pop(sello).toFixed(3)})`}>
          {bloq ? (
            <circle r={8} fill="none" className="stroke-blocked" strokeWidth={3.5} />
          ) : (
            <>
              <circle r={15} fill="none" className="stroke-ok" strokeOpacity={0.35} strokeWidth={2.5} />
              <circle r={8.5} className="fill-ok" />
            </>
          )}
        </g>
      )}
    </g>
  );
}

/** la barrera se levanta en el canto de la losa de Finanzas; el sobre rebota y se apaga */
function Barrera({ P, x, a, etiqueta }: { P: Proyeccion; x: number; a: number; etiqueta: boolean }) {
  const y = LOSAS.finanzas.y0;
  const alto = 44 * easeOut(clamp01((a - FASE.bajada) / 0.2));
  const x0 = x - 12;
  const x1 = x + W_PUNTADA + 12;
  const cara = [P.p(x0, y, GROSOR), P.p(x1, y, GROSOR), P.p(x1, y, GROSOR + alto), P.p(x0, y, GROSOR + alto)];
  const rebote = clamp01((a - FASE.bajada) / 0.35);
  const sobre = P.p(x, y - 8 - 26 * easeOut(rebote), GROSOR + 12 + 10 * Math.sin(Math.PI * rebote));
  const rotulo = P.p(x1 + 14, y, GROSOR + alto * 0.35);
  return (
    <g>
      <polygon points={pts(cara)} className="fill-blocked stroke-blocked" strokeWidth={2} strokeLinejoin="round" />
      {a < FASE.subida + 0.5 && <rect x={sobre.x - 9} y={sobre.y - 6.5} width={18} height={13} rx={2} className="fill-blocked" opacity={1 - clamp01((a - FASE.bajada) / 0.8)} />}
      {etiqueta && (
        <text x={rotulo.x} y={rotulo.y} textAnchor="start" className="fill-blocked" fontSize={19} fontWeight={650} stroke="var(--background)" strokeWidth={5} paintOrder="stroke">
          Bloqueada
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- hooks

function useTamano<T extends HTMLElement>() {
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
  }, []);
  return { ref, size };
}

/**
 * Reloj de simulación + inclinación. Un solo rAF: avanza `t` (con tope para no saltar al volver de una
 * pestaña oculta) y, si el puntero lleva un rato quieto o no hay puntero, alimenta la deriva lenta.
 */
function useEscena(quieto: boolean, raiz: React.RefObject<HTMLElement | null>) {
  const [t, setT] = useState(T_INICIO);
  const objX = useMotionValue(0);
  const objY = useMotionValue(0);
  // mucha inercia: rigidez baja, masa alta
  const incX = useSpring(objX, { stiffness: 26, damping: 14, mass: 1.6, restDelta: 0.001 });
  const incY = useSpring(objY, { stiffness: 26, damping: 14, mass: 1.6, restDelta: 0.001 });
  const ultimoPuntero = useRef(-1e9);

  useEffect(() => {
    if (quieto) return;
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !raiz.current) return;
      const r = raiz.current.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      ultimoPuntero.current = performance.now();
      objX.set(Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)));
      objY.set(Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)));
    };
    window.addEventListener("pointermove", mover, { passive: true });
    let raf = 0;
    let prev = performance.now();
    let acc = 0;
    let reloj = T_INICIO;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      reloj += dt;
      if (now - ultimoPuntero.current > 3500) {
        // deriva: dos senos lentos con periodos distintos para que no se note el ciclo
        objX.set(0.55 * Math.sin(reloj * 0.17) + 0.15 * Math.sin(reloj * 0.41));
        objY.set(0.45 * Math.sin(reloj * 0.11 + 1.3));
      }
      acc += dt;
      if (acc >= 1 / 45) {
        acc = 0;
        setT(reloj);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", mover);
    };
  }, [quieto, raiz, objX, objY]);

  if (quieto) return { t: T_INICIO, rx: REPOSO.rx, ry: REPOSO.ry };
  return { t, rx: REPOSO.rx - incY.get() * RECORRIDO.rx, ry: REPOSO.ry + incX.get() * RECORRIDO.ry };
}

// ---------------------------------------------------------------- display

export function Partitura({ forzarQuieto = false, className }: { forzarQuieto?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const quieto = !!reduce || forzarQuieto;
  const raiz = useRef<HTMLDivElement>(null);
  const { t, rx, ry } = useEscena(quieto, raiz);
  const { ref, size } = useTamano<HTMLDivElement>();

  return (
    <div ref={raiz} className={cn("relative flex h-full min-h-0 flex-col", className)}>
      <div className="flex items-start justify-between gap-6">
        {/* la firma de toda la pantalla */}
        <ArcoLockup className="h-[clamp(4.5rem,10.5vh,8rem)] w-auto shrink-0 text-brand dark:text-foreground" />
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
          <span className="size-1.5 rounded-full border border-current" aria-hidden="true" />
          Simulación
        </span>
      </div>

      <div ref={ref} className="relative mt-[clamp(0.75rem,2.5vh,2rem)] min-h-[240px] flex-1 overflow-hidden">
        {/* sin medida todavía (HTML del servidor, antes de hidratar) se dibuja la pose de reposo en un lienzo fijo que escala */}
        {size && size.w > 0 && size.h > 0 ? <Diorama w={size.w} h={size.h} t={t} rx={rx} ry={ry} /> : <Diorama w={1000} h={600} t={T_INICIO} rx={REPOSO.rx} ry={REPOSO.ry} />}
      </div>

      <div className="mt-[clamp(0.75rem,2vh,1.5rem)] flex items-end gap-4">
        <span className="text-[clamp(3.5rem,6vw,7rem)] leading-[0.8] font-semibold tracking-[-0.05em] text-brand tabular dark:text-foreground">0</span>
        <span className="pb-1 text-[clamp(1rem,1.3vw,1.5rem)] leading-tight font-medium text-foreground">
          datos personales
          <br />
          recibidos por SEJUVE
        </span>
      </div>
    </div>
  );
}

function Diorama({ w, h, t, rx, ry }: { w: number; h: number; t: number; rx: number; ry: number }) {
  const { k, ox, oy } = encuadre(w, h);
  const P = proyector(rx, ry, REPOSO.rz, k, ox, oy);
  const puntadas = puntadasVisibles(t, VENTANA).filter((p) => INICIO_X - (t - p.t) * U > 6);
  const ultimaBloq = [...puntadas].reverse().find((p) => p.bloqueada)?.id;
  const fs = Math.round(Math.max(20, Math.min(30, w / 40)));
  const ahora = P.p(L, LOSAS.directorio.y0 - 18, GROSOR + 4);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
      {/* capa 1-2: plano, sombras y losas (de atrás hacia adelante) */}
      {CARRILES.map((c) => (
        <Losa key={c} P={P} c={c} />
      ))}
      {/* sombras planas de las puntadas sobre las losas */}
      {puntadas.map((p) => (
        <PuntadaSombra key={`s${p.id}`} P={P} p={p} t={t} />
      ))}
      {/* capa 3: puntadas y sellos, por encima del plano */}
      {puntadas.map((p) => (
        <PuntadaVuelo key={p.id} P={P} p={p} t={t} etiqueta={p.id === ultimaBloq} />
      ))}
      {/* capa 4: rótulos, de frente al público para que se lean desde lejos */}
      {CARRILES.map((c) => {
        const q = P.p(-20, LOSAS[c].c, GROSOR + 6);
        const dir = c === "directorio";
        return (
          <text
            key={c}
            x={q.x}
            y={q.y + fs * 0.35}
            textAnchor="end"
            fontSize={dir ? fs * 0.78 : fs}
            fontWeight={dir ? 500 : 650}
            className={cn(dir ? "fill-muted-foreground" : "fill-foreground", c === "sejuve" && "fill-brand dark:fill-foreground")}
            style={{ letterSpacing: "-0.02em" }}
          >
            {NOMBRES[c]}
          </text>
        );
      })}
      <text x={ahora.x} y={ahora.y} textAnchor="end" className="fill-muted-foreground" fontSize={14} fontWeight={500}>
        ahora
      </text>
    </svg>
  );
}
