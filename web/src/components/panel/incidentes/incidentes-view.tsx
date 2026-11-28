"use client";
/**
 * Incidentes, una vista con tres variantes que salen del veredicto de la ruta (ESPEC §3):
 * - DPO (alcance nodo): alertas e incidentes de su dependencia, con ficha y "Cerrar con nota";
 * - Admin (alcance nodo, desfase admin-bitacora): solo los incidentes técnicos (sin tx_id) de su nodo;
 * - Ciberseguridad (alcance red): los de los 4 nodos.
 * Vocabulario: alerta = consulta bloqueada que alguien debe revisar; incidente = falla técnica.
 */
import Link from "next/link";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { nodeLabel, purposeLabel, reasonLabel } from "@/lib/arco/labels";
import { veredictoRuta } from "@/lib/permisos/derivar";
import { useSesion } from "@/lib/sesion/sesion";
import { AlertTable, AttendDialog, enfocarTrasAtender } from "../alertas/alert-table";
import { alertTitle, nextPendingKey, nombreDe, useAlertRows, type AlertRow } from "../lib/alerts";
import { fmtHora } from "../lib/hooks";
import { useHubAudit } from "../lib/ledger";
import { usePanelState } from "../lib/panel-state";
import { Desfase } from "../shell/desfase";
import { useVeredicto } from "../shell/guarda";

/** En modo hub carga la bitácora de SEJUVE (de ahí sale el funcionario). El admin no puede leerla. */
function CargarBitacora() {
  useHubAudit();
  return null;
}

function Dato({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-3">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

export function IncidentesView() {
  const s = usePanelState();
  const sesion = useSesion();
  const v = useVeredicto();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [attending, setAttending] = useState<AlertRow | null>(null);
  const tabla = useRef<HTMLDivElement>(null);
  const red = v?.alcance === "red";
  const tecnica = v?.desfase === "admin-bitacora";
  const dep = sesion?.dependencia ?? null;
  const items = s.alerts.filter((a) => (red || a.node === dep || a.peer === dep) && (!tecnica || a.type === "incidente"));
  const rows = useAlertRows(items);
  // la ficha sigue a la fila (si se atiende, se ve "Atendida" con su nota)
  const open = rows.find((r) => r.key === openKey) ?? null;
  // la ficha lleva a la entrada en la bitácora si la sesión puede abrirla
  const veBitacora = veredictoRuta(sesion, "/panel/bitacora").tipo === "ok";
  const n = open?.items.length ?? 0;
  return (
    <div className="space-y-4 px-5 py-6 md:px-8 md:py-8">
      {!tecnica && <CargarBitacora />}
      {tecnica && v?.desfase && <Desfase id={v.desfase} />}
      <div ref={tabla} tabIndex={-1} aria-label="Bandeja" className="outline-none">
        <AlertTable
          rows={rows}
          onOpen={tecnica ? undefined : (r) => setOpenKey(r.key)}
          onAttend={setAttending}
          funcionario={!tecnica}
          tipo={!tecnica}
          vacio={tecnica ? "Ningún incidente" : "Ninguna alerta ni incidente"}
        />
      </div>
      <AttendDialog row={attending} onClose={() => setAttending(null)} onAttended={(r) => enfocarTrasAtender(nextPendingKey(rows, r.key), () => tabla.current)} />
      <Sheet open={Boolean(open)} onOpenChange={(x) => !x && setOpenKey(null)}>
        <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
          {open && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle className="text-xl">{alertTitle(open.a)}</SheetTitle>
                <SheetDescription>
                  {open.a.type === "incidente" ? "Incidente" : "Alerta"} · {reasonLabel(open.a.code)}
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 text-[15px]">
                <dl className="space-y-2">
                  <Dato k="Hora">
                    <span className="font-mono tabular">
                      {n > 1 && fmtHora(open.items[n - 1].at) !== fmtHora(open.a.at) ? `${fmtHora(open.items[n - 1].at)} – ${fmtHora(open.a.at)}` : fmtHora(open.a.at)}
                    </span>
                    {n > 1 && <span className="text-muted-foreground"> · {n} veces seguidas</span>}
                  </Dato>
                  {open.a.tx_id && (
                    <>
                      <Dato k="Funcionario">{open.officer ? <span className="font-mono">{open.officer}</span> : <span className="text-muted-foreground">No está en la bitácora que lee la web</span>}</Dato>
                      <Dato k="Propósito">{purposeLabel(open.a.purpose)}</Dato>
                    </>
                  )}
                  <Dato k="Lo registró">
                    {nodeLabel(open.a.node)}
                    {open.a.peer && open.a.peer !== "registry" ? ` y ${nodeLabel(open.a.peer)}` : ""}
                    {open.a.tx_id && open.a.peer ? ", con el mismo tx_id" : ""}
                  </Dato>
                  {open.a.tx_id && (
                    <Dato k={n > 1 ? "tx_id (último)" : "tx_id"}>
                      <span className="font-mono text-xs break-all text-muted-foreground">{open.a.tx_id}</span>
                    </Dato>
                  )}
                </dl>
                {open.a.note && (
                  <p className="break-words whitespace-pre-wrap">
                    <span className="text-muted-foreground">{n > 1 ? "Atendidas" : "Atendida"}. Nota:</span> {open.a.note}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {!open.a.attended && (
                    <Button
                      onClick={() => {
                        setAttending(open);
                        setOpenKey(null);
                      }}
                    >
                      Cerrar {nombreDe(open)} con nota
                    </Button>
                  )}
                  {open.a.tx_id && veBitacora && (
                    <Button variant="outline" nativeButton={false} render={<Link href={`/panel/bitacora?q=${encodeURIComponent(open.a.tx_id)}&nodo=${open.a.node}`} />}>
                      Ver en la bitácora
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
