"use client";
/**
 * Display del acceso: el estado de Querétaro como diorama, con una cámara que se acerca y sigue cada
 * consulta. Empieza en el estado completo (un pulso marca la capital); la cámara entra hasta la zona
 * de las sedes, donde las dependencias aparecen en su ubicación real ya separadas por la escala; cada
 * consulta nace en SEJUVE y viaja en arco al custodio con la cámara siguiéndola, y la respuesta
 * firmada vuelve igual. La de Finanzas se corta en una barrera. Al final abre de nuevo al estado. El
 * guion y sus tiempos están en guion.ts. Simulación: antes de iniciar sesión no se muestra el stream
 * real.
 *
 * Ilusión de 3D sin `perspective` ni `rotate3d`: escena en coordenadas de plano (x este, y sur, z
 * altura) proyectada con una transformación afín (ortográfica de una rotación) alrededor del centro
 * de la cámara. La cámara es escala + centro; el mapa no se recalcula: cada capa plana es un `<g>` con
 * UNA matriz y trazos `non-scaling-stroke`. Puntos, arcos y rótulos se proyectan a pantalla, así que
 * tienen tamaño constante. El grosor de la placa son copias del contorno con altura constante en
 * pantalla. La inclinación sigue al puntero con resortes (más sutil mientras la cámara se mueve) o
 * una deriva lenta; con movimiento reducido queda un encuadre fijo de la zona con las tres consultas.
 */
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import localFont from "next/font/local";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { CICLO, DUR, F, SOLICITUDES, T_QUIETO, opacidad, tramo, type Encuadre, type Solicitud } from "./guion";
import { ATRIBUCION, CONTORNO, LIMITES, URBANO, ZM_A_ESTADO } from "./queretaro";
import { ANCLA, DEMO, SEDES, type Lado, type Sede, type SedeId } from "./sedes";

/** Poppins SemiBold (OFL), la de los encabezados de los sitios del gobierno estatal: solo para las siglas */
const poppins = localFont({ src: "./fuentes/poppins-latin-600-normal.woff2", weight: "600", display: "swap", fallback: ["system-ui", "sans-serif"] });

// ---------------------------------------------------------------- proyección y cámara

/** pose de reposo (grados) */
const REPOSO = { rx: 46, ry: -4 };
/**
 * Giro de la cámara (grados). En el estado, norte arriba. De cerca gira para que el norte quede a la
 * izquierda: las sedes están casi en línea norte-sur y, con el plano echado, esa línea se aplasta y los
 * arcos se enciman; girada, la red se lee de izquierda (SEJUVE, al norte) a derecha (CEA, al sur).
 */
const GIRO = { estado: -3, cerca: -82 };
const RECORRIDO = { rx: 5, ry: 7 };
/** grosor de la placa y corrimiento de su sombra, en px de pantalla (constantes con cualquier zoom) */
const GROSOR_PX = 11;
const SOMBRA_PX = { x: 12, y: 14 };
const COPIAS = 7;

type Vec = { x: number; y: number };
type V3 = { x: number; y: number; z: number };

interface Camara {
  /** punto del plano (z 0) que queda en el centro del área */
  c: Vec;
  /** px de pantalla por unidad de plano */
  zoom: number;
  /** giro en grados */
  rz: number;
}

interface Proyeccion {
  p: (x: number, y: number, z: number) => Vec;
  /** matriz SVG de la capa plana a altura z */
  m: (z: number) => string;
  zoom: number;
  /** altura en unidades de plano del grosor de la placa (constante en pantalla) */
  grosor: number;
}

function filas(rxDeg: number, ryDeg: number, rzDeg: number) {
  const rad = Math.PI / 180;
  const [sx, cx, sy, cy, sz, cz] = [Math.sin(rxDeg * rad), Math.cos(rxDeg * rad), Math.sin(ryDeg * rad), Math.cos(ryDeg * rad), Math.sin(rzDeg * rad), Math.cos(rzDeg * rad)];
  return { a1: cz * cy + sz * sx * sy, a2: -sz * cy + cz * sx * sy, a3: cx * sy, b1: sz * cx, b2: cz * cx, b3: -sx, sx };
}

