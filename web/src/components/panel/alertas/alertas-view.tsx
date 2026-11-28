"use client";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSesion } from "@/lib/sesion/sesion";
import { nextPendingKey, useAlertRows, type AlertRow } from "../lib/alerts";
import { useHubAudit } from "../lib/ledger";
import { usePanelState } from "../lib/panel-state";
import { AlertTable, AttendDialog, enfocarTrasAtender } from "./alert-table";

/**
 * Supervisor: alertas (consultas bloqueadas que alguien debe revisar) donde su nodo bloqueó o
 * preguntó. Cada fila dice quién la hizo (officer_ref, de la bitácora) y lleva a esa persona en
 * Equipo. Se cierran con nota (local).
 */
export function AlertasView() {
  const s = usePanelState();
  useHubAudit(); // en modo hub, el funcionario de cada alerta sale de la bitácora de SEJUVE
  const router = useRouter();
  const dep = useSesion()?.dependencia ?? "sejuve";
  const [tab, setTab] = useState("abiertas");
  const [attending, setAttending] = useState<AlertRow | null>(null);
  const pestana = useRef<HTMLButtonElement>(null);
  const delNodo = s.alerts.filter((a) => a.type === "alerta" && (a.node === dep || a.peer === dep));
  const filas = useAlertRows(delNodo);
  const items = tab === "todas" ? filas : filas.filter((r) => !r.a.attended);
  const abiertas = filas.filter((r) => !r.a.attended).reduce((n, r) => n + r.items.length, 0);
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mb-3">
        <TabsList>
          <TabsTrigger value="abiertas" ref={pestana}>
            Sin atender <span className="font-mono tabular text-muted-foreground">{abiertas}</span>
          </TabsTrigger>
          <TabsTrigger value="todas">
            Todas <span className="font-mono tabular text-muted-foreground">{delNodo.length}</span>
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <AlertTable
        rows={items}
        onAttend={setAttending}
        onOpen={(r) => router.push(r.officer ? `/panel/equipo?funcionario=${encodeURIComponent(r.officer)}` : "/panel/equipo")}
        openHint="Ver a esta persona en Equipo"
        vacio={tab === "todas" ? "Todavía no hay alertas" : "Ninguna alerta por atender"}
      />
      <AttendDialog row={attending} onClose={() => setAttending(null)} onAttended={(r) => enfocarTrasAtender(nextPendingKey(items, r.key), () => pestana.current)} />
    </div>
  );
}
