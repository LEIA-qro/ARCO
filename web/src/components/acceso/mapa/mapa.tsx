"use client";
/**
 * Display del acceso: el estado de Querétaro como diorama, con una cámara que se acerca y sigue cada
 * consulta. Empieza en el estado completo (un marcador con ondas señala la capital); la cámara entra
 * hasta la zona de las sedes, donde las dependencias aparecen como marcadores clavados en su ubicación
 * real, ya separados por la escala; cada consulta sale de SEJUVE como un rombo sellado que vuela en
 * arco al custodio con la cámara siguiéndola, y la respuesta firmada vuelve como un sello redondo. La
 * de Finanzas choca con la frontera de Finanzas (una cerca que se levanta) y cae. Al final abre de
 * nuevo al estado. El guion y sus tiempos están en guion.ts; la familia de marcas, en marcas.tsx.
 * Simulación: antes de iniciar sesión no se muestra el stream real.
 *
 * Ilusión de 3D sin `perspective` ni `rotate3d` (ver escena.ts): la cámara es zoom + centro + giro
 * sobre una proyección afín; el mapa no se recalcula (cada capa plana es un `<g>` con una matriz) y
 * las marcas se proyectan a pantalla con tamaño constante. La inclinación sigue al puntero con
 * resortes (más sutil mientras la cámara se mueve) o una deriva lenta; con movimiento reducido queda
 * el encuadre del resumen. `?t=<s>` congela un instante; `?muestra=nodos` muestra la lámina de marcas.
 */
import { useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { GIRO, RECORRIDO, REPOSO, clamp01, easeIn, elevacion, filas, proyector, salto, trazo, type Camara, type V3, type Vec } from "./escena";
import { CICLO, F, LEAD, SOLICITUDES, T_QUIETO, T_RESUMEN, foco, opacidad, tramo, type Encuadre } from "./guion";
import { CERCA_R, Cabeza, Capital, Cerca, Consulta, Poste, Respuesta, Ruta, Suelo, Traza, geometria, type EstadoSede, type Geo } from "./marcas";
import { Placa } from "./placa";
import { ATRIBUCION, CONTORNO } from "./queretaro";
import { cajaDe, colocar, type Caja, type Rotulo } from "./rotulos";
import { ANCLA, DEMO, SEDES, type Sede, type SedeId } from "./sedes";
import { Etiquetas, rotuloDe } from "./etiquetas";
import { LaminaNodos } from "./lamina";

// ---------------------------------------------------------------- cámara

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
  if (e.tipo === "zona") {
    // las sedes y la cima de cada ruta, para que los arcos del resumen quepan
    const o = ANCLA.sejuve;
    const cimas = DEMO.filter((id) => id !== "sejuve").map((id) => {
      const d = ANCLA[id];
      return { x: (o.x + d.x) / 2, y: (o.y + d.y) / 2, z: elevacion(Math.hypot(d.x - o.x, d.y - o.y)) };
    });
    return encuadrar([...DEMO.map((id) => ({ ...ANCLA[id], z: 0 })), ...cimas], GIRO.cerca, 0.72, 0.44, w, h);
  }
  const o = ANCLA.sejuve;
  const d = ANCLA[e.destino];
  const dist = Math.hypot(d.x - o.x, d.y - o.y);
  const medio = { x: (o.x + d.x) / 2, y: (o.y + d.y) / 2, z: elevacion(dist) };
  const cam = encuadrar([{ ...o, z: 0 }, { ...d, z: 0 }, medio], GIRO.cerca, 0.42, 0.34, w, h, e.sesgo, [o, d]);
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


const suaveIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);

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
  const fase = (tc % 1.4) / 1.4;

  const geos = Object.fromEntries(SEDES.map((s) => [s.id, geometria(P, ANCLA[s.id], s.papel)])) as Record<SedeId, Geo>;

  // durante una consulta solo origen y destino quedan plenos; las demás sedes bajan (y sueltan su rótulo)
  const fo = foco(tc);
  const opSede = Object.fromEntries(
    SEDES.map((s) => {
      // en el resumen, las de presencia se apartan: el aire es para los resultados de las cuatro de la demo
      const resumen = clamp01((tc - (T_RESUMEN - LEAD)) / 0.6);
      const base = s.papel === "presencia" ? 0.7 - 0.45 * resumen : 1;
      const enJuego = s.id === "sejuve" || s.id === fo.destino;
      return [s.id, enJuego ? 1 : base * (1 - 0.8 * fo.k)];
    }),
  ) as Record<SedeId, number>;

  // estado de cada sede según las consultas
  const estado = Object.fromEntries(SEDES.map((s) => [s.id, "reposo"])) as Record<SedeId, EstadoSede>;
  const prog: Partial<Record<SedeId, number>> = {};
  let destello = 0;
  const cercas: { id: SedeId; crece: number; baja: number }[] = [];
  for (const sol of SOLICITUDES) {
    const a = tc - sol.inicio;
    if (a < 0) continue;
    const dest = sol.destino;
    if (a < F.bajada) {
      estado[dest] = "destino";
      estado.sejuve = "origen";
    } else if (sol.bloqueada) estado[dest] = "bloqueo";
    else if (a < F.subida) {
      estado[dest] = "decidiendo";
      prog[dest] = (a - F.bajada) / (F.subida - F.bajada);
    } else estado[dest] = "si";
    if (!sol.bloqueada && a >= F.fin && a < F.fin + 0.6) destello = (a - F.fin) / 0.6;
    if (sol.bloqueada) cercas.push({ id: dest, crece: clamp01((a - F.bajada * 0.7) / (F.bajada * 0.3)), baja: clamp01((a - F.bajada - 1.2) / 0.6) });
  }

  // consultas: trazas en curso, paquetes y rutas ya ocurridas
  const trazas: React.ReactNode[] = [];
  const rutas: React.ReactNode[] = [];
  const paquetes: React.ReactNode[] = [];
  const blandos: Caja[] = [];
  const duros: Caja[] = [];
  for (const sol of SOLICITUDES) {
    const a = tc - sol.inicio;
    const op = opacidad(tc, sol);
    if (a < 0 || op <= 0) continue;
    const bloq = sol.bloqueada;
    const A = geos.sejuve.cabeza;
    const B = geos[sol.destino].cabeza;
    const ida = salto(P, A, B, 1);
    const vuelta = salto(P, B, A, -1);
    const tope = bloq ? Math.min(0.97, Math.max(0.5, 1 - P.u(CERCA_R) / Math.max(1e-6, ida.d))) : 1;
    const cierre = bloq ? F.bajada + 0.8 : F.fin + 0.35;
    const kRuta = clamp01((a - cierre) / 0.4);
    const kAct = 1 - kRuta;
    const sIda = suaveIO(clamp01(a / F.bajada)) * tope;
    const ptsIda = trazo(ida.q, 0, Math.max(0.001, sIda));
    for (const q of ptsIda) blandos.push(cajaDe(q, 3));
    if (kRuta > 0) rutas.push(<g key={sol.id} opacity={kRuta * op}><Ruta puntos={trazo(ida.q, 0, tope)} bloqueada={bloq} /></g>);
    if (kAct > 0) {
      const vuelo = a < F.bajada;
      trazas.push(
        <g key={`i${sol.id}`} opacity={kAct * op}>
          <Traza puntos={ptsIda} tipo="consulta" sombra={vuelo ? trazo(ida.suelo, 0, Math.max(0.001, sIda)) : undefined} />
        </g>,
      );
      if (vuelo) {
        paquetes.push(<Consulta key={`p${sol.id}`} q={ida.q(sIda)} suelo={ida.suelo(sIda)} />);
        duros.push(cajaDe(ida.q(sIda), 12));
      } else if (bloq && a < F.bajada + 0.5) {
        // choca con la cerca y cae al plano
        const x = (a - F.bajada) / 0.5;
        const q0 = ida.q(tope);
        const q1 = ida.suelo(tope);
        const q = { x: q0.x + (q1.x - q0.x) * easeIn(x), y: q0.y + (q1.y - q0.y) * easeIn(x) };
        paquetes.push(<g key={`p${sol.id}`} opacity={1 - x * 0.8}><Consulta q={q} escala={1 - 0.3 * x} /></g>);
      }
      if (!bloq && a >= F.subida) {
        const u = suaveIO(clamp01((a - F.subida) / (F.fin - F.subida)));
        const ptsV = trazo(vuelta.q, 0, Math.max(0.001, u));
        for (const q of ptsV) blandos.push(cajaDe(q, 3));
        trazas.push(
          <g key={`v${sol.id}`} opacity={kAct * op}>
            <Traza puntos={ptsV} tipo="respuesta" sombra={a < F.fin ? trazo(vuelta.suelo, 0, Math.max(0.001, u)) : undefined} />
          </g>,
        );
        if (a < F.fin) {
          paquetes.push(<Respuesta key={`r${sol.id}`} q={vuelta.q(u)} suelo={vuelta.suelo(u)} />);
          duros.push(cajaDe(vuelta.q(u), 12));
        }
      }
    } else for (const q of trazo(ida.q, 0, tope, 16)) blandos.push(cajaDe(q, 2));
  }

  // rótulos
  const enCuadro = (q: Vec) => q.x > 0 && q.x < w && q.y > 0 && q.y < h;
  const actual = [...SOLICITUDES].reverse().find((s) => tc >= s.inicio)?.destino;
  const rotulos: Rotulo[] = [];
  if (verSedes > 0.5) {
    const orden = [...SEDES].sort((a, b) => peso(b, actual) - peso(a, actual));
    for (const s of orden) {
      const g = geos[s.id];
      if (!enCuadro(g.sCabeza) || opSede[s.id] < 0.6) continue;
      rotulos.push(rotuloDe(s, g.sCabeza, g.r, fs, estado[s.id]));
    }
    // las marcas de presencia ceden: un rótulo protagonista puede pasar sobre ellas si no hay otro lugar
    for (const s of SEDES) {
      const g = geos[s.id];
      (s.papel === "presencia" || opSede[s.id] < 0.6 ? blandos : duros).push(cajaDe(g.sCabeza, g.r + 3), cajaDe(g.sBase, 9));
    }
    for (const c of cercas) {
      const g = geos[c.id];
      duros.push({ x0: g.sBase.x - CERCA_R - 2, x1: g.sBase.x + CERCA_R + 2, y0: (c.baja >= 1 ? g.sBase.y - 22 : g.sCabeza.y - 16), y1: g.sBase.y + 14 });
    }
  }
  const colocados = colocar(rotulos, duros, blandos, w, h);

  const centroDemo = DEMO.reduce((a, id) => ({ x: a.x + ANCLA[id].x / DEMO.length, y: a.y + ANCLA[id].y / DEMO.length }), { x: 0, y: 0 });
  const orden = [...SEDES].sort((a, b) => geos[a.id].sBase.y - geos[b.id].sBase.y);

  return (
    <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <Placa P={P} cerca={cerca} w={w} h={h} />
      {pulso > 0 && (
        <g opacity={pulso}>
          <Capital P={P} c={centroDemo} fase={fase} />
        </g>
      )}
      {verSedes > 0 && (
        <g opacity={verSedes}>
          {orden.map((s) => (
            <g key={s.id} opacity={opSede[s.id]}>
              <Suelo P={P} g={geos[s.id]} estado={estado[s.id]} fase={fase} />
            </g>
          ))}
          {rutas}
          {orden.map((s) => (
            <g key={s.id} opacity={opSede[s.id]}>
              <Poste g={geos[s.id]} />
            </g>
          ))}
          {trazas}
          {cercas.map((c) => (
            <Cerca key={c.id} P={P} g={geos[c.id]} crece={c.crece} baja={c.baja} />
          ))}
          {orden.map((s) => (
            <g key={s.id} opacity={opSede[s.id]}>
              <Cabeza g={geos[s.id]} estado={estado[s.id]} prog={prog[s.id]} destello={s.id === "sejuve" ? destello : 0} />
            </g>
          ))}
          {paquetes}
          <Etiquetas rotulos={rotulos} colocados={colocados} />
        </g>
      )}
    </svg>
  );
}

