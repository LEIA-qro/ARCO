"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtHora } from "../lib/hooks";
import { markReview, usePanelState, type TramiteSummary } from "../lib/panel-state";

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
      {s.tramites.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyTitle>Sin trámites hoy</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            <Button nativeButton={false} render={<Link href="/panel/verificar" />}>
              Verificar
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
