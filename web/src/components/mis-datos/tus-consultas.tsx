"use client";
/** Paso 2: lista simple de quién consultó tus datos, de reciente a antigua. Una frase por fila. */
import { Ban, ChevronRight, Flag, LogOut, ShieldCheck } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { T, cuantas, desenlaceTexto, fechaLegible, frase, fraseTexto, desenlaceLinea } from "@/lib/rastreador/textos";
import type { ConsultaCiudadana } from "@/lib/rastreador/tipos";
import { BOTON_TEXTO, TITULO } from "./estilos";
import { RotuloDemo } from "./rotulo-demo";

/** Fila superior de las pantallas 2 y 3: CURP enmascarada y Salir (y, opcional, Atrás). */
export function BarraSesion({ curpMascara, onSalir, children }: { curpMascara: string; onSalir: () => void; children?: React.ReactNode }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      {children ?? (
        <p className="text-[15px] text-muted-foreground">
          CURP <span className="font-mono tracking-[0.04em] text-foreground">{curpMascara}</span>
        </p>
      )}
      <Button variant="ghost" className={cn(BOTON_TEXTO, "-mr-3")} onClick={onSalir}>
        {T.salir}
        <LogOut className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

export function Desenlace({ c, className }: { c: ConsultaCiudadana; className?: string }) {
  const d = desenlaceTexto(c);
  const bloqueada = c.desenlace === "bloqueada";
  const Icono = bloqueada ? Ban : ShieldCheck;
  return (
    <span className={cn("flex items-start gap-2 text-[15px] leading-snug", className)}>
      <Icono className={cn("mt-0.5 size-4 shrink-0", bloqueada ? "text-blocked" : "text-ok")} aria-hidden="true" />
      <span>
        <span className={cn("font-semibold", bloqueada ? "text-blocked" : "text-ok")}>
          {d.titulo}
          {bloqueada ? ":" : "."}
        </span>{" "}
        <span className="text-muted-foreground">{d.detalle}</span>
      </span>
    </span>
  );
}

interface Props {
  consultas: ConsultaCiudadana[];
  curpMascara: string;
  /** claves de las consultas ya denunciadas en esta visita */
  denunciadas?: ReadonlySet<string>;
  onAbrir: (clave: string) => void;
  onSalir: () => void;
}

const SIN_DENUNCIAS: ReadonlySet<string> = new Set();

export const TusConsultas = forwardRef<HTMLHeadingElement, Props>(function TusConsultas({ consultas, curpMascara, denunciadas = SIN_DENUNCIAS, onAbrir, onSalir }, tituloRef) {
  return (
    <div className="flex flex-col gap-6">
      <BarraSesion curpMascara={curpMascara} onSalir={onSalir} />

      <div className="flex flex-col gap-2">
        <h1 ref={tituloRef} tabIndex={-1} className={TITULO}>
          {T.consultasTitulo}
        </h1>
        {consultas.length > 0 && (
          <p className="text-[17px] text-muted-foreground">{cuantas(consultas.length)}, de la más reciente a la más antigua.</p>
        )}
      </div>

      <RotuloDemo />

      {consultas.length === 0 ? (
        <Empty className="rounded-xl border border-solid border-border bg-card px-6 py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="size-11 rounded-full bg-secondary text-brand dark:text-signal-ink">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle className="text-xl font-semibold">{T.vacioTitulo}</EmptyTitle>
            <EmptyDescription className="text-[17px]">{T.vacioTexto}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <ul role="list" className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {consultas.map((c) => {
              const f = frase(c);
              const bloqueada = c.desenlace === "bloqueada";
              const denunciada = denunciadas.has(c.clave);
              return (
                <li key={c.clave}>
                  <button
                    type="button"
                    onClick={() => onAbrir(c.clave)}
                    aria-label={`${fechaLegible(c.fecha)}. ${fraseTexto(c)} ${desenlaceLinea(c)}${denunciada ? ` ${T.denunciada}` : ""}`}
                    className={cn(
                      "group flex w-full items-center gap-3 px-4 py-4 text-left outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-5",
                      bloqueada && "bg-blocked/[0.045] hover:bg-blocked/[0.08] dark:bg-blocked/[0.07]",
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1.5" aria-hidden="true">
                      <span className="flex items-center gap-2">
                        <time dateTime={c.fecha} className="tabular text-sm text-muted-foreground">
                          {fechaLegible(c.fecha)}
                        </time>
                        {denunciada && (
                          <Badge variant="outline" className="h-6 px-2.5 text-[13px]">
                            <Flag aria-hidden="true" />
                            {T.marcaDenunciada}
                          </Badge>
                        )}
                      </span>
                      <span className="text-[17px] leading-snug text-foreground">
                        <b className="font-semibold">{f.quien}</b> {f.verbo} <b className="font-semibold">{f.aQuien}</b> {f.pregunta}, para{" "}
                        <b className="font-semibold">{f.tramite}</b>
                      </span>
                      <Desenlace c={c} />
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-[15px] text-muted-foreground">{T.pista}</p>
        </>
      )}
    </div>
  );
});
