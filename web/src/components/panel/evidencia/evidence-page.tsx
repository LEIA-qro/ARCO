"use client";
import { useEffect, useRef } from "react";
import { useNodoVista } from "../bitacora/nodo-vista";
import { useQueryParam } from "../lib/hooks";
import { useHubAudit } from "../lib/ledger";
import { Desfase } from "../shell/desfase";
import { EvidencePanel, useEvidence } from "./evidence";

/** Paquete de evidencia del nodo de la sesión. `?estado=generado` lo arma al abrir (para revisar). */
export function EvidencePage() {
  const nv = useNodoVista();
  useHubAudit();
  const c = useEvidence({ node: nv.node, ritmo: false });
  const estado = useQueryParam("estado");
  const ran = useRef(false);
  useEffect(() => {
    if (estado !== "generado" || ran.current) return;
    ran.current = true;
    void c.generate(true);
  }, [estado, c]);
  return (
    <div className="max-w-5xl space-y-6 px-5 py-6 md:px-8 md:py-8">
      <Desfase id="evidencia-cli" />
      <EvidencePanel c={c} />
    </div>
  );
}
