"use client";
/**
 * Laboratorio del pitch (`/pitch/laboratorio/`): la galería de las 52 opciones de escena por momento
 * y, con `?escena=<id>`, la reproducción de una a pantalla completa. Esc vuelve a la galería.
 * Oscuro por defecto (`?tema=claro` para el proyector que lava los negros).
 */
import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { CATALOGO, opcionPorId } from "../catalogo";
import { escenaPorId } from "../registro";
import { escenaPendiente, Reproductor } from "./reproductor";

function useTemaPitch() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    const q = new URLSearchParams(window.location.search).get("tema");
    html.classList.toggle("dark", q ? q === "oscuro" : true);
    return () => {
      const q2 = new URLSearchParams(window.location.search).get("tema");
      html.classList.toggle("dark", q2 ? q2 === "oscuro" : matchMedia("(prefers-color-scheme: dark)").matches);
    };
  }, []);
}

function conEscena(id: string | null): string {
  const q = new URLSearchParams(window.location.search);
  if (id) q.set("escena", id);
  else q.delete("escena");
  const s = q.toString();
  return `${window.location.pathname}${s ? `?${s}` : ""}`;
}

export function Laboratorio() {
  useTemaPitch();
  const [id, setId] = useState<string | null | undefined>(undefined);
  useLayoutEffect(() => setId(new URLSearchParams(window.location.search).get("escena")), []);
  useLayoutEffect(() => {
    const atras = () => setId(new URLSearchParams(window.location.search).get("escena"));
    window.addEventListener("popstate", atras);
    return () => window.removeEventListener("popstate", atras);
  }, []);

  const elegida = useMemo(() => {
    if (!id) return null;
    const c = opcionPorId(id);
    if (!c) return null;
    const escena = escenaPorId(id) ?? escenaPendiente(id, c.opcion.nombre, c.momento.id, c.opcion.tipo);
    return { escena, hermanos: c.momento.opciones.map((o) => o.id) };
  }, [id]);

  const cambiar = useCallback((otro: string) => {
    history.replaceState(null, "", conEscena(otro));
    setId(otro);
  }, []);
  const salir = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    history.pushState(null, "", conEscena(null));
    setId(null);
  }, []);

  if (id === undefined) return <div className="min-h-dvh bg-background" />;
  if (elegida) return <Reproductor key={elegida.escena.id} escena={elegida.escena} hermanos={elegida.hermanos} alCambiarOpcion={cambiar} alSalir={salir} />;
  return <Galeria noEncontrada={id} />;
}

const TIPO: Record<string, string> = { datos: "datos", ui: "ui", hibrida: "híbrida", mundo: "mundo" };

function Galeria({ noEncontrada }: { noEncontrada: string | null }) {
  const total = CATALOGO.reduce((n, m) => n + m.opciones.length, 0);
  const hechas = CATALOGO.reduce((n, m) => n + m.opciones.filter((o) => escenaPorId(o.id)).length, 0);
  return (
    <main className="min-h-dvh bg-background px-5 py-12 text-foreground sm:px-10 lg:py-20">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b pb-6">
          <h1 className="text-3xl font-semibold tracking-tight">Laboratorio del pitch</h1>
          <p className="font-mono text-sm text-muted-foreground tabular-nums">
            {hechas} de {total} escenas construidas
          </p>
        </header>
        {noEncontrada && (
          <p role="alert" className="mt-6 text-sm text-blocked">
            No hay una opción «{noEncontrada}» en escenas.json.
          </p>
        )}
        <ol className="mt-4">
          {CATALOGO.map((m, i) => (
            <li key={m.id} className="border-b py-8">
              <h2 className="flex items-baseline gap-4">
                <span className="font-mono text-sm text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-xl font-semibold tracking-tight">{m.titulo}</span>
                <span className="font-mono text-sm text-muted-foreground">{m.ventana}</span>
              </h2>
              <ul className="mt-4 space-y-1">
                {m.opciones.map((o) => {
                  const lista = Boolean(escenaPorId(o.id));
                  const fila = (
                    <>
                      <span className="font-mono text-sm text-muted-foreground">{o.id}</span>
                      <span className="min-w-0">
                        <span className={lista ? "font-medium text-foreground" : "font-medium text-foreground/80"}>{o.nombre}</span>
                        {o.recomendada && <span className="ml-2 text-xs text-signal-ink">recomendada</span>}
                        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{o.se_ve}</span>
                      </span>
                      <span className="text-xs text-muted-foreground">{TIPO[o.tipo] ?? o.tipo}</span>
                      <span className={lista ? "text-sm font-medium text-signal-ink" : "text-sm text-muted-foreground/70"}>{lista ? "ver" : "pendiente"}</span>
                    </>
                  );
                  const clase = "grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg px-3 py-3 sm:grid-cols-[6rem_minmax(0,1fr)_4.5rem_5rem] sm:items-baseline";
                  return (
                    <li key={o.id}>
                      {lista ? (
                        <a href={`?escena=${o.id}`} className={`${clase} transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring`}>
                          {fila}
                        </a>
                      ) : (
                        <div className={clase}>{fila}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-muted-foreground">
          En una escena: ←/→ beats, ↑/↓ opciones del mismo momento, Esc vuelve. <span className="font-mono">?t=</span> congela un instante.
        </p>
      </div>
    </main>
  );
}