function proyector(rx: number, ry: number, cam: Camara, w: number, h: number): Proyeccion {
  const { a1, a2, a3, b1, b2, b3, sx } = filas(rx, ry, cam.rz);
  const k = cam.zoom;
  const p = (x: number, y: number, z: number) => {
    const dx = x - cam.c.x;
    const dy = y - cam.c.y;
    return { x: w / 2 + k * (a1 * dx + a2 * dy + a3 * z), y: h / 2 + k * (b1 * dx + b2 * dy + b3 * z) };
  };
  const m = (z: number) => {
    const o = p(0, 0, z);
    return `matrix(${(k * a1).toFixed(6)} ${(k * b1).toFixed(6)} ${(k * a2).toFixed(6)} ${(k * b2).toFixed(6)} ${o.x.toFixed(2)} ${o.y.toFixed(2)})`;
  };
  return { p, m, zoom: k, grosor: GROSOR_PX / (k * sx) };
}

/** puntos del contorno (uno de cada 6) para encuadrar el estado con su forma real */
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

/** altura del arco de un salto, en unidades de plano */
const elevacion = (d: number) => 0.32 * d;

/**
 * Cámara que encuadra unos puntos del plano (con su altura) en una fracción del área, en la pose de
 * reposo. `sesgo` corre el centro en pantalla a lo largo del vector `dir`.
 */
function encuadrar(puntos: V3[], rz: number, fw: number, fh: number, w: number, h: number, sesgo = 0, dir?: [Vec, Vec]): Camara {
  const { a1, a2, a3, b1, b2, b3 } = filas(REPOSO.rx, REPOSO.ry, rz);
  const u = puntos.map((q) => a1 * q.x + a2 * q.y + a3 * q.z);
  const v = puntos.map((q) => b1 * q.x + b2 * q.y + b3 * q.z);
  const bw = Math.max(1e-6, Math.max(...u) - Math.min(...u));
  const bh = Math.max(1e-6, Math.max(...v) - Math.min(...v));
  const zoom = Math.min((w * fw) / bw, (h * fh) / bh);
  let uc = (Math.max(...u) + Math.min(...u)) / 2;
  let vc = (Math.max(...v) + Math.min(...v)) / 2;
  if (dir && sesgo) {
    const [o, d] = dir;
    uc += sesgo * (a1 * (d.x - o.x) + a2 * (d.y - o.y));
    vc += sesgo * (b1 * (d.x - o.x) + b2 * (d.y - o.y));
  }
  // punto del plano z 0 que se proyecta en (uc, vc)
  const det = a1 * b2 - a2 * b1;
  return { zoom, rz, c: { x: (uc * b2 - vc * a2) / det, y: (a1 * vc - b1 * uc) / det } };
}

function camaraDe(e: Encuadre, w: number, h: number, zZona: number): Camara {
  if (e.tipo === "estado") return encuadrar(MUESTRA_CONTORNO.map((q) => ({ ...q, z: 0 })), GIRO.estado, 0.9, 0.9, w, h);
  if (e.tipo === "zona") return encuadrar(DEMO.map((id) => ({ ...ANCLA[id], z: 0 })), GIRO.cerca, 0.7, 0.42, w, h);
  const o = ANCLA.sejuve;
  const d = ANCLA[e.destino];
  const dist = Math.hypot(d.x - o.x, d.y - o.y);
  const medio = { x: (o.x + d.x) / 2, y: (o.y + d.y) / 2, z: elevacion(dist) };
  const cam = encuadrar([{ ...o, z: 0 }, { ...d, z: 0 }, medio], GIRO.cerca, 0.5, 0.42, w, h, e.sesgo, [o, d]);
  // tope: que el par no se acerque tanto que se pierda el contexto
  return { ...cam, zoom: Math.min(cam.zoom, zZona * 2.4) };
}

