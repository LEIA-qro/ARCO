"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtHora } from "../lib/hooks";
import { markReview, usePanelState, type TramiteSummary } from "../lib/panel-state";
import { PageHead } from "../shell/page-head";

const SUM: Record<TramiteSummary, { label: string; cls: string }> = {
  confirmado: { label: "Confirmado", cls: "text-ok" },
  revision: { label: "Revisión documental", cls: "text-signal-ink" },
  bloqueado: { label: "Bloqueado", cls: "text-blocked" },
  pendiente: { label: "Pendiente", cls: "text-muted-foreground" },
};

export function TramitesView() {
  const s = usePanelState();
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead kicker="SEJUVE · Operadora de trámite" title="Mis trámites de hoy" lead="Sin CURP: solo el folio y lo que se pudo confirmar. Se guarda en esta pestaña del navegador mientras no exista el expediente del trámite (#15)." />
      {s.tramites.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyTitle>Todavía no verificas a nadie hoy</EmptyTitle>
            <EmptyDescription>Cada verificación aparece aquí con su folio. Si cierras la pestaña, la lista se pierde: todavía no hay dónde guardarla.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button nativeButton={false} render={<Link href="/panel/verificar" />}>
              Verificar a un solicitante
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table className="text-[15px]">
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Hora</TableHead>
                <TableHead>Folio</TableHead>
                <TableHead>Solicitante</TableHead>
                <TableHead>Resultado</TableHead>
                <TableHead>Revisión documental</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {s.tramites.map((t) => (
                <TableRow key={t.id} className="h-12">
                  <TableCell className="font-mono tabular">{fmtHora(t.at)}</TableCell>
                  <TableCell className="font-mono">{t.folio}</TableCell>
                  <TableCell className="font-mono">{t.curpMasked}</TableCell>
                  <TableCell>
                    <span className={`font-medium ${SUM[t.summary].cls}`}>{SUM[t.summary].label}</span>
                    <span className="block text-sm text-muted-foreground">{t.text}</span>
                  </TableCell>
                  <TableCell>
                    {t.summary === "confirmado" ? (
                      <span className="text-muted-foreground">No hace falta</span>
                    ) : t.review ? (
                      <span className="font-medium text-signal-ink">Marcado</span>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => markReview(t.id)}>
                        Marcar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
