"use client";
/**
 * De qué nodo es la bitácora que se muestra. Sale de la sesión, nunca fija:
 * - alcance "nodo" (DPO): la dependencia de la sesión;
 * - alcance "red" (Ciberseguridad): un selector de los 4 nodos (`?nodo=` lo abre en uno), solo en
 *   la simulación;
 * - con hub, siempre SEJUVE: el proxy solo llega ahí (`<Desfase id="proxy-sejuve">`).
 */
import { useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { nodeLabel } from "@/lib/arco/labels";
import { useSesion } from "@/lib/sesion/sesion";
import { useQueryParam } from "../lib/hooks";
import { LEDGER_NODES, type LedgerNode } from "../lib/ledger";
import { getPanelStore } from "../lib/source";
import { useVeredicto } from "../shell/guarda";

const esNodo = (v: unknown): v is LedgerNode => typeof v === "string" && (LEDGER_NODES as readonly string[]).includes(v);

export interface NodoVista {
  node: LedgerNode;
  /** la sesión elige el nodo (alcance red, simulación) */
  elige: boolean;
  hub: boolean;
  setNode(n: LedgerNode): void;
}

export function useNodoVista(): NodoVista {
  const sesion = useSesion();
  const v = useVeredicto();
  const hub = getPanelStore().source === "hub";
  const q = useQueryParam("nodo");
  const [elegido, setElegido] = useState<LedgerNode | null>(null);
  const elige = !hub && v?.alcance === "red";
  const dep = sesion?.dependencia;
  const propio: LedgerNode = esNodo(dep) ? dep : "sejuve";
  const node: LedgerNode = hub ? "sejuve" : elige ? (elegido ?? (esNodo(q) ? q : "sejuve")) : propio;
  return { node, elige, hub, setNode: setElegido };
}

export function SelectorNodo({ n }: { n: NodoVista }) {
  if (!n.elige) return null;
  return (
    <Tabs value={n.node} onValueChange={(v) => esNodo(v) && n.setNode(v)}>
      <TabsList aria-label="Nodo">
        {LEDGER_NODES.map((x) => (
          <TabsTrigger key={x} value={x}>
            {nodeLabel(x)}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
