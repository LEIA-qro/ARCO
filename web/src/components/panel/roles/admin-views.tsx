"use client";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { nodeLabel } from "@/lib/arco/labels";
import { usePanelHubStatus } from "../lib/hooks";
import { usePanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";

/**
 * Solo cifras que salen de config/global_config.yaml v1 y config/nodes.json (lo que el nodo ya
 * validó) o del propio panel. El nodo todavía no expone su estado (falta GET /api/node/status):
 * nada de alcance de pares ni vencimiento de certificados.
 */
const ISSUED = 1795819222;
const EXPIRES = 1796424022;
const NODES = [
  { id: "sejuve", peer: 9001, local: 8001 },
  { id: "registro_civil", peer: 9002, local: 8002 },
  { id: "cea", peer: 9003, local: 8003 },
  { id: "finanzas", peer: 9004, local: 8004 },
] as const;
const fmtFecha = (s: number) => new Date(s * 1000).toLocaleString("es-MX", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export function NodoView() {
  const s = usePanelState();
  const hub = usePanelHubStatus();
  const mock = getPanelStore().source === "mock";
  const days = Math.max(0, Math.floor((EXPIRES - Date.now() / 1000) / 86400));
  const tech = s.alerts.filter((a) => a.type === "incidente").length;
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      {s.mock.configExpired && (
        <div role="alert" className="mb-6 border-l-4 border-blocked bg-blocked/8 px-4 py-3">
          <p className="font-medium text-blocked">La configuración firmada venció: el nodo rechaza consultas hasta renovarla.</p>
        </div>
      )}
      <dl className="mb-8 grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <dt className="text-[13px] text-muted-foreground">Configuración</dt>
          <dd className="text-4xl font-semibold tracking-tight">v1</dd>
          <dd className="text-sm text-muted-foreground">Emitida {fmtFecha(ISSUED)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Vence</dt>
          <dd className={`text-4xl font-semibold tracking-tight tabular ${s.mock.configExpired ? "text-blocked" : ""}`}>{s.mock.configExpired ? "vencida" : `${days} días`}</dd>
          <dd className="font-mono text-sm text-muted-foreground">{fmtFecha(EXPIRES)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Firmas</dt>
          <dd className="text-4xl font-semibold tracking-tight">2 de 3</dd>
          <dd className="text-sm text-muted-foreground">STI · DPO SEJUVE</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Incidentes técnicos</dt>
          <dd className={`text-4xl font-semibold tracking-tight tabular ${tech ? "text-blocked" : ""}`}>{tech}</dd>
          {!mock && <dd className="text-sm text-muted-foreground">Hub {hub.state === "abierto" ? "conectado" : hub.state.replace("_", " ")}</dd>}
        </div>
      </dl>
      <h2 className="mb-2 text-[15px] font-semibold">Nodos del registro</h2>
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-[15px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Nodo</TableHead>
              <TableHead>Puerto de pares (mTLS)</TableHead>
              <TableHead>API local</TableHead>
              <TableHead>Llave de firma</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {NODES.map((n) => {
              const off = s.mock.offline.includes(n.id as never);
              return (
                <TableRow key={n.id} className="h-12">
                  <TableCell className="font-medium">
                    {nodeLabel(n.id)} {n.id === "sejuve" && <Badge variant="secondary">este nodo</Badge>}
                  </TableCell>
                  <TableCell className="font-mono">:{n.peer}</TableCell>
                  <TableCell className="font-mono">:{n.local}</TableCell>
                  <TableCell className="font-mono text-sm">Ed25519</TableCell>
                  <TableCell>{off ? <span className="font-medium text-muted-foreground">no responde (escena simulada)</span> : "En el registro"}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
