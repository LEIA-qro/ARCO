"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { SelectorNodo, useNodoVista } from "../bitacora/nodo-vista";
import { useQueryParam } from "../lib/hooks";
import { ledgerEntries, restoreLedger, tamperDelete, useHubAudit } from "../lib/ledger";
import { IntegrityPanel, useIntegrity } from "./integrity";

/**
 * Integridad de la bitácora del nodo de la sesión (R6: selector de nodo). Corre directo, sin barra.
 * `?estado=alterada` borra una entrada de la simulación y verifica (para revisar sin clics).
 */
export function IntegrityPage() {
  const nv = useNodoVista();
  useHubAudit();
  const c = useIntegrity(nv.node, { ritmo: false });
  const estado = useQueryParam("estado");
  const ran = useRef(false);
  const mock = !nv.hub;
  useEffect(() => {
    if (!estado || ran.current || !mock) return;
    ran.current = true;
    const t = setTimeout(() => {
      if (estado === "alterada") {
        const e = [...ledgerEntries(nv.node)].reverse().find((x) => "tx_id" in x && x.decision !== "sent");
        if (e && "tx_id" in e) tamperDelete(nv.node, e.tx_id);
      }
      void c.run(true);
    }, 300);
    return () => clearTimeout(t);
  }, [estado, c, mock, nv.node]);
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      {nv.elige && (
        <div className="mb-6">
          <SelectorNodo n={nv} />
        </div>
      )}
      <IntegrityPanel c={c} />
      {/* solo tras una ruptura de la simulación: deshace los borrados y vuelve a revisar */}
      {mock && c.result?.node === nv.node && !c.result.ok && (
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => {
            restoreLedger(nv.node);
            void c.run();
          }}
        >
          Restaurar la base de demo
        </Button>
      )}
    </div>
  );
}
