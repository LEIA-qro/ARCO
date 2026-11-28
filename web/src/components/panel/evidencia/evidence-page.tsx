"use client";
import { useEffect, useRef } from "react";
import { useQueryParam, usePanelEvents } from "../lib/hooks";
import { EvidencePanel, IsoControlList, useEvidence } from "./evidence";

export function EvidencePage() {
  const c = useEvidence();
  const events = usePanelEvents();
  const estado = useQueryParam("estado");
  const ran = useRef(false);
  useEffect(() => {
    if (estado !== "generado" || ran.current) return;
    ran.current = true;
    void c.generate(true);
  }, [estado, c]);
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <EvidencePanel c={c} />
        <aside>
          <h2 className="mb-2 text-[15px] font-semibold">Controles con evidencia</h2>
          <IsoControlList events={events} />
        </aside>
      </div>
    </div>
  );
}
