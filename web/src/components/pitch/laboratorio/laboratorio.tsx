"use client";
/**
 * Laboratorio del pitch (`/pitch/laboratorio/`): la galería de las opciones de escena por momento (las
 * descartadas quedan en «Archivo», ver `../archivo.ts`)
 * y, con `?escena=<id>`, la reproducción de una a pantalla completa. Esc vuelve a la galería.
 * Oscuro por defecto (`?tema=claro` para el proyector que lava los negros).
 */
import { useCallback, useLayoutEffect, useMemo, useState } from "react";
import { ARCHIVADAS, ELEGIDAS, archivada } from "../archivo";
import { CATALOGO, opcionPorId, type OpcionCatalogo } from "../catalogo";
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
    // ↑/↓ recorre solo las opciones del mismo grupo: vigentes con vigentes, archivo con archivo
    const grupo = archivada(id);
    return { escena, hermanos: c.momento.opciones.filter((o) => archivada(o.id) === grupo).map((o) => o.id) };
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
  const vigentes = CATALOGO.flatMap((m) => m.opciones).filter((o) => !archivada(o.id));
  const total = vigentes.length;
  const hechas = vigentes.filter((o) => escenaPorId(o.id)).length;
  const archivo = CATALOGO.map((m) => ({ m, opciones: m.opciones.filter((o) => archivada(o.id)) })).filter((g) => g.opciones.length > 0);
  return (
    <main className="min-h-dvh bg-background px-5 py-12 text-foreground sm:px-10 lg:py-20">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 border-b pb-6">
          <h1 className="text-3xl font-semibold tracking-tight">Laboratorio del pitch</h1>
          <p className="font-mono text-sm text-muted-foreground tabular-nums">
            {hechas} de {total} escenas construidas · {ARCHIVADAS.size} en archivo
          </p>
        </header>
        {noEncontrada && (
          <p role="alert" className="mt-6 text-sm text-blocked">
            No hay una opción «{noEncontrada}» en escenas.json.
          </p>
        )}
        <ol className="mt-4">
          {/* un momento sin opciones vigentes (todas en archivo) no se pinta: ya no es parte del pitch */}
          {CATALOGO.filter((m) => m.opciones.some((o) => !archivada(o.id))).map((m, i) => (
            <li key={m.id} className="border-b py-8">
              <h2 className="flex items-baseline gap-4">
                <span className="font-mono text-sm text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-xl font-semibold tracking-tight">{m.titulo}</span>
                <span className="font-mono text-sm text-muted-foreground">{m.ventana}</span>
              </h2>
              <ul className="mt-4 space-y-1">
                {m.opciones.filter((o) => !archivada(o.id)).map((o) => (
                  <Fila key={o.id} o={o} />
                ))}
              </ul>
            </li>
          ))}
        </ol>
        {archivo.length > 0 && (
          <details className="border-b py-8">
            <summary className="cursor-pointer text-xl font-semibold tracking-tight text-muted-foreground hover:text-foreground">
              Archivo <span className="ml-2 font-mono text-sm tabular-nums">{ARCHIVADAS.size}</span>
            </summary>
            <p className="mt-2 text-sm text-muted-foreground">Opciones que ya no compiten. Siguen construidas y se pueden abrir.</p>
            {archivo.map(({ m, opciones }) => (
              <section key={m.id} className="mt-6">
                <h3 className="text-sm font-medium text-muted-foreground">{m.titulo}</h3>
                <ul className="mt-2 space-y-1">
                  {opciones.map((o) => (
                    <Fila key={o.id} o={o} />
                  ))}
                </ul>
              </section>
            ))}
          </details>
        )}
        <p className="mt-8 text-sm text-muted-foreground">
          En una escena: ←/→ beats, ↑/↓ opciones del mismo momento, Esc vuelve. <span className="font-mono">?t=</span> congela un instante.
        </p>
      </div>
    </main>
  );
}

function Fila({ o }: { o: OpcionCatalogo }) {
  const lista = Boolean(escenaPorId(o.id));
  const elegida = ELEGIDAS.has(o.id);
  const fila = (
    <>
      <span className="font-mono text-sm text-muted-foreground">{o.id}</span>
      <span className="min-w-0">
        <span className={lista ? "font-medium text-foreground" : "font-medium text-foreground/80"}>{o.nombre}</span>
        {elegida ? <span className="ml-2 text-xs font-medium text-ok">elegida</span> : o.recomendada && !archivada(o.id) && <span className="ml-2 text-xs text-signal-ink">recomendada</span>}
        <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">{o.se_ve}</span>
      </span>
      <span className="text-xs text-muted-foreground">{TIPO[o.tipo] ?? o.tipo}</span>
      <span className={lista ? "text-sm font-medium text-signal-ink" : "text-sm text-muted-foreground/70"}>{lista ? "ver" : "pendiente"}</span>
    </>
  );
  const clase = "grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 rounded-lg px-3 py-3 sm:grid-cols-[6rem_minmax(0,1fr)_4.5rem_5rem] sm:items-baseline";
  return (
    <li>
      {lista ? (
        <a href={`?escena=${o.id}`} className={`${clase} transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring`}>
          {fila}
        </a>
      ) : (
        <div className={clase}>{fila}</div>
      )}
    </li>
  );
}
