"use client";
/**
 * Display del acceso: el estado de Querétaro como diorama. Una sola placa con el estado completo
 * (contorno con grosor, límites municipales tenues). Las 7 sedes están en la capital, en una caja de
 * ~9 × 5 km que a esta escala es un punto: cada una se ancla en su punto real y sube en un tallo hasta
 * su cabeza, que se abre en abanico en el aire a distinta altura (ver sedes.ts). Las consultas vuelan
 * en arco entre cabezas: salen de SEJUVE, el custodio decide y vuelve una respuesta firmada; la de
 * Finanzas choca con una barrera y vuelve en rojo. Mismo guion y tiempos que la partitura
 * (`partitura/simulacion.ts`), otro escenario. Simulación: antes de iniciar sesión no se muestra el
 * stream real.
 *
 * Ilusión de 3D sin `perspective` ni `rotate3d`: escena en coordenadas de plano (x este, y sur, z
 * altura) proyectada con una transformación afín (ortográfica de una rotación). Como es afín, el mapa
 * no se recalcula: cada capa plana es un `<g>` con UNA matriz. El grosor de la placa son copias del
 * contorno entre z 0 y z GROSOR. La inclinación sale de resortes que siguen al puntero o, sin
 * puntero, una deriva lenta; con movimiento reducido queda fija y muestra las tres consultas resueltas.
 */
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import localFont from "next/font/local";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { FASE, puntadasDeEscena, puntadasVisibles, type Puntada } from "../partitura/simulacion";
import { ATRIBUCION, CONTORNO, LIMITES } from "./queretaro";
import { ANCLA, CENTRO, SEDES, type Sede, type SedeId } from "./sedes";

/** Poppins SemiBold (OFL), la de los encabezados de los sitios del gobierno estatal: solo para las siglas */
const poppins = localFont({ src: "./fuentes/poppins-latin-600-normal.woff2", weight: "600", display: "swap", fallback: ["system-ui", "sans-serif"] });

/** reloj inicial: escena "ataque" ya resuelta y una permitida en camino */
const T_INICIO = 64.6;
/** segundos que una consulta sigue a la vista después de salir */
const VIDA = 4.6;

// ---------------------------------------------------------------- escena

const GROSOR = 14;
/** pose de reposo (grados): más echada que la partitura, para que el estado se lea como tablero */
const REPOSO = { rx: 56, ry: -5, rz: -3 };
const RECORRIDO = { rx: 5, ry: 7 };
const SEN = Math.sin((REPOSO.rx * Math.PI) / 180);

type Vec = { x: number; y: number };
type V3 = { x: number; y: number; z: number };

interface Proyeccion {
  p: (x: number, y: number, z: number) => Vec;
  /** matriz SVG de la capa plana a altura z */
  m: (z: number) => string;
}

function proyector(rxDeg: number, ryDeg: number, rzDeg: number, k: number, ox: number, oy: number): Proyeccion {
  const rad = Math.PI / 180;
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(rxDeg * rad), Math.cos(rxDeg * rad), Math.sin(ryDeg * rad), Math.cos(ryDeg * rad), Math.sin(rzDeg * rad), Math.cos(rzDeg * rad)];
  const a1 = cz * cy + sz * sx * sy;
  const a2 = -sz * cy + cz * sx * sy;
  const a3 = cx * sy;
  const b1 = sz * cx;
  const b2 = cz * cx;
  const b3 = -sx;
  const p = (x: number, y: number, z: number) => ({ x: ox + k * (a1 * x + a2 * y + a3 * z), y: oy + k * (b1 * x + b2 * y + b3 * z) });
  const m = (z: number) => {
    const o = p(0, 0, z);
    return `matrix(${(k * a1).toFixed(5)} ${(k * b1).toFixed(5)} ${(k * a2).toFixed(5)} ${(k * b2).toFixed(5)} ${o.x.toFixed(2)} ${o.y.toFixed(2)})`;
  };
  return { p, m };
}

