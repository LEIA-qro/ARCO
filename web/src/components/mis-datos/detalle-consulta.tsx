"use client";
/** Paso 3: una consulta completa, en pantalla propia, y debajo qué puede hacer la persona (denunciarla, entre otras). */
import { ChevronLeft } from "lucide-react";
import { forwardRef } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { contactoDe } from "@/lib/rastreador/contactos";
import { nodeLabel } from "@/lib/arco/labels";
import { T, fechaLegible, frase } from "@/lib/rastreador/textos";
import type { AcuseDenuncia } from "@/lib/rastreador/denuncia";
import type { ConsultaCiudadana } from "@/lib/rastreador/tipos";
import { BOTON_TEXTO, TITULO } from "./estilos";
import { QuePuedoHacer } from "./que-puedo-hacer";
import { BarraSesion, Desenlace } from "./tus-consultas";

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:grid sm:grid-cols-[10rem_1fr] sm:gap-4">
      <dt className="text-sm text-muted-foreground sm:pt-0.5">{etiqueta}</dt>
      <dd className="text-[17px] leading-snug text-foreground">{children}</dd>
    </div>
  );
}

interface Props {
  consulta: ConsultaCiudadana;
  curpMascara: string;
  acuse: AcuseDenuncia | null;
  /** hay una denuncia a medias de esta consulta: "No reconozco" se abre (también si se bloqueó) */
  conBorrador: boolean;
  onAtras: () => void;
  onSalir: () => void;
  onDenunciar: () => void;
  onVerAcuse: () => void;
}

export const DetalleConsulta = forwardRef<HTMLHeadingElement, Props>(function DetalleConsulta({ consulta: c, curpMascara, acuse, conBorrador, onAtras, onSalir, onDenunciar, onVerAcuse }, tituloRef) {
  const f = frase(c);
  const pregunta = c.pregunta.charAt(0).toUpperCase() + c.pregunta.slice(1);
  return (
    <div className="flex flex-col gap-6">
      <BarraSesion curpMascara={curpMascara} onSalir={onSalir}>
        <Button variant="ghost" className={cn(BOTON_TEXTO, "-ml-3")} onClick={onAtras}>
          <ChevronLeft className="size-5" aria-hidden="true" />
          {T.atras}
        </Button>
      </BarraSesion>

      <h1 ref={tituloRef} tabIndex={-1} className={TITULO}>
        {f.quien} {f.verbo} {f.aQuien}
      </h1>

      <dl className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card px-4 py-5 sm:px-5">
        <Dato etiqueta={T.quien}>Un funcionario de {nodeLabel(c.solicitante)}</Dato>
        <Dato etiqueta={T.aQuien}>{contactoDe(c.custodio).nombre}</Dato>
        <Dato etiqueta={T.cuando}>
          <time dateTime={c.fecha} className="tabular">
            {fechaLegible(c.fecha)}
          </time>
        </Dato>
        <Dato etiqueta={T.tramite}>{c.tramite}</Dato>
        <Dato etiqueta={T.pregunta}>{pregunta}</Dato>
        <Dato etiqueta={T.fundamento}>{c.fundamento ?? <span className="text-muted-foreground">{T.sinFundamento}</span>}</Dato>
        <Dato etiqueta={T.respuesta}>
          <Desenlace c={c} className="text-[17px]" />
        </Dato>
      </dl>

      <section aria-labelledby="md-que-hacer" className="flex flex-col gap-4 pt-4">
        <h2 id="md-que-hacer" className="text-xl font-semibold tracking-[-0.01em] text-foreground">
          {T.queHacer}
        </h2>
        <QuePuedoHacer consulta={c} acuse={acuse} onDenunciar={onDenunciar} onVerAcuse={onVerAcuse} abrirNoReconozco={conBorrador || !!acuse || c.desenlace === "bloqueada"} />
      </section>
    </div>
  );
});