function peso(s: Sede, actual: SedeId | undefined) {
  if (s.papel === "consulta") return 4;
  if (s.id === actual) return 3;
  if (s.papel === "custodio") return 2;
  return 1;
}

// ---------------------------------------------------------------- hooks

function useTamano<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      setSize((s) => (s && s.w === Math.round(r.width) && s.h === Math.round(r.height) ? s : { w: Math.round(r.width), h: Math.round(r.height) }));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    // las fuentes cambian la altura del lockup y del pie: se vuelve a medir cuando llegan
    let vivo = true;
    document.fonts?.ready.then(() => vivo && medir());
    const raf = requestAnimationFrame(medir);
    return () => {
      vivo = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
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


/** `?muestra=nodos` cambia el diorama por la lámina de marcas (revisión) */
function useMuestra() {
  const [m, setM] = useState(false);
  useLayoutEffect(() => {
    setM(new URLSearchParams(window.location.search).get("muestra") === "nodos");
  }, []);
  return m;
}

// ---------------------------------------------------------------- display

export function MapaAcceso({ forzarQuieto = false, className }: { forzarQuieto?: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const instante = useInstante();
  const muestra = useMuestra();
  const congelado = instante ?? (reduce || forzarQuieto || muestra ? T_QUIETO : null);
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
        {size && size.w > 0 && size.h > 0 ? (
          muestra ? (
            <LaminaNodos w={size.w} h={size.h} />
          ) : (
            <Diorama w={size.w} h={size.h} t={t} rx={rx} ry={ry} />
          )
        ) : (
          <Diorama w={1000} h={600} t={T_QUIETO} rx={REPOSO.rx} ry={REPOSO.ry} />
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