/** cabeza de cada sede en 3D: sobre el centro del grupo, abierta según `abanico` (calibrado a k = 1 en reposo) */
const CABEZA = Object.fromEntries(
  SEDES.map((s) => [s.id, { x: CENTRO.x + s.abanico.dx, y: CENTRO.y, z: GROSOR + s.abanico.alto / SEN }]),
) as Record<SedeId, V3>;

const radioCabeza = (s: Sede) => (s.papel === "consulta" ? 12 : s.papel === "custodio" ? 9.5 : 6.5);
const tamRotulo = (s: Sede, fs: number) => (s.papel === "presencia" ? Math.max(13, fs * 0.7) : s.papel === "consulta" ? fs * 1.12 : fs);

/** caja aproximada del rótulo en pantalla, relativa a la cabeza proyectada */
function cajaRotulo(s: Sede, fs: number) {
  const f = tamRotulo(s, fs);
  const ancho = s.siglas.length * f * 0.74;
  const r = radioCabeza(s);
  if (s.rotulo === "arriba") return { x0: -ancho / 2, x1: ancho / 2, y0: -r - 18 - f, y1: -r - 18 };
  if (s.rotulo === "izq") return { x0: -r - 12 - ancho, x1: -r - 12, y0: -f * 0.62, y1: f * 0.42 };
  return { x0: r + 12, x1: r + 12 + ancho, y0: -f * 0.62, y1: f * 0.42 };
}

/** escala y origen fijos (en la pose de reposo, con margen para la inclinación); los rótulos no escalan */
function encuadre(w: number, h: number, fs: number) {
  const base = (k: number) => proyector(REPOSO.rx, REPOSO.ry, REPOSO.rz, k, 0, 0);
  const caja = (k: number) => {
    const P = base(k);
    const pts: Vec[] = [];
    for (const c of MUESTRA_CONTORNO) pts.push(P.p(c.x, c.y, 0), P.p(c.x + 16, c.y + 18, 0), P.p(c.x, c.y, GROSOR));
    for (const s of SEDES) {
      const c = CABEZA[s.id];
      const q = P.p(c.x, c.y, c.z);
      const b = cajaRotulo(s, fs);
      pts.push({ x: q.x + b.x0, y: q.y + b.y0 }, { x: q.x + b.x1, y: q.y + b.y1 });
    }
    return { minX: Math.min(...pts.map((q) => q.x)), maxX: Math.max(...pts.map((q) => q.x)), minY: Math.min(...pts.map((q) => q.y)), maxY: Math.max(...pts.map((q) => q.y)) };
  };
  let k = 1;
  for (let i = 0; i < 6; i++) {
    const c = caja(k);
    k *= Math.min((w * 0.94) / (c.maxX - c.minX), (h * 0.95) / (c.maxY - c.minY));
  }
  const c = caja(k);
  return { k, ox: (w - (c.maxX - c.minX)) / 2 - c.minX, oy: (h - (c.maxY - c.minY)) / 2 - c.minY };
}

/** puntos del contorno (uno de cada 6) para encuadrar con la forma real y no con su caja */
const MUESTRA_CONTORNO: Vec[] = (() => {
  const t = CONTORNO.match(/[MmLlZz]|-?\d+(?:\.\d+)?/g) ?? [];
  const out: Vec[] = [];
  let x = 0;
  let y = 0;
  let cmd = "M";
  for (let i = 0; i < t.length; ) {
    if (/[MmLlZz]/.test(t[i])) {
      cmd = t[i++];
      continue;
    }
    const a = Number(t[i]);
    const b = Number(t[i + 1]);
    i += 2;
    if (cmd === "M" || cmd === "L") [x, y] = [a, b];
    else [x, y] = [x + a, y + b];
    out.push({ x, y });
  }
  return out.filter((_, i) => i % 6 === 0);
})();

const pts = (a: Vec[]) => a.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const pop = (x: number) => (x >= 1 ? 1 : easeOut(x) * (1 + 0.3 * Math.sin(Math.PI * x)));
const desvanecer = (a: number) => 1 - clamp01((a - (VIDA - 1.2)) / 1.2);

