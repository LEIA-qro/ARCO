"use client";
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePanelState, type AlertItem } from "../lib/panel-state";
import { AlertTable, AttendDialog } from "./alert-table";

export function AlertasView() {
  const s = usePanelState();
  const [tab, setTab] = useState("abiertas");
  const [attending, setAttending] = useState<AlertItem | null>(null);
  const items = s.alerts.filter((a) => a.type === "alerta" && (tab === "todas" || !a.attended));
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mb-3">
        <TabsList>
          <TabsTrigger value="abiertas">Sin atender</TabsTrigger>
          <TabsTrigger value="todas">Todas</TabsTrigger>
        </TabsList>
      </Tabs>
      <AlertTable items={items} onAttend={setAttending} />
      <AttendDialog a={attending} onClose={() => setAttending(null)} />
    </div>
  );
}
