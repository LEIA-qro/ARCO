"use client";
/**
 * Reproduce una escena a pantalla completa sobre el lienzo.
 *
 * Teclas: → · espacio · AvPág · Enter · clic = siguiente beat; ← · RePág · Retroceso = beat anterior;
 * ↑ / ↓ = otra opción del mismo momento; A = automático; F = pantalla completa; Esc = a la galería.
 * El indicador (id y beat) sale con cada tecla y se oculta solo; con `?t=` empieza oculto (capturas).
 * La posición se guarda en el hash (`#gancho-a-3`): al recargar vuelve a ese beat.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { EscenaViva } from "../motor/contexto";
import { leerParametros } from "../motor/parametros";
import type { Reloj } from "../motor/reloj";
import { Lienzo, ZONA } from "../lienzo";
import type { Escena } from "../tipos";

const AVANZA = new Set(["ArrowRight", " ", "PageDown", "Enter"]);
const RETROCEDE = new Set(["ArrowLeft", "PageUp", "Backspace"]);

export interface PropsReproductor {
  escena: Escena;
  /** ids del mismo momento, en orden (para ↑/↓) */
  hermanos: readonly string[];
  alCambiarOpcion: (id: string) => void;
  alSalir: () => void;
}

function beatDelHash(id: string): number | null {
  const m = window.location.hash.match(/^#(.+)-(\d+)$/);
  return m && m[1] === id ? Number(m[2]) : null;
}

export function Reproductor({ escena, hermanos, alCambiarOpcion, alSalir }: PropsReproductor) {
  const parametros = useMemo(() => {
    const p = leerParametros(window.location.search);
    const h = p.beat === null && p.t === null ? beatDelHash(escena.id) : null;
    return h === null ? p : { ...p, beat: h };
  }, [escena.id]);
  const reloj = useRef<Reloj | null>(null);
  const [beat, setBeat] = useState(0);
  const [indicador, setIndicador] = useState(parametros.t === null);
  const [cursor, setCursor] = useState(true);
  const [auto, setAuto] = useState(parametros.auto);
  const ocultar = useRef<ReturnType<typeof setTimeout> | null>(null);
  const ocultarCursor = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = useCallback(() => {
    setIndicador(true);
    if (ocultar.current) clearTimeout(ocultar.current);
    ocultar.current = setTimeout(() => setIndicador(false), 2000);
  }, []);

  useEffect(() => {
    if (parametros.t === null) mostrar();
    return () => {
      if (ocultar.current) clearTimeout(ocultar.current);
      if (ocultarCursor.current) clearTimeout(ocultarCursor.current);
    };
  }, [mostrar, parametros.t]);

  const alCambiarBeat = useCallback(
    (b: number) => {
      setBeat(b);
      if (parametros.t === null) {
        try {
          history.replaceState(null, "", `${window.location.pathname}${window.location.search}#${escena.id}-${b}`);
        } catch {
          /* sin history: no pasa nada */
        }
      }
    },
    [escena.id, parametros.t],
  );

  useEffect(() => {
    const otra = (d: number) => {
      const i = hermanos.indexOf(escena.id);
      if (i < 0 || hermanos.length < 2) return;
      alCambiarOpcion(hermanos[(i + d + hermanos.length) % hermanos.length]);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const r = reloj.current;
      if (!r) return;
      if (AVANZA.has(e.key)) r.avanzar();
      else if (RETROCEDE.has(e.key)) r.retroceder();
      else if (e.key === "ArrowUp") otra(-1);
      else if (e.key === "ArrowDown") otra(1);
      else if (e.key === "Escape") alSalir();
      else if (e.key === "a" || e.key === "A") setAuto(r.alternarAuto());
      else if (e.key === "f" || e.key === "F") {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        else void document.documentElement.requestFullscreen().catch(() => {});
      } else if (e.key === "Home") r.ir(0);
      else if (e.key === "End") r.ir(r.n - 1);
      else return;
      e.preventDefault();
      mostrar();
    };
    const mover = () => {
      setCursor(true);
      if (ocultarCursor.current) clearTimeout(ocultarCursor.current);
      ocultarCursor.current = setTimeout(() => setCursor(false), 2200);
    };
    window.addEventListener("keydown", tecla);
    window.addEventListener("pointermove", mover, { passive: true });
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("pointermove", mover);
    };
  }, [escena.id, hermanos, alCambiarOpcion, alSalir, mostrar]);

  const n = escena.beats.length;
  return (
    <div
      className={cn("fixed inset-0", !cursor && "cursor-none")}
      onClick={() => {
        reloj.current?.avanzar();
        mostrar();
      }}
    >
      <Lienzo zonas={parametros.zonas}>
        <EscenaViva key={escena.id} escena={escena} parametros={parametros} alCambiarBeat={alCambiarBeat} alListo={(r) => (reloj.current = r)} />
      </Lienzo>
      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none fixed top-3 left-3 z-50 flex items-center gap-3 rounded-md bg-black/70 px-3 py-1.5 font-mono text-[13px] text-white/85 transition-opacity duration-300",
          indicador ? "opacity-100" : "opacity-0",
        )}
      >
        <span>{escena.id}</span>
        <span className="text-white/50">beat</span>
        <span className="tabular-nums">
          {beat}/{n - 1}
        </span>
        {auto && <span className="text-white/60">auto</span>}
        {parametros.t !== null && <span className="text-white/60">t={parametros.t}</span>}
        {hermanos.length > 1 && <span className="text-white/40">↑↓ opción · ←→ beat · Esc</span>}
      </div>
    </div>
  );
}

/** Lo que se ve de una opción que todavía no tiene escena: su id y su nombre, nada más. */
export function escenaPendiente(id: string, nombre: string, momento: Escena["momento"], tipo: Escena["tipo"]): Escena {
  function Pendiente() {
    return (
      <div className="absolute inset-0 grid place-items-center bg-background">
        <div className="text-center" style={{ maxWidth: ZONA.ancho - 2 * ZONA.margen }}>
          <p className="font-mono text-[32px] text-muted-foreground">{id} · pendiente</p>
          <p className="mt-6 text-[72px] font-semibold tracking-tight">{nombre}</p>
        </div>
      </div>
    );
  }
  return { id, momento, nombre, tipo, beats: [{ dur: 0.4 }], Componente: Pendiente };
}