/**
 * Salto de A a B: sube en z (parábola) y se comba de lado en pantalla. La comba va en pantalla y no en
 * el plano porque varios saltos son casi verticales (cabezas a distinta altura): en el plano no
 * tendrían hacia dónde combarse e ida y vuelta se encimarían. `lado` +1 comba hacia arriba (ida), −1
 * hacia abajo (vuelta).
 */
interface Salto {
  /** punto 3D sin comba (para orientar la barrera) */
  p3: (s: number) => V3;
  /** punto en pantalla, con comba */
  q: (s: number) => Vec;
}

function salto(P: Proyeccion, A: V3, B: V3, lado: 1 | -1): Salto {
  const d = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z);
  const H = 8 + 0.08 * d;
  const sa = P.p(A.x, A.y, A.z);
  const sb = P.p(B.x, B.y, B.z);
  const ex = sb.x - sa.x;
  const ey = sb.y - sa.y;
  const l = Math.hypot(ex, ey) || 1;
  // normal en pantalla que apunta hacia arriba
  let nx = ey / l;
  let ny = -ex / l;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const c = 0.17 * l * lado;
  const p3 = (s: number): V3 => ({ x: A.x + (B.x - A.x) * s, y: A.y + (B.y - A.y) * s, z: A.z + (B.z - A.z) * s + H * 4 * s * (1 - s) });
  const q = (s: number) => {
    const r = p3(s);
    const o = P.p(r.x, r.y, r.z);
    const b = 4 * s * (1 - s);
    return { x: o.x + nx * c * b, y: o.y + ny * c * b };
  };
  return { p3, q };
}

function trazo(f: Salto, s0: number, s1: number, pasos = 30): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= pasos; i++) out.push(f.q(s0 + ((s1 - s0) * i) / pasos));
  return out;
}

// ---------------------------------------------------------------- placa

/** el mapa no cambia nunca: solo cambia la matriz de cada capa */
const Contorno = memo(function Contorno({ className, ancho }: { className: string; ancho: number }) {
  return <path d={CONTORNO} className={className} strokeWidth={ancho} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
});
const Limites = memo(function Limites() {
  return <path d={LIMITES} fill="none" className="stroke-muted-foreground/25 dark:stroke-white/[0.13]" strokeWidth={1} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
});

const COPIAS = 7;

