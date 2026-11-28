"use client";
import { useState } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { AlertTable, AttendDialog } from "../alertas/alert-table";
import { alertTitle } from "../lib/alerts";
import { useSesion } from "@/lib/sesion/sesion";
import { usePanelState, type AlertItem } from "../lib/panel-state";

/** `technical`: solo incidentes sin tx_id (variante del Admin). Sin la prop, la decide el rol de la sesión. */
export function IncidentesView({ technical: forced }: { technical?: boolean }) {
  const s = usePanelState();
  const sesion = useSesion();
  const technical = forced ?? sesion?.rol === "admin";
  const [open, setOpen] = useState<AlertItem | null>(null);
  const [attending, setAttending] = useState<AlertItem | null>(null);
  const items = technical ? s.alerts.filter((a) => a.type === "incidente") : s.alerts;
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <AlertTable items={items} onOpen={technical ? undefined : setOpen} onAttend={setAttending} />
      <AttendDialog a={attending} onClose={() => setAttending(null)} />
      <Sheet open={Boolean(open)} onOpenChange={(v) => !v && setOpen(null)}>
        <SheetContent className="w-full sm:max-w-lg">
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
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
