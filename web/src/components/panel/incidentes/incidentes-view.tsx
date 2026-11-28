"use client";
/**
 * Incidentes, una vista con tres variantes que salen del veredicto de la ruta (ESPEC §3):
 * - DPO (alcance nodo): alertas e incidentes de su dependencia, con ficha y "Cerrar con nota";
 * - Admin (alcance nodo, desfase admin-bitacora): solo los técnicos (sin tx_id) de su nodo;
 * - Ciberseguridad (alcance red): los de los 4 nodos.
 */
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { veredictoRuta } from "@/lib/permisos/derivar";
import { useSesion } from "@/lib/sesion/sesion";
import { AlertTable, AttendDialog } from "../alertas/alert-table";
import { alertTitle } from "../lib/alerts";
import { usePanelState, type AlertItem } from "../lib/panel-state";
import { Desfase } from "../shell/desfase";
import { useVeredicto } from "../shell/guarda";

export function IncidentesView() {
  const s = usePanelState();
  const sesion = useSesion();
  const v = useVeredicto();
  const [open, setOpen] = useState<AlertItem | null>(null);
  const [attending, setAttending] = useState<AlertItem | null>(null);
  const red = v?.alcance === "red";
  const tecnica = v?.desfase === "admin-bitacora";
  const dep = sesion?.dependencia ?? null;
  const items = s.alerts.filter((a) => (red || a.node === dep || a.peer === dep) && (!tecnica || a.type === "incidente"));
  // la ficha lleva a la entrada en la bitácora si la sesión puede abrirla
  const veBitacora = veredictoRuta(sesion, "/panel/bitacora").tipo === "ok";
  return (
    <div className="space-y-4 px-5 py-6 md:px-8 md:py-8">
      {tecnica && v?.desfase && <Desfase id={v.desfase} />}
      <AlertTable items={items} onOpen={tecnica ? undefined : setOpen} onAttend={setAttending} />
      <AttendDialog a={attending} onClose={() => setAttending(null)} />
      <Sheet open={Boolean(open)} onOpenChange={(x) => !x && setOpen(null)}>
        <SheetContent className="data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
          {open && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle className="text-xl">{alertTitle(open)}</SheetTitle>
                <SheetDescription>{reasonLabel(open.code)}</SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 text-[15px]">
                <p>
                  <strong>{nodeLabel(open.node)}</strong> lo registró{open.peer ? ` y también ${nodeLabel(open.peer)}` : ""}
                  {open.tx_id ? ", con el mismo tx_id." : "."}
                </p>
                {open.tx_id && <p className="font-mono text-xs break-all text-muted-foreground">tx_id {open.tx_id}</p>}
                {open.note && (
                  <p className="break-words whitespace-pre-wrap">
                    <span className="text-muted-foreground">Atendida. Nota:</span> {open.note}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {!open.attended && (
                    <Button
                      onClick={() => {
                        setAttending(open);
                        setOpen(null);
                      }}
                    >
                      Cerrar con nota
                    </Button>
                  )}
                  {open.tx_id && veBitacora && (
                    <Button variant="outline" nativeButton={false} render={<Link href={`/panel/bitacora?q=${encodeURIComponent(open.tx_id)}&nodo=${open.node}`} />}>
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