/** interpolación de cámara: zoom geométrico y centro que se mueve al ritmo del zoom (zoom "hacia" el punto) */
function mezclar(A: Camara, B: Camara, s: number): Camara {
  const zoom = A.zoom * Math.pow(B.zoom / A.zoom, s);
  const r = Math.log(B.zoom / A.zoom);
  const w = Math.abs(r) > 0.05 ? (1 / A.zoom - 1 / zoom) / (1 / A.zoom - 1 / B.zoom) : s;
  return { zoom, rz: A.rz + (B.rz - A.rz) * s, c: { x: A.c.x + (B.c.x - A.c.x) * w, y: A.c.y + (B.c.y - A.c.y) * w } };
}

const pts = (a: Vec[]) => a.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" ");
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const pop = (x: number) => (x >= 1 ? 1 : easeOut(x) * (1 + 0.3 * Math.sin(Math.PI * x)));

// ---------------------------------------------------------------- saltos

/**
 * Salto de A a B sobre la placa: sube en z (parábola) y se comba de lado en pantalla para que ida y
 * vuelta no se encimen. `lado` +1 comba hacia arriba (ida), −1 hacia abajo (vuelta).
 */
interface Salto {
  q: (s: number) => Vec;
}

function salto(P: Proyeccion, A: Vec, B: Vec, lado: 1 | -1): Salto {
  const d = Math.hypot(B.x - A.x, B.y - A.y);
  const H = elevacion(d);
  const z0 = P.grosor;
  const sa = P.p(A.x, A.y, z0);
  const sb = P.p(B.x, B.y, z0);
  const ex = sb.x - sa.x;
  const ey = sb.y - sa.y;
  const l = Math.hypot(ex, ey) || 1;
  let nx = ey / l;
  let ny = -ex / l;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const c = 0.1 * l * lado;
  return {
    q: (s: number) => {
      const b = 4 * s * (1 - s);
      const o = P.p(A.x + (B.x - A.x) * s, A.y + (B.y - A.y) * s, z0 + H * b);
      return { x: o.x + nx * c * b, y: o.y + ny * c * b };
    },
  };
}

function trazo(f: Salto, s0: number, s1: number, pasos = 32): Vec[] {
  const out: Vec[] = [];
  for (let i = 0; i <= pasos; i++) out.push(f.q(s0 + ((s1 - s0) * i) / pasos));
  return out;
}

/** la vuelta llega hasta SEJUVE; el sello se pone junto al punto, uno por consulta para que no se encimen */
const FIN_VUELTA = 1;
const SELLO_OFFSET: readonly Vec[] = [
  { x: -24, y: 26 },
  { x: 2, y: 34 },
  { x: 28, y: 26 },
];
const lugarSello = (origen: Vec, i: number) => ({ x: origen.x + SELLO_OFFSET[i].x, y: origen.y + SELLO_OFFSET[i].y });
/** la bloqueada no llega: la barrera está cerca de Finanzas */
const TOPE_BLOQ = 0.8;

interface Dibujo {
  sol: Solicitud;
  i: number;
  a: number;
  op: number;
  ida: Salto;
  vuelta: Salto;
}

