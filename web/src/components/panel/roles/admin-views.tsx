"use client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { nodeLabel } from "@/lib/arco/labels";
import { usePanelHubStatus } from "../lib/hooks";
import { usePanelState } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";
import { PageHead } from "../shell/page-head";

const ISSUED = 1795819222;
const EXPIRES = 1796424022;
const fmtFecha = (s: number) => new Date(s * 1000).toLocaleString("es-MX", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export function NodoView() {
  const s = usePanelState();
  const hub = usePanelHubStatus();
  const mock = getPanelStore().source === "mock";
  const left = Math.max(0, EXPIRES - Date.now() / 1000);
  const days = Math.floor(left / 86400);
  const peers = ["registro_civil", "cea", "finanzas"];
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead kicker="SEJUVE · Admin de nodo" title="Estado del nodo de SEJUVE" lead="Configuración firmada, pares y certificados. Este rol no ve consultas, resultados ni seudónimos." />
      {s.mock.configExpired && (
        <div role="alert" className="mb-6 border-l-4 border-blocked bg-blocked/8 px-4 py-3">
          <p className="font-medium text-blocked">La configuración firmada venció. El nodo rechaza consultas (503 CONFIG_EXPIRED) hasta que se renueve.</p>
        </div>
      )}
      <dl className="mb-8 grid gap-x-10 gap-y-5 sm:grid-cols-2 xl:grid-cols-4">
        <div>
          <dt className="text-[13px] text-muted-foreground">Configuración</dt>
          <dd className="text-4xl font-semibold tracking-tight">v1</dd>
          <dd className="text-sm text-muted-foreground">2 de 3 firmas · quórum cumplido</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Vence</dt>
          <dd className={`text-4xl font-semibold tracking-tight tabular ${s.mock.configExpired ? "text-blocked" : ""}`}>{s.mock.configExpired ? "vencida" : `${days} días`}</dd>
          <dd className="font-mono text-sm text-muted-foreground">{fmtFecha(EXPIRES)}</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Emitida</dt>
          <dd className="text-2xl font-semibold tracking-tight">{fmtFecha(ISSUED)}</dd>
          <dd className="text-sm text-muted-foreground">firmantes: STI · DPO SEJUVE · DPO RC</dd>
        </div>
        <div>
          <dt className="text-[13px] text-muted-foreground">Hub (observador)</dt>
          <dd className="text-2xl font-semibold tracking-tight">{hub.state === "abierto" ? "conectado" : hub.state}</dd>
          <dd className="text-sm text-muted-foreground">{mock ? "simulado" : "eventos por /events"}</dd>
        </div>
      </dl>
      <h2 className="mb-2 text-[15px] font-semibold">Pares (mTLS)</h2>
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-[15px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Par</TableHead>
              <TableHead>Puerto</TableHead>
              <TableHead>Alcanzable</TableHead>
              <TableHead>Certificado</TableHead>
              <TableHead>Llave en el directorio</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {peers.map((p, i) => {
              const off = s.mock.offline.includes(p as never);
              return (
                <TableRow key={p} className="h-12">
                  <TableCell className="font-medium">{nodeLabel(p)}</TableCell>
                  <TableCell className="font-mono">{9002 + i}</TableCell>
                  <TableCell>{off ? <span className="font-medium text-muted-foreground">no responde</span> : <span className="text-ok">sí</span>}</TableCell>
                  <TableCell className="font-mono text-sm">vence en {90 - i * 7} días</TableCell>
                  <TableCell className="font-mono text-sm">Ed25519 · v1</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        {mock ? "Datos de la simulación." : ""} Falta en el backend: <span className="font-mono">GET /api/node/status</span> y <span className="font-mono">GET /api/registry/status</span>. Este rol solo ve estado: rotar certificados o revocar un nodo no tiene API.
      </p>
    </div>
  );
}
