"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtHora } from "../lib/hooks";
import { markReview, usePanelState, type TramiteSummary } from "../lib/panel-state";
import { Desfase } from "../shell/desfase";

const SUM: Record<TramiteSummary, { label: string; cls: string }> = {
  confirmado: { label: "Confirmado", cls: "text-ok" },
  revision: { label: "Revisión documental", cls: "text-signal-ink" },
  bloqueado: { label: "Bloqueado", cls: "text-blocked" },
  pendiente: { label: "Pendiente", cls: "text-muted-foreground" },
};

/** Trámites verificados en esta pestaña. `?folio=` (lo usa ⌘K) deja solo ese folio. */
export function TramitesView() {
  // useSearchParams en un export estático necesita su Suspense
  return (
    <Suspense>
      <Tramites />
    </Suspense>
  );
}

function Tramites() {
  const s = usePanelState();
  const folio = useSearchParams().get("folio")?.trim() || null;
  const items = folio ? s.tramites.filter((t) => t.folio.toLowerCase().includes(folio.toLowerCase())) : s.tramites;
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      {folio && (
        <div className="mb-4 flex flex-wrap items-center gap-3 text-[15px]">
          <span className="min-w-0 break-all">
            Folio <span className="font-mono">{folio}</span>
          </span>
          <Button size="sm" variant="outline" nativeButton={false} render={<Link href="/panel/tramites" />}>
            Ver todos
          </Button>
        </div>
      )}
      {items.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyTitle>{folio ? "Ningún trámite con ese folio" : "Aún no hay trámites en esta pestaña"}</EmptyTitle>
          </EmptyHeader>
          <EmptyContent>
            {/* el mismo azul que el Verificar del formulario (verify-view) en oscuro */}
            <Button nativeButton={false} render={<Link href="/panel/verificar" />} className="dark:bg-signal dark:text-signal-foreground dark:hover:brightness-110">
              Verificar
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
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
                {items.map((t) => (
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
          <Desfase id="nota-local" className="mt-3" />
        </>
      )}
    </div>
  );
}
