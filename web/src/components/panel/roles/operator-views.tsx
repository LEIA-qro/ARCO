"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtHora } from "../lib/hooks";
import { markReview, usePanelState, type Tramite, type TramiteSummary } from "../lib/panel-state";
import { Desfase } from "../shell/desfase";

const SUM: Record<TramiteSummary, { label: string; cls: string }> = {
  confirmado: { label: "Confirmado", cls: "text-ok" },
  revision: { label: "Revisión documental", cls: "text-signal-ink" },
  bloqueado: { label: "Bloqueado", cls: "text-blocked" },
  pendiente: { label: "Pendiente", cls: "text-muted-foreground" },
};

/**
 * Qué se puede hacer con un trámite: los confirmados no necesitan revisión y los bloqueados no se
 * marcan (Verificar tampoco lo ofrece para un bloqueo); el resto se marca para revisión documental.
 */
function Accion({ t }: { t: Tramite }) {
  if (t.summary === "confirmado") return <span className="text-muted-foreground">No hace falta</span>;
  if (t.summary === "bloqueado")
    return (
      <span className="text-muted-foreground">
        <span aria-hidden>—</span>
        <span className="sr-only">No aplica</span>
      </span>
    );
  if (t.review) return <span className="font-medium text-signal-ink">Marcado</span>;
  return (
    <Button size="sm" variant="outline" onClick={() => markReview(t.id)}>
      Marcar
    </Button>
  );
}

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
          {/* en teléfono, tarjetas apiladas: resultado y acción a la vista sin desplazar de lado */}
          <ul className="space-y-3 md:hidden">
            {items.map((t) => (
              <li key={t.id} className="space-y-2 rounded-lg border bg-card p-4 text-[15px]">
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 font-mono text-sm">
                  <span className="min-w-0 break-all">{t.folio}</span>
                  <span className="text-muted-foreground tabular">{fmtHora(t.at)}</span>
                </p>
                <p className="font-mono text-sm text-muted-foreground">{t.curpMasked}</p>
                <div>
                  <span className={`font-medium ${SUM[t.summary].cls}`}>{SUM[t.summary].label}</span>
                  <span className="block text-sm text-muted-foreground">{t.text}</span>
                </div>
                <div className="pt-1">
                  <Accion t={t} />
                </div>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto rounded-lg border md:block">
            <Table className="text-[15px]">
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Hora</TableHead>
                  <TableHead>Folio</TableHead>
                  <TableHead>Solicitante</TableHead>
                  <TableHead>Resultado</TableHead>
                  <TableHead>Acción</TableHead>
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
                      <Accion t={t} />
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