function Placa({ P }: { P: Proyeccion }) {
  return (
    <g>
      {/* sombra: el contorno a z 0, corrido hacia el frente */}
      <g transform={P.m(0)}>
        <g transform="translate(16 18)">
          <Contorno className="fill-foreground/[0.07] stroke-none dark:fill-black/60" ancho={0} />
        </g>
      </g>
      {/* canto: copias apiladas entre z 0 y GROSOR */}
      {Array.from({ length: COPIAS }, (_, i) => (
        <g key={i} transform={P.m((GROSOR * i) / (COPIAS - 1))}>
          <Contorno className="fill-input stroke-input dark:fill-secondary dark:stroke-secondary" ancho={2.5} />
        </g>
      ))}
      {/* cara */}
      <g transform={P.m(GROSOR)}>
        <Contorno className="fill-background stroke-foreground/30 dark:stroke-white/25" ancho={1.25} />
        <Limites />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- consultas

function Consulta({ P, p, a, rotular, fs }: { P: Proyeccion; p: Puntada; a: number; rotular: boolean; fs: number }) {
  const A = CABEZA.sejuve;
  const B = CABEZA[p.custodio];
  const bloq = p.bloqueada;
  const ida = salto(P, A, B, 1);
  const vuelta = salto(P, B, A, -1);
  /** la bloqueada no llega: la barrera está cerca de Finanzas */
  const tope = bloq ? 0.86 : 1;
  /** la vuelta termina un poco antes de la cabeza de SEJUVE: ahí va el sello */
  const fin = 0.8;
  const v0 = bloq ? 1 - tope : 0;
  const d = easeOut(clamp01(a / FASE.bajada)) * tope;
  const decidida = a >= FASE.bajada;
  const u = easeOut(clamp01((a - FASE.subida) / (FASE.fin - FASE.subida)));
  const sello = clamp01((a - FASE.fin) / 0.4);
  const op = desvanecer(a);
  if (op <= 0) return null;

  const tramoIda = trazo(ida, 0, Math.max(0.001, d));
  const punta = tramoIda[tramoIda.length - 1];
  const sLlegada = vuelta.q(fin);

  return (
    <g opacity={op}>
      {/* la pregunta sale de SEJUVE */}
      <polyline points={pts(tramoIda)} fill="none" className="stroke-brand-2 dark:stroke-brand-3" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      {!decidida && <rect x={punta.x - 9} y={punta.y - 6.5} width={18} height={13} rx={2} className="fill-brand-2 dark:fill-brand-3" />}

      {decidida && !bloq && <Decision P={P} c={B} a={a} />}
      {decidida && bloq && <Barrera f={ida} s={tope} a={a} rotular={rotular} fs={Math.round(Math.max(15, fs * 0.8))} />}

      {u > 0 && (
        <polyline
          points={pts(trazo(vuelta, v0, v0 + (fin - v0) * u))}
          fill="none"
          className={bloq ? "stroke-blocked" : "stroke-ok"}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={bloq ? "7 7" : undefined}
        />
      )}
      {sello > 0 && (
        <g transform={`translate(${sLlegada.x.toFixed(1)} ${sLlegada.y.toFixed(1)}) scale(${pop(sello).toFixed(3)})`}>
          {bloq ? (
            <circle r={8} className="fill-background stroke-blocked" strokeWidth={3.5} />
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

/** el custodio recibe y decide: un anillo que se abre sobre su cabeza */
function Decision({ P, c, a }: { P: Proyeccion; c: V3; a: number }) {
  const x = clamp01((a - FASE.bajada) / 0.6);
  const q = P.p(c.x, c.y, c.z);
  return <circle cx={q.x} cy={q.y} r={11 + 14 * easeOut(x)} fill="none" className="stroke-foreground" strokeWidth={2.5} opacity={1 - x} />;
}

/** barrera de frente sobre el trayecto: se levanta, el sobre rebota y queda "Bloqueada" */
function Barrera({ f, s, a, rotular, fs }: { f: Salto; s: number; a: number; rotular: boolean; fs: number }) {
  const M = f.q(s);
  const M2 = f.q(s - 0.03);
  const l = Math.hypot(M.x - M2.x, M.y - M2.y) || 1;
  const tx = (M.x - M2.x) / l;
  const ty = (M.y - M2.y) / l;
  const crece = easeOut(clamp01((a - FASE.bajada) / 0.2));
  const largo = 26 * crece;
  const grueso = 5;
  const c = (st: number, sn: number) => ({ x: M.x + tx * grueso * st - ty * largo * sn, y: M.y + ty * grueso * st + tx * largo * sn });
  const cara = [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)];
  const rebote = clamp01((a - FASE.bajada) / 0.35);
  const R = f.q(s - 0.1 * easeOut(rebote));
  const sobre = { x: R.x, y: R.y - 10 * Math.sin(Math.PI * rebote) };
  return (
    <g>
      <polygon points={pts(cara)} className="fill-blocked stroke-blocked" strokeWidth={2} strokeLinejoin="round" />
      {a < FASE.subida + 0.5 && <rect x={sobre.x - 9} y={sobre.y - 6.5} width={18} height={13} rx={2} className="fill-blocked" opacity={1 - clamp01((a - FASE.bajada) / 0.8)} />}
      {rotular && (
        <text x={M.x - 22} y={M.y - 14} textAnchor="end" className="fill-blocked" fontSize={fs} fontWeight={650} stroke="var(--muted)" strokeWidth={5} paintOrder="stroke" style={{ strokeLinejoin: "round" }}>
          Bloqueada
        </text>
      )}
    </g>
  );
}

// ---------------------------------------------------------------- sedes

function Tallos({ P }: { P: Proyeccion }) {
  return (
    <g>
      {SEDES.map((s) => {
        const a = ANCLA[s.id];
        const c = CABEZA[s.id];
        const q0 = P.p(a.x, a.y, GROSOR);
        const q1 = P.p(c.x, c.y, c.z);
        return (
          <g key={s.id}>
            <line x1={q0.x} y1={q0.y} x2={q1.x} y2={q1.y} className={s.papel === "presencia" ? "stroke-muted-foreground/45" : "stroke-muted-foreground/70"} strokeWidth={1.25} />
          </g>
        );
      })}
      {/* los puntos reales, encima de los tallos */}
      {SEDES.map((s) => {
        const q = P.p(ANCLA[s.id].x, ANCLA[s.id].y, GROSOR);
        return <circle key={s.id} cx={q.x} cy={q.y} r={2.6} className={s.papel === "presencia" ? "fill-muted-foreground" : "fill-foreground"} />;
      })}
    </g>
  );
}

function Cabezas({ P, fs }: { P: Proyeccion; fs: number }) {
  return (
    <g className={poppins.className}>
      {SEDES.map((s) => {
        const c = CABEZA[s.id];
        const q = P.p(c.x, c.y, c.z);
        const r = radioCabeza(s);
        return (
          <circle
            key={s.id}
            cx={q.x}
            cy={q.y}
            r={r}
            strokeWidth={2.5}
            className={cn(
              "stroke-muted dark:stroke-card",
              s.papel === "consulta" ? "fill-brand-2 dark:fill-brand-3" : s.papel === "custodio" ? "fill-foreground" : "fill-muted-foreground",
            )}
          />
        );
      })}
      {SEDES.map((s) => {
        const c = CABEZA[s.id];
        const q = P.p(c.x, c.y, c.z);
        const b = cajaRotulo(s, fs);
        const f = tamRotulo(s, fs);
        const x = s.rotulo === "arriba" ? q.x : s.rotulo === "izq" ? q.x + b.x1 : q.x + b.x0;
        const y = s.rotulo === "arriba" ? q.y + b.y1 - f * 0.08 : q.y + f * 0.36;
        return (
          <text
            key={s.id}
            x={x}
            y={y}
            textAnchor={s.rotulo === "arriba" ? "middle" : s.rotulo === "izq" ? "end" : "start"}
            fontSize={f}
            fontWeight={600}
            stroke="var(--muted)"
            strokeWidth={6}
            paintOrder="stroke"
            strokeLinejoin="round"
            className={cn(
              "dark:[stroke:var(--card)]",
              s.papel === "consulta" ? "fill-brand dark:fill-foreground" : s.papel === "custodio" ? "fill-foreground" : "fill-muted-foreground",
            )}
            style={{ letterSpacing: "0.01em" }}
          >
            {s.siglas}
          </text>
        );
      })}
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
    const r = el.getBoundingClientRect();
    setSize({ w: Math.round(r.width), h: Math.round(r.height) });
    const ro = new ResizeObserver(([e]) => setSize({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, size };
}

/** reloj de simulación + inclinación, igual que la partitura: un solo rAF, resortes, deriva sin puntero */
function useEscena(quieto: boolean, raiz: React.RefObject<HTMLElement | null>, t0: number) {
  const [t, setT] = useState(t0);
  const objX = useMotionValue(0);
  const objY = useMotionValue(0);
  const incX = useSpring(objX, { stiffness: 26, damping: 14, mass: 1.6, restDelta: 0.001 });
  const incY = useSpring(objY, { stiffness: 26, damping: 14, mass: 1.6, restDelta: 0.001 });
  const ultimoPuntero = useRef(-1e9);

  // `?reloj=` llega después del primer render
  useLayoutEffect(() => setT(t0), [t0]);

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
    let reloj = t0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      reloj += dt;
      if (now - ultimoPuntero.current > 3500) {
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
  }, [quieto, raiz, objX, objY, t0]);

  if (quieto) return { t: t0, rx: REPOSO.rx, ry: REPOSO.ry };
  return { t, rx: REPOSO.rx - incY.get() * RECORRIDO.rx, ry: REPOSO.ry + incX.get() * RECORRIDO.ry };
}

/** `?reloj=<s>` arranca la simulación en ese segundo (revisión: la captura no puede esperar a una escena) */
function useRelojInicial() {
  const [t0, setT0] = useState(T_INICIO);
  useLayoutEffect(() => {
    const v = Number(new URLSearchParams(window.location.search).get("reloj"));
    if (Number.isFinite(v) && v > 0) setT0(v);
  }, []);
  return t0;
}

// ---------------------------------------------------------------- display

export function MapaAcceso({ forzarQuieto = false, className }: { forzarQuieto?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const quieto = !!reduce || forzarQuieto;
  const raiz = useRef<HTMLDivElement>(null);
  const t0 = useRelojInicial();
  const { t, rx, ry } = useEscena(quieto, raiz, t0);
  const { ref, size } = useTamano<HTMLDivElement>();

  return (
    <div ref={raiz} className={cn("relative flex h-full min-h-0 flex-col", className)}>
      <div className="flex items-start justify-between gap-6">
        <ArcoLockup className="h-[clamp(4.5rem,10.5vh,8rem)] w-auto shrink-0 text-brand dark:text-foreground" />
        <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
          <span className="size-1.5 rounded-full border border-current" aria-hidden="true" />
          Simulación
        </span>
      </div>

      <div ref={ref} className="relative mt-[clamp(0.5rem,1.5vh,1.25rem)] min-h-[240px] flex-1 overflow-hidden">
        {size && size.w > 0 && size.h > 0 ? (
          <Diorama w={size.w} h={size.h} t={t} rx={rx} ry={ry} quieto={quieto} />
        ) : (
          <Diorama w={1000} h={600} t={t0} rx={REPOSO.rx} ry={REPOSO.ry} quieto={quieto} />
        )}
      </div>

      <div className="mt-[clamp(0.5rem,1.5vh,1.25rem)] flex items-end justify-between gap-6">
        <div className="flex items-end gap-4">
          <span className="text-[clamp(3.5rem,6vw,7rem)] leading-[0.8] font-semibold tracking-[-0.05em] text-brand tabular dark:text-foreground">0</span>
          <span className="pb-1 text-[clamp(1rem,1.3vw,1.5rem)] leading-tight font-medium text-foreground">
            datos personales
            <br />
            recibidos por SEJUVE
          </span>
        </div>
        <p className="max-w-[24rem] pb-1 text-right text-xs leading-snug text-muted-foreground">{ATRIBUCION}</p>
      </div>
    </div>
  );
}

/** con movimiento reducido: las tres consultas del guion, ya resueltas */
const POSE_FIJA: { p: Puntada; a: number }[] = [...puntadasDeEscena(0), ...puntadasDeEscena(2)].map((p) => ({ p, a: 2.2 }));

function Diorama({ w, h, t, rx, ry, quieto }: { w: number; h: number; t: number; rx: number; ry: number; quieto: boolean }) {
  const fs = Math.round(Math.max(17, Math.min(28, w / 46)));
  const { k, ox, oy } = encuadre(w, h, fs);
  const P = proyector(rx, ry, REPOSO.rz, k, ox, oy);
  const consultas = quieto ? POSE_FIJA : puntadasVisibles(t, VIDA).map((p) => ({ p, a: t - p.t }));
  const ultimaBloq = [...consultas].reverse().find((c) => c.p.bloqueada)?.p.id;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <Placa P={P} />
      <Tallos P={P} />
      {consultas.map(({ p, a }) => (
        <Consulta key={p.id} P={P} p={p} a={a} rotular={p.id === ultimaBloq} fs={fs} />
      ))}
      <Cabezas P={P} fs={fs} />
    </svg>
  );
}

