"use client";
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSesion } from "@/lib/sesion/sesion";
import { usePanelState, type AlertItem } from "../lib/panel-state";
import { AlertTable, AttendDialog } from "./alert-table";

/** Supervisor: alertas de consultas bloqueadas donde su nodo bloqueó o preguntó. Se cierran con nota (local). */
export function AlertasView() {
  const s = usePanelState();
  const dep = useSesion()?.dependencia ?? "sejuve";
  const [tab, setTab] = useState("abiertas");
  const [attending, setAttending] = useState<AlertItem | null>(null);
  const delNodo = s.alerts.filter((a) => a.type === "alerta" && (a.node === dep || a.peer === dep));
  const abiertas = delNodo.filter((a) => !a.attended).length;
  const items = tab === "todas" ? delNodo : delNodo.filter((a) => !a.attended);
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mb-3">
        <TabsList>
          <TabsTrigger value="abiertas">
            Sin atender <span className="font-mono tabular text-muted-foreground">{abiertas}</span>
          </TabsTrigger>
          <TabsTrigger value="todas">
            Todas <span className="font-mono tabular text-muted-foreground">{delNodo.length}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <AlertTable items={items} onAttend={setAttending} />
      <AttendDialog a={attending} onClose={() => setAttending(null)} />
    </div>
  );
}
