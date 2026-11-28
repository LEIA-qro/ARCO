"use client";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { useQueryParam } from "../lib/hooks";
import { ledgerEntries, restoreLedger, tamperDelete } from "../lib/ledger";
import { getPanelStore } from "../lib/source";
import { PageHead } from "../shell/page-head";
import { IntegrityPanel, useIntegrity } from "./integrity";

/** `?estado=alterada` borra una entrada de la simulación y verifica (para revisar sin clics). */
export function IntegrityPage() {
  const c = useIntegrity();
  const estado = useQueryParam("estado");
  const ran = useRef(false);
  const mock = getPanelStore().source === "mock";
  useEffect(() => {
    if (!estado || ran.current || !mock) return;
    ran.current = true;
    const t = setTimeout(() => {
      if (estado === "alterada") {
        const e = [...ledgerEntries("sejuve")].reverse().find((x) => "tx_id" in x && x.decision !== "sent");
        if (e && "tx_id" in e) tamperDelete("sejuve", e.tx_id);
      }
      void c.run(true);
    }, 300);
    return () => clearTimeout(t);
  }, [estado, c, mock]);
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead kicker="SEJUVE · Oficial de Protección de Datos" title="Integridad de la bitácora" lead="Recorre la cadena de hashes, compara con lo que registran las otras dependencias y revisa el último punto de control.">
        {mock && (
          <Button variant="outline" onClick={() => restoreLedger("sejuve")}>
            Restaurar la base de demo
          </Button>
        )}
      </PageHead>
      <IntegrityPanel c={c} />
    </div>
  );
}