function Consulta({ d }: { d: Dibujo }) {
  const { sol, a, op, ida, vuelta, i } = d;
  const bloq = sol.bloqueada;
  const tope = bloq ? TOPE_BLOQ : 1;
  const sIda = easeOut(clamp01(a / F.bajada)) * tope;
  const decidida = a >= F.bajada;
  const u = easeOut(clamp01((a - F.subida) / (F.fin - F.subida)));
  const sello = clamp01((a - F.fin) / 0.4);
  const v0 = bloq ? 1 - tope : 0;
  const tramoIda = trazo(ida, 0, Math.max(0.001, sIda));
  const punta = tramoIda[tramoIda.length - 1];
  const llegada = lugarSello(vuelta.q(1), i);

  return (
    <g opacity={op}>
      <polyline points={pts(tramoIda)} fill="none" className="stroke-brand-2 dark:stroke-brand-3" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
      {!decidida && <rect x={punta.x - 9} y={punta.y - 6.5} width={18} height={13} rx={2} className="fill-brand-2 dark:fill-brand-3" />}
      {decidida && !bloq && <Decision q={ida.q(1)} a={a} />}
      {decidida && bloq && <Barrera f={ida} s={tope} a={a} />}
      {u > 0 && (
        <polyline
          points={pts(trazo(vuelta, v0, v0 + (FIN_VUELTA - v0) * u))}
          fill="none"
          className={bloq ? "stroke-blocked" : "stroke-ok"}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={bloq ? "7 7" : undefined}
        />
      )}
      {sello > 0 && (
        <g transform={`translate(${llegada.x.toFixed(1)} ${llegada.y.toFixed(1)}) scale(${pop(sello).toFixed(3)})`}>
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

/** el custodio recibe y decide: un anillo que se abre sobre su punto */
function Decision({ q, a }: { q: Vec; a: number }) {
  const x = clamp01((a - F.bajada) / 0.9);
  if (x >= 1) return null;
  return <circle cx={q.x} cy={q.y} r={10 + 16 * easeOut(x)} fill="none" className="stroke-foreground" strokeWidth={2.5} opacity={1 - x} />;
}

function geometriaBarrera(f: Salto, s: number) {
  const M = f.q(s);
  const M2 = f.q(s - 0.03);
  const l = Math.hypot(M.x - M2.x, M.y - M2.y) || 1;
  return { M, tx: (M.x - M2.x) / l, ty: (M.y - M2.y) / l };
}

/** barrera de frente sobre el trayecto: se levanta y el sobre rebota */
function Barrera({ f, s, a }: { f: Salto; s: number; a: number }) {
  const { M, tx, ty } = geometriaBarrera(f, s);
  const crece = easeOut(clamp01((a - F.bajada) / 0.25));
  const largo = 24 * crece;
  const grueso = 5;
  const c = (st: number, sn: number) => ({ x: M.x + tx * grueso * st - ty * largo * sn, y: M.y + ty * grueso * st + tx * largo * sn });
  const rebote = clamp01((a - F.bajada) / 0.5);
  const R = f.q(s - 0.12 * easeOut(rebote));
  const sobre = { x: R.x, y: R.y - 10 * Math.sin(Math.PI * rebote) };
  return (
    <g>
      <polygon points={pts([c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)])} className="fill-blocked stroke-blocked" strokeWidth={2} strokeLinejoin="round" />
      {a < F.subida + 0.6 && <rect x={sobre.x - 9} y={sobre.y - 6.5} width={18} height={13} rx={2} className="fill-blocked" opacity={1 - clamp01((a - F.bajada) / 1.2)} />}
    </g>
  );
}

// ---------------------------------------------------------------- placa

const Contorno = memo(function Contorno({ className, ancho }: { className: string; ancho: number }) {
  return <path d={CONTORNO} className={className} strokeWidth={ancho} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
});
const Limites = memo(function Limites() {
  return <path d={LIMITES} fill="none" className="stroke-muted-foreground/30 dark:stroke-white/[0.14]" strokeWidth={1} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
});
const Urbano = memo(function Urbano() {
  return (
    <g transform={ZM_A_ESTADO}>
      <path d={URBANO} fillRule="evenodd" className="fill-foreground/[0.035] dark:fill-white/[0.04]" />
    </g>
  );
});

function Placa({ P, cerca }: { P: Proyeccion; cerca: number }) {
  const sx = SOMBRA_PX.x / P.zoom;
  const sy = SOMBRA_PX.y / P.zoom;
  return (
    <g>
      <g transform={P.m(0)}>
        <g transform={`translate(${sx.toFixed(4)} ${sy.toFixed(4)})`}>
          <Contorno className="fill-foreground/[0.07] stroke-none dark:fill-black/60" ancho={0} />
        </g>
      </g>
      {Array.from({ length: COPIAS }, (_, i) => (
        <g key={i} transform={P.m((P.grosor * i) / (COPIAS - 1))}>
          <Contorno className="fill-input stroke-input dark:fill-secondary dark:stroke-secondary" ancho={2.5} />
        </g>
      ))}
      <g transform={P.m(P.grosor)}>
        <Contorno className="fill-background stroke-foreground/30 dark:stroke-white/25" ancho={1.25} />
        {cerca > 0 && (
          <g opacity={cerca}>
            <Urbano />
          </g>
        )}
        <Limites />
      </g>
    </g>
  );
}

// ---------------------------------------------------------------- rótulos sin choques

interface Caja {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const choca = (a: Caja, b: Caja) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

interface Rotulo {
  id: string;
  texto: string;
  /** px */
  f: number;
  /** ancho por em aproximado de la fuente */
  em: number;
  ancla: Vec;
  /** separación desde el ancla (radio del punto o de la barrera) */
  r: number;
  lados: readonly Lado[];
}

interface Colocado {
  id: string;
  x: number;
  y: number;
  anchor: "start" | "end" | "middle";
}

type Puesto = Lado | "arriba-der" | "arriba-izq" | "abajo-der" | "abajo-izq";
const DIAGONALES: readonly Puesto[] = ["arriba-der", "abajo-der", "arriba-izq", "abajo-izq"];

/** caja y punto de anclaje del texto para un puesto alrededor del ancla */
function puesto(r: Rotulo, p: Puesto, sep: number, ancho: number, dy = 0): { caja: Caja; c: Colocado } {
  const x = r.ancla.x;
  const y = r.ancla.y + dy;
  const f = r.f;
  const d = sep * 0.72;
  switch (p) {
    case "der":
      return { caja: { x0: x + sep, x1: x + sep + ancho, y0: y - f * 0.55, y1: y + f * 0.45 }, c: { id: r.id, x: x + sep, y: y + f * 0.36, anchor: "start" } };
    case "izq":
      return { caja: { x0: x - sep - ancho, x1: x - sep, y0: y - f * 0.55, y1: y + f * 0.45 }, c: { id: r.id, x: x - sep, y: y + f * 0.36, anchor: "end" } };
    case "arriba":
      return { caja: { x0: x - ancho / 2, x1: x + ancho / 2, y0: y - sep - f * 0.95, y1: y - sep + 2 }, c: { id: r.id, x, y: y - sep, anchor: "middle" } };
    case "abajo":
      return { caja: { x0: x - ancho / 2, x1: x + ancho / 2, y0: y + sep - 2, y1: y + sep + f * 0.95 }, c: { id: r.id, x, y: y + sep + f * 0.74, anchor: "middle" } };
    case "arriba-der":
      return { caja: { x0: x + d, x1: x + d + ancho, y0: y - d - f * 0.95, y1: y - d + 2 }, c: { id: r.id, x: x + d, y: y - d, anchor: "start" } };
    case "arriba-izq":
      return { caja: { x0: x - d - ancho, x1: x - d, y0: y - d - f * 0.95, y1: y - d + 2 }, c: { id: r.id, x: x - d, y: y - d, anchor: "end" } };
    case "abajo-der":
      return { caja: { x0: x + d, x1: x + d + ancho, y0: y + d - 2, y1: y + d + f * 0.95 }, c: { id: r.id, x: x + d, y: y + d + f * 0.74, anchor: "start" } };
    case "abajo-izq":
      return { caja: { x0: x - d - ancho, x1: x - d, y0: y + d - 2, y1: y + d + f * 0.95 }, c: { id: r.id, x: x - d, y: y + d + f * 0.74, anchor: "end" } };
  }
}

/**
 * Coloca cada rótulo (por prioridad) en el primer puesto libre: primero sus lados preferidos, luego
 * las diagonales, luego más separado. Primero evita también los arcos; si no hay puesto así, se
 * conforma con no chocar con rótulos ni puntos. Si no cabe en ninguno, no se dibuja: nunca se encima.
 */
function colocar(rotulos: Rotulo[], obstaculos: Caja[], blandos: Caja[], w: number, h: number): Map<string, Colocado> {
  const ocupado = [...obstaculos];
  const out = new Map<string, Colocado>();
  const margen = 6;
  for (const r of rotulos) {
    const ancho = r.texto.length * r.f * r.em;
    const puestos: Puesto[] = [...r.lados, ...DIAGONALES];
    const seps = [r.r + 8, r.r + 22];
    busca: for (const conArcos of [true, false]) {
      for (const sep of seps) {
        for (const p of puestos) for (const dy of p === "der" || p === "izq" ? [0, -r.f * 0.7, r.f * 0.7] : [0]) {
          const { caja, c } = puesto(r, p, sep, ancho, dy);
          const dentro = caja.x0 > margen && caja.x1 < w - margen && caja.y0 > margen && caja.y1 < h - margen;
          const holgura = { x0: caja.x0 - 4, y0: caja.y0 - 3, x1: caja.x1 + 4, y1: caja.y1 + 3 };
          if (dentro && !ocupado.some((o) => choca(holgura, o)) && !(conArcos && blandos.some((o) => choca(caja, o)))) {
            ocupado.push(caja);
            out.set(r.id, c);
            break busca;
          }
        }
      }
    }
  }
  return out;
}

const radioSede = (s: Sede) => (s.papel === "consulta" ? 9 : s.papel === "custodio" ? 7 : 5);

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

/**
 * Reloj del ciclo + inclinación. Un solo rAF: avanza `t` (con tope para no saltar al volver de una
 * pestaña oculta) y, si el puntero lleva un rato quieto o no hay puntero, alimenta la deriva lenta.
 * Mientras la cámara se mueve, el puntero inclina menos.
 */
function useEscena(congelado: number | null, raiz: React.RefObject<HTMLElement | null>) {
  const [t, setT] = useState(0);
  const objX = useMotionValue(0);
  const objY = useMotionValue(0);
  const incX = useSpring(objX, { stiffness: 26, damping: 14, mass: 1.6, restDelta: 0.001 });
  const incY = useSpring(objY, { stiffness: 26, damping: 14, mass: 1.6, restDelta: 0.001 });
  const ultimoPuntero = useRef(-1e9);
  const puntero = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (congelado !== null) return;
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !raiz.current) return;
      const r = raiz.current.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      ultimoPuntero.current = performance.now();
      puntero.current = { x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)) };
    };
    window.addEventListener("pointermove", mover, { passive: true });
    let raf = 0;
    let prev = performance.now();
    let acc = 0;
    let reloj = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      reloj += dt;
      const factor = tramo(reloj).quieta ? 1 : 0.35;
      if (now - ultimoPuntero.current > 3500) {
        objX.set(factor * (0.55 * Math.sin(reloj * 0.17) + 0.15 * Math.sin(reloj * 0.41)));
        objY.set(factor * 0.45 * Math.sin(reloj * 0.11 + 1.3));
      } else {
        objX.set(factor * puntero.current.x);
        objY.set(factor * puntero.current.y);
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
  }, [congelado, raiz, objX, objY]);

  if (congelado !== null) return { t: congelado, rx: REPOSO.rx, ry: REPOSO.ry };
  return { t, rx: REPOSO.rx - incY.get() * RECORRIDO.rx, ry: REPOSO.ry + incX.get() * RECORRIDO.ry };
}

