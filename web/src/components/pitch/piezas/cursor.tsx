"use client";
/**
 * Cursor fantasma y tecleo: la mano invisible que actúa las pantallas reales.
 *
 * `CursorFantasma` recorre una `ruta` de paradas en el tiempo que da `tiempo(cuadro)` (segundos; p. ej.
 * `c => c.en(1)` para el beat 1, o una suma de beats). Entre paradas se mueve con `ease.inOut`; una
 * parada con `clic` dibuja un anillo y hunde el cursor. Cada parada es un punto del lienzo `{x, y}` o
 * un ancla `{ ancla: "#v-folio" }`: un selector dentro del lienzo, y el cursor apunta a su centro (más
 * `dx`, `dy`). Así el cursor llega al botón REAL aunque cambie su tamaño. Reglas del método: entra
 * desde un borde, nunca tapa lo que señala, ~0.7 s entre acciones (`ACTION_GAP`).
 *
 * `Tecleo` escribe `texto` carácter a carácter (por ref, sin re-render). Para teclear dentro de un
 * componente real, usa `escrito()` con `useDiscreto` y pásalo como su valor (ver consulta-a).
 */
import { useLayoutEffect, useRef } from "react";
import { cn } from "cn";
import { CURVAS, clamp01, mezcla } from "../motor/curvas";
import { useCuadro, useEscena } from "../motor/contexto";
import { useLienzo } from "../lienzo";
import { alCargarFuentes } from "./fuentes";
import type { Cuadro } from "../tipos";

export type Punto = { x: number; y: number } | { ancla: string; dx?: number; dy?: number };
export type Parada = Punto & { t: number; clic?: boolean };

/** cuánto del texto se ve a los `s` segundos de empezar, a `cps` caracteres por segundo */
export function escrito(texto: string, s: number, cps = 16): string {
  if (s <= 0) return "";
  return texto.slice(0, Math.min(texto.length, Math.floor(s * cps)));
}

/** segundos que tarda en escribirse un texto */
export const duracionTecleo = (texto: string, cps = 16) => texto.length / cps;

const ANILLO = 0.5;
const HUNDIDO = 0.16;

export function CursorFantasma({ ruta, tiempo, visible, className }: { ruta: readonly Parada[]; tiempo: (c: Cuadro) => number; visible?: (c: Cuadro) => number; className?: string }) {
  const { aLienzo, raiz } = useLienzo();
  const { beat, cuadro } = useEscena();
  const pintar = useRef<(c: Cuadro) => void>(() => {});
  const cursor = useRef<HTMLDivElement>(null);
  const flecha = useRef<SVGSVGElement>(null);
  const anillo = useRef<HTMLDivElement>(null);
  const puntos = useRef<{ x: number; y: number }[]>(ruta.map((p) => ("x" in p ? { x: p.x, y: p.y } : { x: -200, y: -200 })));

  // las anclas se resuelven al montar, al cambiar de beat y cuando cargan las fuentes
  useLayoutEffect(() => {
    const resolver = () => {
      const r = raiz();
      puntos.current = ruta.map((p) => {
        if ("x" in p) return { x: p.x, y: p.y };
        const el = r?.querySelector(p.ancla);
        const caja = el ? aLienzo(el) : null;
        if (!caja) return puntos.current[0] ?? { x: -200, y: -200 };
        return { x: caja.x + caja.w / 2 + (p.dx ?? 0), y: caja.y + caja.h / 2 + (p.dy ?? 0) };
      });
      // con la escena congelada no hay más cuadros: se repinta aquí con las anclas ya resueltas
      pintar.current(cuadro);
    };
    resolver();
    const baja = alCargarFuentes(resolver);
    const id = requestAnimationFrame(resolver);
    return () => {
      baja();
      cancelAnimationFrame(id);
    };
  }, [ruta, beat, aLienzo, raiz, cuadro]);

  pintar.current = (c: Cuadro) => {
    const el = cursor.current;
    if (!el || ruta.length === 0) return;
    const s = tiempo(c);
    const pts = puntos.current;
    let x = pts[0].x;
    let y = pts[0].y;
    let presion = 1;
    let clicT: number | null = null;
    let clicP = pts[0];
    for (let i = 0; i < ruta.length; i++) {
      if (s >= ruta[i].t) {
        x = pts[i].x;
        y = pts[i].y;
        if (ruta[i].clic) {
          clicT = ruta[i].t;
          clicP = pts[i];
        }
        const sig = ruta[i + 1];
        if (sig && s < sig.t) {
          const k = CURVAS.inOut(clamp01((s - ruta[i].t) / (sig.t - ruta[i].t)));
          x = mezcla(pts[i].x, pts[i + 1].x, k);
          y = mezcla(pts[i].y, pts[i + 1].y, k);
        }
      }
    }
    const aparece = clamp01((s - ruta[0].t) / 0.3) * (visible ? clamp01(visible(c)) : 1);
    if (clicT !== null && s - clicT < HUNDIDO) presion = 0.86;
    el.style.opacity = String(s < ruta[0].t ? 0 : aparece);
    el.style.transform = `translate(${x}px, ${y}px)`;
    if (flecha.current) flecha.current.style.transform = `scale(${presion})`;
    const a = anillo.current;
    if (a) {
      const k = clicT === null ? 1 : clamp01((s - clicT) / ANILLO);
      const on = clicT !== null && k < 1;
      a.style.opacity = on ? String((1 - k) * 0.9) : "0";
      a.style.transform = `translate(${clicP.x - x}px, ${clicP.y - y}px) translate(-50%, -50%) scale(${0.4 + 1.2 * CURVAS.out(k)})`;
    }
  };
  useCuadro((c) => pintar.current(c));

  return (
    <div ref={cursor} aria-hidden="true" className={cn("pointer-events-none absolute top-0 left-0 z-50 opacity-0 will-change-transform", className)}>
      <div ref={anillo} className="absolute top-0 left-0 size-24 rounded-full border-4 border-signal opacity-0" />
      {/* punta de la flecha en (0, 0) */}
      <svg ref={flecha} width="40" height="52" viewBox="0 0 20 26" className="origin-top-left drop-shadow-[0_4px_10px_rgb(0_0_0/0.35)]">
        <path d="M1 1 L1 20 L6 15.5 L9.4 23.6 L12.6 22.2 L9.3 14.4 L15.8 14.4 Z" className="fill-foreground stroke-background" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Tecleo({ texto, tiempo, cps = 16, caret = true, className }: { texto: string; tiempo: (c: Cuadro) => number; cps?: number; caret?: boolean; className?: string }) {
  const txt = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const ultimo = useRef("");
  useCuadro((c) => {
    const s = tiempo(c);
    const v = escrito(texto, s, cps);
    if (txt.current && v !== ultimo.current) {
      ultimo.current = v;
      txt.current.textContent = v;
    }
    if (bar.current) {
      const escribiendo = s > 0 && v.length < texto.length;
      // parpadeo de 1 s ligado al reloj: determinista
      bar.current.style.opacity = !caret || s <= 0 ? "0" : escribiendo || c.t % 1 < 0.55 ? "1" : "0";
    }
  });
  return (
    <span className={cn("whitespace-pre", className)}>
      <span ref={txt} />
      <span ref={bar} className="ml-0.5 inline-block h-[1em] w-[0.08em] translate-y-[0.12em] bg-current opacity-0" aria-hidden="true" />
    </span>
  );
}
