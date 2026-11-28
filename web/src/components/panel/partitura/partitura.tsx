"use client";
/**
 * La partitura: cinco carriles de custodia, el tiempo corre de izquierda a derecha y el borde
 * derecho es "ahora". Cada consulta es una puntada que baja de SEJUVE al carril del dueño del
 * dato, recorre un tramo DENTRO de ese carril y regresa con un sello. El dato no se dibuja
 * viajando porque no viaja: lo único que cruza es la puntada.
 *
 * Para el proyector: trazos de 6 px, sobre y sello de 22 px, nombres de carril de 22–30 px,
 * pocas puntadas a la vez (ventana corta) y una sola etiqueta grande para lo más reciente.
 * El historial que ya estaba al conectar se pinta quieto; solo lo vivo se traza.
 */
import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { reasonLabel } from "@/lib/arco/labels";
import type { HubEvent } from "@/lib/arco/types";
import { ease, spring } from "@/lib/motion";
import { buildScore, findBursts, LANES, tallyByLane, type Burst, type LaneId, type Marker, type Stitch } from "./model";

const LANE_INFO: Record<LaneId, { name: string; role: string; holds: string }> = {
  directorio: { name: "Directorio", role: "llaves y pólizas firmadas", holds: "no está en el camino de las consultas" },
  sejuve: { name: "SEJUVE", role: "pregunta", holds: "recibe solo sí/no firmados" },
  registro_civil: { name: "Registro Civil", role: "custodio", holds: "500 actas de nacimiento" },
  cea: { name: "CEA", role: "custodio", holds: "500 cuentas de agua" },
  finanzas: { name: "Finanzas", role: "custodio", holds: "padrón de predial" },
};

const C = {
  query: "var(--ring)",
  reply: "var(--foreground)",
  blocked: "var(--blocked)",
  muted: "var(--muted-foreground)",
  bg: "var(--background)",
  band: "var(--muted)",
  bandAsk: "var(--secondary)",
  border: "var(--border)",
  signal: "var(--signal)",
  ink: "var(--brand)",
};

export interface PartituraProps {
  events: readonly HubEvent[];
  /** segundos visibles */
  windowS?: number;
  onSelect?: (tx_id: string) => void;
  /** transacciones a resaltar (las demás se atenúan) */
  focus?: string[] | null;
  className?: string;
  /** texto para lectores de pantalla y para la etiqueta del marco */
  label?: string;
  /** muestra los conteos por carril a la derecha del "ahora" */
  tallies?: boolean;
  /** rupturas de cadena detectadas: se marcan en el carril de SEJUVE donde estaba la entrada */
  breaks?: { ts: number; seq: number }[];
}

interface Layout {
  W: number;
  H: number;
  nameW: number;
  tallyW: number;
  plotX0: number;
  nowX: number;
  axisY: number;
  lane: Record<LaneId, { y0: number; y1: number; cy: number }>;
  laneH: number;
  sw: number;
  fs: { name: number; sub: number; tag: number; big: number; axis: number };
  /** pantalla angosta: sin conteos a la derecha ni leyendas dentro del carril */
  narrow: boolean;
}

function computeLayout(W: number, H: number, tallies: boolean): Layout {
  const narrow = W < 640;
  const nameW = narrow ? 104 : Math.round(Math.min(280, Math.max(150, W * 0.15)));
  const tallyW = tallies && !narrow ? Math.round(Math.min(250, Math.max(130, W * 0.14))) : 24;
  const axisH = 34;
  const top = 6;
  const weights: Record<LaneId, number> = { directorio: 0.5, sejuve: 1, registro_civil: 1, cea: 1, finanzas: 1 };
  const total = LANES.reduce((a, l) => a + weights[l], 0);
  const avail = H - axisH - top;
  const unit = avail / total;
  let y = top;
  const lane = {} as Layout["lane"];
  for (const l of LANES) {
    const h = unit * weights[l];
    lane[l] = { y0: y, y1: y + h, cy: y + h / 2 };
    y += h;
  }
  const s = Math.min(1.25, Math.max(0.72, Math.min(W / 1500, H / 640)));
  return {
    W,
    H,
    nameW,
    tallyW,
    plotX0: nameW,
    nowX: W - tallyW - 10,
    axisY: y,
    lane,
    laneH: unit,
    sw: Math.round(6 * s),
    fs: narrow ? { name: 16, sub: 11, tag: 13, big: 28, axis: 11 } : { name: Math.round(26 * s), sub: Math.round(13 * s), tag: Math.round(17 * s), big: Math.round(40 * s), axis: Math.round(13 * s) },
    narrow,
  };
}

