"use client";
import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CONFIG_FIRMADA, QUORUM_MINIMO } from "@/lib/arco/config-firmada";
import { ArcoApiError, isArcoApiError, refreshRegistry } from "@/lib/arco/client";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import type { NodeId } from "@/lib/arco/types";
import { FIRMANTE_LABELS, useSesion } from "@/lib/sesion/sesion";
import { Desfase } from "../shell/desfase";
import { fmtHora, usePanelHubStatus } from "../lib/hooks";
import { getPanelState, setMock, usePanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";

/**
 * Nodo (R5). Versión, vigencia y firmas salen de `CONFIG_FIRMADA` (copia de config/global_config.yaml);
 * el nodo todavía no expone su estado, así que no hay alcance de pares ni vencimiento de certificados.
 * La única acción es refrescar la configuración: `POST /api/officer/registry/refresh` con hub.
 */
const fmtFecha = (s: number) => new Date(s * 1000).toLocaleString("es-MX", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const NODOS = Object.entries(CONFIG_FIRMADA.nodes) as [NodeId, (typeof CONFIG_FIRMADA.nodes)[NodeId]][];

type Refresco = { estado: "listo" } | { estado: "enviando" } | { estado: "ok"; version: number; at: number } | { estado: "rechazada"; at: number } | { estado: "error"; texto: string; at: number };

async function refrescar(): Promise<{ version: number }> {
  if (getPanelStore().source === "hub") return refreshRegistry();
  // simulación: el registro ofrece la configuración vigente y el nodo la verifica. Si la suya había
  // vencido (escena), queda renovada y vuelve a aceptar consultas, como el nodo real tras refrescar;
  // con la escena "sin conexión" la petición no llega, igual que en Verificar.
  await new Promise((r) => setTimeout(r, 500));
  if (getPanelState().mock.nodeDown) throw new ArcoApiError("red", "sin conexión con el nodo");
  setMock({ configExpired: false });
  return { version: CONFIG_FIRMADA.version };
}

export function NodoView() {
  const s = usePanelState();
  const sesion = useSesion();
  const hub = usePanelHubStatus();
  const mock = getPanelStore().source === "mock";
  const [r, setR] = useState<Refresco>({ estado: "listo" });
  const days = Math.max(0, Math.floor((CONFIG_FIRMADA.expires_at - Date.now() / 1000) / 86400));
  const tech = s.alerts.filter((a) => a.type === "incidente").length;
  const firmantes = CONFIG_FIRMADA.signatures.map((x) => FIRMANTE_LABELS[x.signer]);
  const este = sesion?.dependencia ?? null;

  const onRefrescar = async () => {
    setR({ estado: "enviando" });
    try {
      const { version } = await refrescar();
      setR({ estado: "ok", version, at: Date.now() });
    } catch (e) {
      if (isArcoApiError(e) && e.code === "CONFIG_UPDATE_REJECTED") setR({ estado: "rechazada", at: Date.now() });
      else setR({ estado: "error", texto: isArcoApiError(e) ? (e.code ? reasonLabel(e.code) : e.kind === "red" ? "sin conexión con el nodo" : e.message) : String(e), at: Date.now() });
    }
  };

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      {s.mock.configExpired && (
        <div role="alert" className="mb-6 border-l-4 border-blocked bg-blocked/8 px-4 py-3">
          <p className="font-medium text-blocked">La configuración firmada venció: el nodo rechaza consultas hasta renovarla.</p>
        </div>
      )}
      <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button onClick={() => void onRefrescar()} disabled={r.estado === "enviando"} focusableWhenDisabled>
          {r.estado === "enviando" ? <Spinner /> : <RefreshCw />} Refrescar configuración
        </Button>
        <p role="status" className="text-[15px]">
          {r.estado === "ok" && (
            <>
              <span className="font-medium">Configuración v{r.version} verificada</span> <span className="font-mono text-sm text-muted-foreground">{fmtHora(r.at)}</span>
            </>
          )}
          {r.estado === "rechazada" && <span className="font-medium text-blocked">El registro ofreció una configuración inválida; se conserva la anterior.</span>}
          {r.estado === "error" && <span className="font-medium text-blocked">No se pudo refrescar: {r.texto}.</span>}
        </p>
      </div>
      <dl className="mb-4 grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <dt className="text-[13px] text-muted-foreground">Configuración</dt>
          <dd className="text-4xl font-semibold tracking-tight">v{CONFIG_FIRMADA.version}</dd>
          <dd className="text-sm text-muted-foreground">Emitida {fmtFecha(CONFIG_FIRMADA.issued_at)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Vence</dt>
          <dd className={`text-4xl font-semibold tracking-tight tabular ${s.mock.configExpired ? "text-blocked" : ""}`}>{s.mock.configExpired ? "vencida" : `${days} días`}</dd>
          {/* la escena finge que el reloj ya pasó la fecha: mostrarla (futura) contradiría "vencida" */}
          <dd className="font-mono text-sm text-muted-foreground">{s.mock.configExpired ? "escena simulada" : fmtFecha(CONFIG_FIRMADA.expires_at)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Firmas</dt>
          {/* "de 3" no decía de qué: el grupo de quórum es por custodio; lo que cuenta es el mínimo */}
          <dd className="text-4xl font-semibold tracking-tight tabular">
            {firmantes.length} <span className="text-base font-normal tracking-normal text-muted-foreground">· mínimo {QUORUM_MINIMO}</span>
          </dd>
          <dd className="text-sm text-muted-foreground">{firmantes.join(" · ")}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Incidentes técnicos</dt>
          <dd className={`text-4xl font-semibold tracking-tight tabular ${tech ? "text-blocked" : ""}`}>{tech}</dd>
          {!mock && <dd className="text-sm text-muted-foreground">{hub.state === "abierto" ? "Conectado al nodo" : "Sin conexión con el nodo"}</dd>}
        </div>
      </dl>
      <Desfase id="config-estatica" className="mb-8" />
      <h2 className="mb-2 text-[15px] font-semibold">Nodos del registro</h2>
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-[15px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Nodo</TableHead>
              {/* Estado va junto al nombre: en pantallas angostas los puertos son lo que queda en el desplazamiento */}
              <TableHead>Estado</TableHead>
              <TableHead>Puerto de pares (mTLS)</TableHead>
              <TableHead>API local</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {NODOS.map(([id, n]) => {
              const off = s.mock.offline.includes(id);
              // escena "Nodo SEJUVE sin conexión": la misma que enciende el aviso de la cabecera
              const caido = id === "sejuve" && s.mock.nodeDown;
              return (
                <TableRow key={id} className="h-12">
                  <TableCell className="font-medium">
                    {nodeLabel(id)} {id === este && <Badge variant="secondary">este nodo</Badge>}
                  </TableCell>
                  <TableCell className="min-w-32 whitespace-normal">
                    {caido ? (
                      <span className="font-medium text-muted-foreground">sin conexión (escena simulada)</span>
                    ) : off ? (
                      <span className="font-medium text-muted-foreground">no responde (escena simulada)</span>
                    ) : (
                      "En el registro"
                    )}
                  </TableCell>
                  <TableCell className="font-mono">:{n.peer_port}</TableCell>
                  <TableCell className="font-mono">:{n.local_port}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {!mock && <Desfase id="proxy-sejuve" className="mt-4" />}
    </div>
  );
}
