"use client";
import { useEffect, useMemo, useRef } from "react";
import { newFolio } from "@/lib/arco/client";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { useSesion } from "@/lib/sesion/sesion";
import { useQueryParam } from "../lib/hooks";
import { setMock, setPanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";
import { propositoDe } from "./proposito";
import { useVerify, type VerifyController } from "./use-verify";
import { VerifyWorkbench } from "./verify-view";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * `?estado=` abre un desenlace corriendo el flujo real contra la simulación (para revisar y
 * ensayar sin hacer clic). Nunca lleva la CURP en la dirección: usa los solicitantes sintéticos.
 */
async function runState(c: VerifyController, estado: string) {
  const fill = (curp: string, cuenta?: string, folio = newFolio()) => {
    c.setField("folio", folio);
    c.setField("curp", curp);
    if (cuenta) c.setField("cuenta", cuenta);
  };
  const { elegible, fueraDeRango, inexistente } = MOCK_APPLICANTS;
  switch (estado) {
    case "lleno":
      return fill(elegible.curp, elegible.cuenta_cea);
    case "si":
      fill(elegible.curp, elegible.cuenta_cea);
      return c.submit();
    case "no":
      fill(fueraDeRango.curp, fueraDeRango.cuenta_cea);
      return c.submit();
    case "no-encontrado":
      fill(inexistente.curp, elegible.cuenta_cea);
      return c.submit();
    case "sin-respuesta":
      setMock({ offline: ["cea"] });
      fill(elegible.curp, elegible.cuenta_cea);
      return c.submit();
    case "politica":
      setMock({ policyDeny: ["cea"] });
      fill(elegible.curp, elegible.cuenta_cea);
      return c.submit();
    case "limite":
      setPanelState({ quotaUsed: 30 });
      fill(elegible.curp, elegible.cuenta_cea);
      return c.submit();
    case "falta":
      fill(elegible.curp);
      return c.submit();
    case "folio": {
      const folio = newFolio();
      fill(elegible.curp, elegible.cuenta_cea, folio);
      await c.submit();
      await sleep(100);
      c.reset(true);
      fill(fueraDeRango.curp, fueraDeRango.cuenta_cea, folio);
      return c.submit();
    }
    case "sin-conexion":
      setMock({ nodeDown: true });
      fill(elegible.curp, elegible.cuenta_cea);
      return c.submit();
    case "vencida":
      setMock({ configExpired: true });
      fill(elegible.curp, elegible.cuenta_cea);
      return c.submit();
    case "forma":
      c.setField("folio", "SEJ-26-123");
      c.setField("curp", "XXAA0503");
      return c.submit();
  }
}

export function VerifyPage() {
  const c = useVerify();
  const sesion = useSesion();
  const codes = sesion?.purpose_codes;
  const p = useMemo(() => propositoDe(codes), [codes]);
  const { setPurpose } = c;
  // el programa sale de la sesión: sin ninguno, el formulario queda deshabilitado
  useEffect(() => setPurpose(p.inicial), [p.inicial, setPurpose]);
  const estado = useQueryParam("estado");
  const ran = useRef(false);
  useEffect(() => {
    if (!estado || ran.current || getPanelStore().source !== "mock" || !c.purpose) return;
    ran.current = true;
    void runState(c, estado);
  }, [estado, c]);
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <VerifyWorkbench c={c} codigos={p.codigos} />
    </div>
  );
}