function useSize<T extends Element>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r0 = el.getBoundingClientRect();
    if (r0.width > 0 && r0.height > 0) setSize({ w: r0.width, h: r0.height });
    const ro = new ResizeObserver(([e]) => {
      const r = e.contentRect;
      setSize((p) => (p && Math.abs(p.w - r.width) < 1 && Math.abs(p.h - r.height) < 1 ? p : { w: r.width, h: r.height }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, size };
}

/** Rótulos cortos para el proyector (el texto largo vive en la lista y en el detalle). */
const SHORT: Record<string, string> = {
  POLICY_NO_PURPOSE: "Sin fundamento legal",
  RATE_LIMIT: "Límite de consultas",
  FOLIO_SUBJECT_MISMATCH: "Folio de otra persona",
  REPLAY: "Repetición detectada",
};
const shortReason = (r: string | null) => (r && SHORT[r]) || reasonLabel(r);

const fmtTime = (s: number) => new Date(s * 1000).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

export function Partitura({ events, windowS = 60, onSelect, focus, className, label, tallies = true, breaks }: PartituraProps) {
  const { ref, size } = useSize<HTMLDivElement>();
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");

  // --- historial vs. vivo: lo que ya estaba al montar (y lo que llega en el primer instante,
  // que es el historial que el hub reenvía al conectar) se pinta quieto.
  const history = useRef(new WeakSet<HubEvent>());
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSettled(true), 900);
    return () => clearTimeout(t);
  }, []);
  if (!settled) for (const e of events) history.current.add(e);

  // --- reloj: el hub fecha en segundos; se corrige el desfase con el reloj de esta pantalla
  const [skew, setSkew] = useState(0);
  const lastLen = useRef(0);
  useEffect(() => {
    if (!settled || events.length <= lastLen.current) {
      lastLen.current = events.length;
      return;
    }
    const e = events[events.length - 1];
    if (!history.current.has(e)) setSkew(Date.now() / 1000 - e.ts - 0.3);
    lastLen.current = events.length;
  }, [events, settled]);

  // re-filtra lo que sale de la ventana y marca "sin respuesta" aunque no lleguen eventos
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const nowS = Date.now() / 1000 - skew;
  const score = useMemo(() => buildScore(events, nowS), [events, Math.floor(nowS)]); // eslint-disable-line react-hooks/exhaustive-deps

  const L = size ? computeLayout(size.w, size.h, tallies) : null;
  const pps = L ? (L.nowX - L.plotX0) / windowS : 1;

  // --- origen fijo: todo se dibuja en coordenadas absolutas y un solo grupo se desplaza
  const t0 = useRef(Math.floor(Date.now() / 1000));
  const xOf = (ts: number) => (ts + skew - t0.current) * pps;
  const shift = useMotionValue(0);
  useAnimationFrame(() => {
    if (!L || reduce) return;
    shift.set(L.nowX - (Date.now() / 1000 - t0.current) * pps);
  });
  useEffect(() => {
    if (!L || !reduce) return;
    shift.set(L.nowX - (Date.now() / 1000 - t0.current) * pps);
  }, [L, reduce, pps, tick, shift]);

  const visibleFrom = nowS - windowS - 4;
  const visible = score.stitches.filter((s) => s.ts >= visibleFrom);
  const { bursts, loose } = useMemo(() => findBursts(visible, Math.max(0.9, windowS / 90)), [visible.length, windowS, events]); // eslint-disable-line react-hooks/exhaustive-deps
  const markers = score.markers.filter((m) => m.ts >= visibleFrom);
  const tally = useMemo(() => tallyByLane(score.stitches), [score.stitches]);

  const [hover, setHover] = useState<string | null>(null);
  const focusSet = focus?.length ? new Set(focus) : null;
  const dimmed = (s: Stitch) => (hover ? s.op !== hover : focusSet ? !focusSet.has(s.tx_id) : false);

  // la etiqueta grande solo para la puntada viva más reciente
  const newest = [...loose].filter((s) => !history.current.has(s.tx.events[0]) && nowS - s.ts < 9).sort((a, b) => b.ts - a.ts)[0];

  const tickS = windowS <= 45 ? 5 : windowS <= 90 ? 10 : windowS <= 240 ? 30 : 120;
  const ticks: number[] = [];
  for (let t = Math.ceil((nowS - windowS - 10) / tickS) * tickS; t <= nowS + tickS; t += tickS) ticks.push(t);

  const blockedTotal = score.stitches.filter((s) => s.state === "bloqueada" || s.state === "detenida").length;
  const aria =
    label ??
    `Partitura de custodia: ${tally.sejuve.firmadas} respuestas firmadas recibidas por SEJUVE, ${blockedTotal} consultas bloqueadas, ningún registro salió del carril de su dependencia.`;

  return (
    <div ref={ref} className={className} style={{ position: "relative" }}>
      {L && (
        <svg width={L.W} height={L.H} viewBox={`0 0 ${L.W} ${L.H}`} role="img" aria-label={aria} className="block select-none">
          <defs>
            <clipPath id={`clip-${uid}`}>
              <rect x={L.plotX0} y={0} width={L.nowX - L.plotX0 + 4} height={L.axisY + 30} />
            </clipPath>
            <linearGradient id={`fade-${uid}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="white" stopOpacity="0" />
              <stop offset={Math.min(0.2, 90 / (L.nowX - L.plotX0))} stopColor="white" stopOpacity="1" />
              <stop offset="1" stopColor="white" stopOpacity="1" />
            </linearGradient>
            <mask id={`mask-${uid}`} maskUnits="userSpaceOnUse" x={L.plotX0} y={0} width={L.nowX - L.plotX0 + 4} height={L.H}>
              <rect x={L.plotX0} y={0} width={L.nowX - L.plotX0 + 4} height={L.H} fill={`url(#fade-${uid})`} />
            </mask>
          </defs>

          {/* carriles: banda de custodia + nombre fijo */}
          {LANES.map((l) => {
            const g = L.lane[l];
            const info = LANE_INFO[l];
            const isDir = l === "directorio";
            const ask = l === "sejuve";
            return (
              <g key={l}>
                <rect x={0} y={g.y0 + 2} width={L.W} height={g.y1 - g.y0 - 4} fill={isDir ? "transparent" : ask ? C.bandAsk : C.band} opacity={ask ? 0.85 : 0.7} />
                <rect x={0} y={g.y0 + 2} width={5} height={g.y1 - g.y0 - 4} fill={ask ? C.query : isDir ? C.border : C.reply} />
                {isDir ? (
                  <line x1={L.plotX0} x2={L.nowX} y1={g.cy} y2={g.cy} stroke={C.muted} strokeWidth={2} strokeDasharray="2 8" strokeLinecap="round" opacity={0.7} />
                ) : (
                  <line x1={L.plotX0} x2={L.nowX} y1={g.cy} y2={g.cy} stroke={C.muted} strokeWidth={ask ? 1.5 : 2} opacity={0.35} />
                )}
                <text x={20} y={isDir ? g.cy + L.fs.sub * 0.35 : g.cy - L.fs.sub * 0.25} fontSize={isDir ? L.fs.sub + 2 : L.fs.name} fontWeight={isDir ? 500 : 650} fill={isDir ? C.muted : C.reply} style={{ letterSpacing: "-0.01em" }}>
                  {info.name}
                </text>
                {!isDir && (
                  <text x={20} y={g.cy + L.fs.sub * 1.25} fontSize={L.fs.sub} fill={C.muted} className="font-mono">
                    {info.role}
                  </text>
                )}
                {!isDir && l !== "sejuve" && !L.narrow && (
                  <text x={L.plotX0 + 14} y={g.y1 - 10} fontSize={L.fs.sub + 1} fill={C.muted} className="font-mono" stroke={C.band} strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">
                    {info.holds} · se quedan en este carril
                  </text>
                )}
                {isDir && !L.narrow && (
                  <text x={L.plotX0 + 14} y={g.cy - 8} fontSize={L.fs.sub} fill={C.muted} className="font-mono">
                    {info.role} · {info.holds}
                  </text>
                )}
              </g>
            );
          })}

          {/* línea de "ahora" */}
          <line x1={L.nowX} x2={L.nowX} y1={L.lane.sejuve.y0} y2={L.axisY + 4} stroke={C.reply} strokeWidth={2} />
          <text x={L.nowX} y={L.axisY + 24} fontSize={L.fs.axis} textAnchor="end" fill={C.reply} className="font-mono" fontWeight={600}>
            ahora
          </text>

          {/* lo que corre con el tiempo */}
          <g clipPath={`url(#clip-${uid})`}>
            <g mask={`url(#mask-${uid})`}>
              <motion.g style={{ x: shift }}>
                {ticks.map((t) => {
                  const x = xOf(t);
                  return (
                    <g key={t}>
                      <line x1={x} x2={x} y1={L.lane.sejuve.y0} y2={L.axisY} stroke={C.border} strokeWidth={1} />
                      {Math.abs((t - nowS) * pps) > 70 && (
                        <text x={x} y={L.axisY + 24} fontSize={L.fs.axis} textAnchor="middle" fill={C.muted} className="font-mono tabular">
                          {fmtTime(t - skew)}
                        </text>
                      )}
                    </g>
                  );
                })}
                {markers.map((m) => (
                  <MarkerMark key={m.key} m={m} x={xOf(m.ts)} L={L} />
                ))}
                {breaks?.map((b) => (
                  <BreakMark key={`b${b.seq}`} x={xOf(b.ts) + 10} L={L} seq={b.seq} />
                ))}
                {bursts.map((b) => (
                  <BurstBand key={b.key} b={b} x0={xOf(b.from)} x1={xOf(b.to)} L={L} />
                ))}
                {loose.map((s) => (
                  <StitchMark
                    key={s.tx_id}
                    s={s}
                    x={xOf(s.ts)}
                    L={L}
                    live={!history.current.has(s.tx.events[0])}
                    reduce={Boolean(reduce)}
                    dim={dimmed(s)}
                    labelled={newest?.tx_id === s.tx_id}
                    onEnter={() => setHover(s.op)}
                    onLeave={() => setHover(null)}
                    onClick={onSelect ? () => onSelect(s.tx_id) : undefined}
                  />
                ))}
              </motion.g>
            </g>
          </g>

          {/* conteos por carril, a la derecha del ahora */}
          {tallies &&
            !L.narrow &&
            LANES.map((l) => {
              const g = L.lane[l];
              const x = L.nowX + 22;
              const t = tally[l];
              if (l === "directorio")
                return (
                  <text key={l} x={x} y={g.cy + 5} fontSize={L.fs.sub} fill={C.muted} className="font-mono">
                    v1 · 2 de 3 firmas
                  </text>
                );
              if (l === "sejuve")
                return (
                  <g key={l}>
                    <text x={x} y={g.cy + L.fs.big * 0.12} fontSize={L.fs.big} fontWeight={650} fill={C.reply} className="tabular">
                      {t.firmadas}
                    </text>
                    <text x={x} y={g.cy + L.fs.big * 0.12 + L.fs.sub * 1.5} fontSize={L.fs.sub} fill={C.muted}>
                      sí/no firmados · 0 datos
                    </text>
                  </g>
                );
              return (
                <g key={l}>
                  <text x={x} y={g.cy + L.fs.big * 0.12} fontSize={L.fs.big} fontWeight={650} fill={C.reply} className="tabular">
                    0
                  </text>
                  <text x={x + L.fs.big * 0.72} y={g.cy + L.fs.big * 0.12} fontSize={L.fs.sub + 1} fontWeight={600} fill={C.reply}>
                    registros salieron
                  </text>
                  <text x={x} y={g.cy + L.fs.big * 0.12 + L.fs.sub * 1.5} fontSize={L.fs.sub} fill={C.muted} className="tabular">
                    {t.firmadas} respondidas{t.bloqueadas ? ` · ${t.bloqueadas} bloqueada${t.bloqueadas > 1 ? "s" : ""}` : ""}
                  </text>
                </g>
              );
            })}
          {tallies && !L.narrow && <line x1={L.nowX + 10} x2={L.nowX + 10} y1={L.lane.sejuve.y0 + 6} y2={L.axisY - 6} stroke={C.border} strokeWidth={1} />}
        </svg>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- piezas

function Envelope({ cx, cy, w, stroke, filled }: { cx: number; cy: number; w: number; stroke: string; filled: boolean }) {
  const h = w * 0.68;
  return (
    <g>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={2} fill={filled ? stroke : C.bg} stroke={stroke} strokeWidth={2.5} />
      <polyline points={`${cx - w / 2 + 2},${cy - h / 2 + 2} ${cx},${cy + 1} ${cx + w / 2 - 2},${cy - h / 2 + 2}`} fill="none" stroke={filled ? C.bg : stroke} strokeWidth={2} strokeLinejoin="round" />
    </g>
  );
}

function Seal({ cx, cy, r, hollow }: { cx: number; cy: number; r: number; hollow: boolean }) {
  return hollow ? (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={C.bg} stroke={C.blocked} strokeWidth={3} />
      <circle cx={cx} cy={cy} r={r * 0.45} fill="none" stroke={C.blocked} strokeWidth={2} />
    </g>
  ) : (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={C.reply} />
      <circle cx={cx} cy={cy} r={r * 0.62} fill="none" stroke={C.bg} strokeWidth={2} />
    </g>
  );
}

function Tag({ x, y, text, fs, tone }: { x: number; y: number; text: string; fs: number; tone: "signal" | "blocked" | "reply" | "muted" }) {
  const w = text.length * fs * 0.56 + 18;
  const h = fs + 12;
  const fill = tone === "signal" ? C.signal : tone === "blocked" ? C.blocked : tone === "reply" ? C.reply : C.muted;
  const ink = tone === "signal" ? C.ink : C.bg;
  return (
    <g>
      <rect x={x - w} y={y - h / 2} width={w} height={h} rx={4} fill={fill} />
      <text x={x - w / 2} y={y + fs * 0.36} fontSize={fs} fontWeight={650} fill={ink} textAnchor="middle">
        {text}
      </text>
    </g>
  );
}

function StitchMark({
  s,
  x,
  L,
  live,
  reduce,
  dim,
  labelled,
  onEnter,
  onLeave,
  onClick,
}: {
  s: Stitch;
  x: number;
  L: Layout;
  live: boolean;
  reduce: boolean;
  dim: boolean;
  labelled: boolean;
  onEnter: () => void;
  onLeave: () => void;
  onClick?: () => void;
}) {
  const g = 16 + L.sw; // ancho del tramo dentro del carril del custodio
  const xu = x - s.slot * (g + L.sw * 3.2);
  const xd = xu - g;
  const yS = L.lane.sejuve.cy;
  const yC = L.lane[s.lane].cy;
  const anim = live && !reduce;
  // entre el carril de SEJUVE y el del destino, el hilo pasa "por detrás" de los demás carriles
  const s1 = L.lane.sejuve.y1;
  const t0 = L.lane[s.lane].y0;
  const crosses = t0 - s1 > 12;
  const leg = (x: number, a: number, b: number) => (crosses ? `M${x} ${a} L${x} ${s1} M${x} ${t0} L${x} ${b}` : `M${x} ${a} L${x} ${b}`);
  const legT = { duration: 0.55, ease: ease.out };
  const draw = (delay: number) => (anim ? { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { ...legT, delay } } : {});
  const pop = (delay: number) => (anim ? { initial: { scale: 0.3, opacity: 0 }, animate: { scale: 1, opacity: 1 }, transition: { ...spring.snappy, delay } } : {});
  const env = 22;
  const recent = live;

  if (s.state === "detenida") {
    const yStop = L.lane.sejuve.y1 - 8;
    return (
      <g opacity={dim ? 0.22 : 1} onPointerEnter={onEnter} onPointerLeave={onLeave} onClick={onClick} style={{ cursor: onClick ? "pointer" : undefined }}>
        <motion.path d={`M${xd} ${yS} L${xd} ${yStop - 6}`} stroke={C.query} strokeWidth={L.sw} strokeLinecap="round" fill="none" {...draw(0)} />
        <motion.rect x={xd - 18} y={yStop - 5} width={36} height={8} rx={1} fill={C.blocked} {...pop(0.45)} style={{ transformOrigin: `${xd}px ${yStop}px` }} />
        {labelled && <Tag x={xd - 26} y={yStop - 18} text={`Detenido en SEJUVE · ${shortReason(s.reason)}`} fs={L.fs.tag} tone="blocked" />}
      </g>
    );
  }

  const blocked = s.state === "bloqueada";
  const unanswered = s.state === "sin_respuesta";
  return (
    <g opacity={dim ? 0.22 : 1} onPointerEnter={onEnter} onPointerLeave={onLeave} onClick={onClick} style={{ cursor: onClick ? "pointer" : undefined }}>
      {/* zona de toque generosa */}
      <rect x={xd - 14} y={yS - 14} width={g + 28} height={yC - yS + 28} fill="transparent" />
      {crosses && <path d={`M${xd} ${s1} L${xd} ${t0}`} stroke={unanswered ? C.muted : C.query} strokeWidth={1.5} strokeDasharray="2 5" opacity={0.7} />}
      {crosses && (s.returned || blocked) && <path d={`M${xu} ${s1} L${xu} ${t0}`} stroke={blocked ? C.blocked : C.reply} strokeWidth={1.5} strokeDasharray="2 5" opacity={0.7} />}
      {/* baja: la pregunta sellada */}
      <motion.path
        d={leg(xd, yS, yC)}
        stroke={unanswered ? C.muted : C.query}
        strokeWidth={L.sw}
        strokeLinecap="round"
        strokeDasharray={unanswered ? "6 9" : undefined}
        fill="none"
        {...draw(0)}
      />
      {/* dentro del carril del custodio: ahí se evalúa, ahí se queda el dato */}
      {s.evaluated && !blocked && (
        <motion.path d={`M${xd} ${yC} L${xu} ${yC}`} stroke={C.query} strokeWidth={L.sw} strokeLinecap="round" fill="none" {...draw(0.5)} />
      )}
      {blocked && (
        <motion.rect x={xd - 20} y={yC - 5} width={40} height={10} rx={1} fill={C.blocked} {...pop(0.5)} style={{ transformOrigin: `${xd}px ${yC}px` }} />
      )}
      {/* sube: la respuesta firmada (idéntica para sí y para no) */}
      {(s.returned || blocked) && (
        <motion.path
          d={crosses ? `M${xu} ${blocked ? yC - 8 : yC} L${xu} ${t0} M${xu} ${s1} L${xu} ${yS}` : `M${xu} ${blocked ? yC - 8 : yC} L${xu} ${yS}`}
          stroke={blocked ? C.blocked : C.reply}
          strokeWidth={blocked ? L.sw - 2 : L.sw}
          strokeLinecap="round"
          strokeDasharray={blocked ? "3 8" : undefined}
          fill="none"
          {...draw(0.75)}
        />
      )}
      {/* sobre en la punta mientras viaja; se queda hasta que llega la respuesta */}
      {(recent || s.state === "enviada" || unanswered) && (
        <motion.g
          initial={anim ? { y: yS - yC + env * 0.4 } : false}
          animate={{ y: 0 }}
          transition={{ duration: 0.55, ease: ease.out }}
        >
          <Envelope cx={xd} cy={yC - env * 0.75} w={env} stroke={unanswered ? C.muted : C.query} filled={!unanswered} />
        </motion.g>
      )}
      {(s.returned || blocked) && (
        <motion.g {...pop(1.2)} style={{ transformOrigin: `${xu}px ${yS}px` }}>
          <Seal cx={xu} cy={yS} r={recent ? 11 : 8} hollow={blocked} />
        </motion.g>
      )}
      {s.attack && <Tag x={xd - 10} y={yS - L.laneH * 0.3} text="Intento" fs={L.fs.tag - 2} tone="signal" />}
      {labelled && (
        <motion.g initial={anim ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ delay: anim ? 0.9 : 0 }}>
          <Tag
            x={xd - 14}
            y={yC + L.laneH * 0.24}
            text={blocked ? `Bloqueado · ${shortReason(s.reason)}` : unanswered ? "Sin respuesta" : s.state === "enviada" ? "Pregunta sellada" : "Respuesta firmada"}
            fs={L.fs.tag}
            tone={blocked ? "blocked" : unanswered ? "muted" : "reply"}
          />
        </motion.g>
      )}
    </g>
  );
}

function BurstBand({ b, x0, x1, L }: { b: Burst; x0: number; x1: number; L: Layout }) {
  const yS = L.lane.sejuve.cy;
  const local = b.lane === "sejuve";
  const yC = local ? L.lane.sejuve.y1 - 8 : L.lane[b.lane].cy;
  const left = x0 - 22;
  const w = Math.max(24, x1 - x0 + 22);
  return (
    <g>
      <rect x={left} y={yS} width={w} height={yC - yS} fill={C.query} opacity={0.18} />
      {b.stitches.map((s, i) => {
        const x = x0 + ((x1 - x0) * i) / Math.max(1, b.stitches.length - 1) - 11;
        const bad = s.state === "bloqueada" || s.state === "detenida";
        return <line key={s.tx_id} x1={x} x2={x} y1={yS} y2={yC} stroke={bad ? C.blocked : C.query} strokeWidth={2} opacity={0.9} />;
      })}
      <rect x={left} y={yC - 4} width={w} height={8} fill={b.blocked ? C.blocked : C.query} />
      <Tag x={left - 8} y={yS + (yC - yS) / 2} text={`Ráfaga ×${b.count}${b.blocked ? ` · ${b.blocked} detenidas` : ""}`} fs={L.fs.tag} tone={b.blocked ? "blocked" : "reply"} />
    </g>
  );
}

/** Eslabón partido en el carril de SEJUVE: ahí faltaba la entrada borrada. */
function BreakMark({ x, L, seq }: { x: number; L: Layout; seq: number }) {
  const y = L.lane.sejuve.y1 - L.laneH * 0.22;
  const w = 22;
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <rect x={x - w - 3} y={y - 9} width={w} height={18} rx={5} fill={C.blocked} transform={`rotate(-12 ${x - 3} ${y})`} />
      <rect x={x + 3} y={y - 9} width={w} height={18} rx={5} fill={C.blocked} transform={`rotate(12 ${x + 3} ${y})`} />
      <text x={x + w + 12} y={y + 6} fontSize={L.fs.tag} fontWeight={700} fill={C.blocked}>
        seq {seq} borrada
      </text>
    </motion.g>
  );
}

function MarkerMark({ m, x, L }: { m: Marker; x: number; L: Layout }) {
  const g = L.lane[m.lane];
  if (m.kind === "verify") return null;
  const s = 9;
  return (
    <g>
      <path d={`M${x} ${g.cy - s} L${x + s} ${g.cy} L${x} ${g.cy + s} L${x - s} ${g.cy} Z`} fill={C.blocked} />
      <text x={x + s + 6} y={g.cy + 5} fontSize={L.fs.sub} fill={C.blocked} className="font-mono" fontWeight={600}>
        {m.reason}
      </text>
    </g>
  );
}
