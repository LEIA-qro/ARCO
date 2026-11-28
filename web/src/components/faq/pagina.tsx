"use client";

import { useState } from "react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Cabecera } from "@/components/inicio/cabecera";
import { FAQ_LEGALIDAD } from "./legalidad";
import { FAQ_TECNICAS } from "./tecnicas";
import { QA_USUARIO } from "./usuario";
import type { Grupo } from "./tipos";

const VISTAS = {
  // `corta`: la etiqueta en teléfono, para que las tres pestañas quepan en una línea
  usuario: { etiqueta: "Para quien lo usa", corta: "Uso", grupos: QA_USUARIO },
  tecnicas: { etiqueta: "Preguntas técnicas", corta: "Técnicas", grupos: FAQ_TECNICAS },
  legalidad: { etiqueta: "Legalidad e ISO 27001", corta: "Legal e ISO", grupos: FAQ_LEGALIDAD },
} as const;

type Vista = keyof typeof VISTAS;

function Grupos({ grupos, vista }: { grupos: readonly Grupo[]; vista: Vista }) {
  return (
    <div className="flex flex-col gap-12">
      {grupos.map((g, gi) => (
        <section key={g.titulo} aria-labelledby={`${vista}-g${gi}`}>
          <h2 id={`${vista}-g${gi}`} className="mb-2 text-sm font-semibold tracking-wide text-signal-ink uppercase dark:text-signal">
            {g.titulo}
          </h2>
          <Accordion className="border-t border-border">
            {g.preguntas.map((p, pi) => (
              <AccordionItem key={p.pregunta} value={`${vista}-${gi}-${pi}`} className="border-b border-border">
                <AccordionTrigger className="py-5 text-base font-medium text-foreground hover:no-underline md:text-lg">
                  {p.pregunta}
                </AccordionTrigger>
                <AccordionContent className="pb-6 text-base leading-relaxed text-muted-foreground md:text-[1.0625rem]">
                  {p.respuesta}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ))}
    </div>
  );
}

/** Pestaña pública de preguntas frecuentes: para quien lo usa, técnicas y legalidad e ISO 27001. */
export function PaginaFAQ() {
  const [vista, setVista] = useState<Vista>("usuario");
  return (
    <div className="min-h-dvh bg-background">
      <Cabecera logoFijo />
      <main className="mx-auto w-full max-w-3xl px-4 pt-10 pb-24 md:px-8 md:pt-16">
        <h1 className="text-4xl leading-tight font-semibold tracking-[-0.025em] text-foreground md:text-5xl">Preguntas frecuentes</h1>
        <p className="mt-3 text-base text-muted-foreground md:text-lg">Todo lo que se ve en la demo usa datos ficticios.</p>

        <Tabs value={vista} onValueChange={(v) => setVista(v as Vista)} className="mt-10 gap-0">
          <TabsList variant="line" className="mb-10 h-11 w-full justify-start gap-6 border-b border-border p-0">
            {(Object.keys(VISTAS) as Vista[]).map((k) => (
              <TabsTrigger key={k} value={k} aria-label={VISTAS[k].etiqueta} className="h-11 flex-none px-0 text-base">
                <span className="sm:hidden">{VISTAS[k].corta}</span>
                <span className="hidden sm:inline">{VISTAS[k].etiqueta}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div role="tabpanel" aria-label={VISTAS[vista].etiqueta}>
          <Grupos key={vista} grupos={VISTAS[vista].grupos} vista={vista} />
        </div>
      </main>
    </div>
  );
}
