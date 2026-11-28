"use client";
/** Derechos ARCO como tres acciones claras. Cada una abre un bloque corto: a quién, cómo, qué llevar. */
import { Check, ChevronDown, Copy } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { CONTACTO_PENDIENTE, contactoDe } from "@/lib/rastreador/contactos";
import { T, referenciaLegible } from "@/lib/rastreador/textos";
import type { ConsultaCiudadana } from "@/lib/rastreador/tipos";

type Accion = "noReconozco" | "corregir" | "aclaracion";

async function copiarTexto(t: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(t);
    return true;
  } catch {
    // fuera de un contexto seguro (IP de la red local) no hay portapapeles asíncrono
    try {
      const area = document.createElement("textarea");
      area.value = t;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function Linea({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[7.5rem_1fr] sm:gap-3">
      <dt className="text-sm text-muted-foreground sm:pt-px">{etiqueta}</dt>
      <dd className="text-[17px] leading-snug text-foreground">{children}</dd>
    </div>
  );
}

function Contacto({ contacto }: { contacto: string | null }) {
  return contacto ? <>{contacto}</> : <span className="text-muted-foreground italic">{CONTACTO_PENDIENTE}</span>;
}

export function QuePuedoHacer({ consulta }: { consulta: ConsultaCiudadana }) {
  const [abierta, setAbierta] = useState<Accion | null>(null);
  const [copia, setCopia] = useState<"ok" | "fallo" | null>(null);
  const base = useId();
  const quien = contactoDe(consulta.solicitante);
  const custodio = contactoDe(consulta.custodio);
  const ref = referenciaLegible(consulta.referencia);

  useEffect(() => {
    if (copia !== "ok") return;
    const t = setTimeout(() => setCopia(null), 2500);
    return () => clearTimeout(t);
  }, [copia]);

  const acciones: { id: Accion; titulo: string; cuerpo: React.ReactNode }[] = [
    {
      id: "noReconozco",
      titulo: T.noReconozco,
      cuerpo: (
        <>
          <dl className="flex flex-col gap-3">
            <Linea etiqueta="A quién">{quien.unidad}</Linea>
            <Linea etiqueta="Cómo">
              <Contacto contacto={quien.contacto} />
            </Linea>
            <Linea etiqueta="Qué llevar">
              Tu folio y este número: <span className="font-mono font-semibold tracking-[0.06em] whitespace-nowrap">{ref}</span>
            </Linea>
          </dl>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" className="h-11 gap-2 px-4 text-[15px]" onClick={async () => setCopia((await copiarTexto(consulta.referencia)) ? "ok" : "fallo")}>
              {copia === "ok" ? <Check className="size-4 text-ok" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
              {copia === "ok" ? T.copiado : T.copiar}
            </Button>
            <span role="status" className="text-[15px] text-muted-foreground">
              {copia === "fallo" ? "No se pudo copiar. Anótalo." : ""}
            </span>
          </div>
        </>
      ),
    },
    {
      id: "corregir",
      titulo: T.corregir,
      cuerpo: (
        <dl className="flex flex-col gap-3">
          <Linea etiqueta="A quién">
            {custodio.unidad}. Se pide ahí, no en este portal.
          </Linea>
          <Linea etiqueta="Cómo">
            <Contacto contacto={custodio.contacto} />
          </Linea>
          <Linea etiqueta="Qué llevar">Tu CURP y el documento con el dato correcto.</Linea>
        </dl>
      ),
    },
    {
      id: "aclaracion",
      titulo: T.aclaracion,
      cuerpo: (
        <dl className="flex flex-col gap-3">
          <Linea etiqueta="A quién">{quien.unidad}</Linea>
          <Linea etiqueta="Cómo">
            <Contacto contacto={quien.contacto} />
          </Linea>
          <Linea etiqueta="Qué llevar">
            Tu folio y el número <span className="font-mono font-semibold tracking-[0.06em] whitespace-nowrap">{ref}</span>
          </Linea>
        </dl>
      ),
    },
  ];

  return (
    <ul role="list" className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {acciones.map((a) => {
        const abiertaEsta = abierta === a.id;
        const idPanel = `${base}-${a.id}`;
        return (
          <li key={a.id}>
            <h3>
              <button
                type="button"
                aria-expanded={abiertaEsta}
                aria-controls={idPanel}
                onClick={() => setAbierta(abiertaEsta ? null : a.id)}
                className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left text-[17px] font-medium text-foreground outline-none transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset sm:px-5"
              >
                {a.titulo}
                <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform duration-200", abiertaEsta && "rotate-180")} aria-hidden="true" />
              </button>
            </h3>
            <div id={idPanel} hidden={!abiertaEsta} className="flex flex-col gap-4 px-4 pt-1 pb-5 sm:px-5">
              {abiertaEsta && a.cuerpo}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