/** `?t=<s>` congela la coreografía en ese segundo del ciclo (revisión: la captura no puede esperar) */
function useInstante() {
  const [t, setT] = useState<number | null>(null);
  useLayoutEffect(() => {
    const crudo = new URLSearchParams(window.location.search).get("t");
    const v = crudo === null ? NaN : Number(crudo);
    if (Number.isFinite(v) && v >= 0) setT(v);
  }, []);
  return t;
}

// ---------------------------------------------------------------- display

export function MapaAcceso({ forzarQuieto = false, className }: { forzarQuieto?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const instante = useInstante();
  const congelado = instante ?? (reduce || forzarQuieto ? T_QUIETO : null);
  const raiz = useRef<HTMLDivElement>(null);
  const { t, rx, ry } = useEscena(congelado, raiz);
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
        {size && size.w > 0 && size.h > 0 ? <Diorama w={size.w} h={size.h} t={t} rx={rx} ry={ry} /> : <Diorama w={1000} h={600} t={T_QUIETO} rx={REPOSO.rx} ry={REPOSO.ry} />}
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

function Diorama({ w, h, t, rx, ry }: { w: number; h: number; t: number; rx: number; ry: number }) {
  const tc = ((t % CICLO) + CICLO) % CICLO;
  const fs = Math.round(Math.max(17, Math.min(26, w / 50)));

  // cámaras de cada encuadre (dependen solo del tamaño)
  const camaras = useMemo(() => {
    const zona = camaraDe({ tipo: "zona" }, w, h, 1);
    const cache = new Map<string, Camara>();
    return (e: Encuadre) => {
      const k = JSON.stringify(e);
      let c = cache.get(k);
      if (!c) {
        c = camaraDe(e, w, h, zona.zoom);
        cache.set(k, c);
      }
      return c;
    };
  }, [w, h]);

  const tr = tramo(tc);
  const cam = mezclar(camaras(tr.a), camaras(tr.b), tr.s);
  const P = proyector(rx, ry, cam, w, h);
  const zEstado = camaras({ tipo: "estado" }).zoom;
  const zZona = camaras({ tipo: "zona" }).zoom;
  /** 0 en el estado, 1 ya en la zona (escala logarítmica) */
  const cerca = clamp01(Math.log(cam.zoom / zEstado) / Math.log(zZona / zEstado));
  const verSedes = clamp01((cerca - 0.55) / 0.3);
  const pulso = 1 - clamp01((cerca - 0.05) / 0.3);

  const dibujos: Dibujo[] = SOLICITUDES.map((sol, i) => ({
    sol,
    i,
    a: tc - sol.inicio,
    op: opacidad(tc, sol),
    ida: salto(P, ANCLA.sejuve, ANCLA[sol.destino], 1),
    vuelta: salto(P, ANCLA[sol.destino], ANCLA.sejuve, -1),
  })).filter((d) => d.op > 0 && d.a >= 0);

  const sedes = SEDES.map((s) => ({ s, q: P.p(ANCLA[s.id].x, ANCLA[s.id].y, P.grosor) }));
  const enCuadro = (q: Vec) => q.x > 0 && q.x < w && q.y > 0 && q.y < h;

  // rótulos: Bloqueada primero (si hay barrera), luego SEJUVE, el destino en curso, los demás de la demo, presencia
  const actual = [...dibujos].reverse().find((d) => d.a <= DUR)?.sol.destino;
  const bloq = dibujos.find((d) => d.sol.bloqueada && d.a >= F.bajada);
  const rotulos: Rotulo[] = [];
  if (bloq && bloq.op > 0.3) {
    const { M } = geometriaBarrera(bloq.ida, TOPE_BLOQ);
    rotulos.push({ id: "bloqueada", texto: "Bloqueada", f: Math.round(fs * 0.82), em: 0.56, ancla: M, r: 30, lados: ["arriba", "der", "abajo", "izq"] });
  }
  if (verSedes > 0.5) {
    const orden = [...sedes].sort((a, b) => peso(b.s, actual) - peso(a.s, actual));
    for (const { s, q } of orden) {
      if (!enCuadro(q)) continue;
      rotulos.push({ id: s.id, texto: s.siglas, f: s.papel === "presencia" ? Math.max(14, Math.round(fs * 0.72)) : s.papel === "consulta" ? Math.round(fs * 1.1) : fs, em: 0.72, ancla: q, r: radioSede(s), lados: s.lados });
    }
  }
  const obstaculos: Caja[] = verSedes > 0.5 ? sedes.map(({ s, q }) => ({ x0: q.x - radioSede(s) - 2, y0: q.y - radioSede(s) - 2, x1: q.x + radioSede(s) + 2, y1: q.y + radioSede(s) + 2 })) : [];
  const origen = P.p(ANCLA.sejuve.x, ANCLA.sejuve.y, P.grosor);
  for (const d of dibujos) if (d.a >= F.fin) {
    const q = lugarSello(origen, d.i);
    obstaculos.push({ x0: q.x - 12, y0: q.y - 12, x1: q.x + 12, y1: q.y + 12 });
  }
  // barrera y sobre rebotado
  if (bloq) {
    const { M } = geometriaBarrera(bloq.ida, TOPE_BLOQ);
    const sobre = bloq.ida.q(TOPE_BLOQ - 0.12);
    obstaculos.push({ x0: M.x - 26, y0: M.y - 26, x1: M.x + 26, y1: M.y + 26 }, { x0: sobre.x - 14, y0: sobre.y - 20, x1: sobre.x + 14, y1: sobre.y + 10 });
  }
  // los arcos visibles, como cajas chicas a lo largo del trazo
  const arcos: Caja[] = dibujos.flatMap((d) => [...trazo(d.ida, 0, 1, 24), ...trazo(d.vuelta, 0, 1, 24)].map((q) => ({ x0: q.x - 3, y0: q.y - 3, x1: q.x + 3, y1: q.y + 3 })));
  const colocados = colocar(rotulos, obstaculos, arcos, w, h);

  // la capital en el estado completo
  const centroDemo = DEMO.reduce((a, id) => ({ x: a.x + ANCLA[id].x / DEMO.length, y: a.y + ANCLA[id].y / DEMO.length }), { x: 0, y: 0 });
  const capital = P.p(centroDemo.x, centroDemo.y, P.grosor);
  const fase = (tc % 1.6) / 1.6;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <Placa P={P} cerca={cerca} />

      {pulso > 0 && (
        <g opacity={pulso}>
          <circle cx={capital.x} cy={capital.y} r={7 + 18 * easeOut(fase)} fill="none" className="stroke-brand-2 dark:stroke-brand-3" strokeWidth={2} opacity={1 - fase} />
          <circle cx={capital.x} cy={capital.y} r={6} className="fill-brand-2 stroke-background dark:fill-brand-3" strokeWidth={2} />
        </g>
      )}

      {verSedes > 0 && (
        <g opacity={verSedes}>
          {sedes.map(({ s, q }) => (
            <circle
              key={s.id}
              cx={q.x}
              cy={q.y}
              r={radioSede(s)}
              strokeWidth={2.5}
              className={cn("stroke-background", s.papel === "consulta" ? "fill-brand-2 dark:fill-brand-3" : s.papel === "custodio" ? "fill-foreground" : "fill-muted-foreground")}
            />
          ))}
        </g>
      )}

      {dibujos.map((d) => (
        <Consulta key={d.sol.id} d={d} />
      ))}

      <g opacity={Math.max(verSedes, bloq ? 1 : 0)}>
        {rotulos.map((r) => {
          const c = colocados.get(r.id);
          if (!c) return null;
          const esBloq = r.id === "bloqueada";
          const sede = SEDES.find((s) => s.id === r.id);
          return (
            <text
              key={r.id}
              x={c.x}
              y={c.y}
              textAnchor={c.anchor}
              fontSize={r.f}
              fontWeight={esBloq ? 650 : 600}
              stroke="var(--background)"
              strokeWidth={6}
              paintOrder="stroke"
              strokeLinejoin="round"
              opacity={esBloq ? bloq?.op : 1}
              className={cn(
                !esBloq && poppins.className,
                esBloq ? "fill-blocked" : sede?.papel === "consulta" ? "fill-brand dark:fill-foreground" : sede?.papel === "custodio" ? "fill-foreground" : "fill-muted-foreground",
              )}
              style={esBloq ? undefined : { letterSpacing: "0.01em" }}
            >
              {r.texto}
            </text>
          );
        })}
      </g>
    </svg>
  );
}

function peso(s: Sede, actual: SedeId | undefined) {
  if (s.papel === "consulta") return 4;
  if (s.id === actual) return 3;
  if (s.papel === "custodio") return 2;
  return 1;
}
