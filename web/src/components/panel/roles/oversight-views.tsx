"use client";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { isoLabel, nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { alertTitle } from "../lib/alerts";
import { fmtHora, useNow } from "../lib/hooks";
import { ledgerEntries, useLedgerVersion } from "../lib/ledger";
import { attendAlert, usePanelState, type AlertItem } from "../lib/panel-state";
import { PageHead } from "../shell/page-head";

// ---------------------------------------------------------------- supervisor: equipo

export function EquipoView() {
  useLedgerVersion();
  const s = usePanelState();
  const now = useNow(5000);
  const entries = ledgerEntries("sejuve");
  const people = useMemo(() => {
    const m = new Map<string, { sent: number; hour: number; denied: number; alerts: number; last: number }>();
    for (const e of entries) {
      const o = "officer_ref" in e ? e.officer_ref : null;
      if (!o) continue;
      const x = m.get(o) ?? { sent: 0, hour: 0, denied: 0, alerts: 0, last: 0 };
      if (e.decision === "sent" || e.direction === "local") {
        x.sent++;
        if (now / 1000 - e.ts < 3600) x.hour++;
      }
      if (e.decision === "deny") x.denied++;
      if ("alert" in e && e.alert) x.alerts++;
      x.last = Math.max(x.last, e.ts);
      m.set(o, x);
    }
    return [...m.entries()].sort((a, b) => b[1].sent - a[1].sent);
  }, [entries, now]);
  const max = Math.max(30, ...people.map(([, x]) => x.hour));
  const review = s.tramites.filter((t) => t.review).length;
  const open = s.alerts.filter((a) => !a.attended).length;
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead kicker="SEJUVE · Supervisora de área" title="Actividad del equipo" lead="Quién consultó, cuánto de su cuota lleva y qué se bloqueó. Nunca el valor de una respuesta." />
      <dl className="mb-8 flex flex-wrap gap-x-10 gap-y-4">
        {[
          ["Personas activas", people.length],
          ["Consultas de hoy", people.reduce((a, [, x]) => a + x.sent, 0)],
          ["Alertas sin atender", open],
          ["Casos en revisión documental", review],
        ].map(([l, v]) => (
          <div key={l as string}>
            <dt className="text-[13px] text-muted-foreground">{l}</dt>
            <dd className={`text-4xl font-semibold tracking-tight tabular ${l === "Alertas sin atender" && Number(v) > 0 ? "text-signal-ink" : ""}`}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-[15px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Funcionario</TableHead>
              <TableHead className="w-[40%]">Cuota de esta hora</TableHead>
              <TableHead>Consultas</TableHead>
              <TableHead>Bloqueadas</TableHead>
              <TableHead>Alertas</TableHead>
              <TableHead>Última</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {people.map(([o, x]) => (
              <TableRow key={o} className="h-12">
                <TableCell className="font-mono">{o}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="relative h-2.5 flex-1 rounded-full bg-muted">
                      <div className={`absolute inset-y-0 left-0 rounded-full ${x.hour >= 25 ? "bg-signal" : "bg-foreground"}`} style={{ width: `${Math.min(100, (x.hour / max) * 100)}%` }} />
                    </div>
                    <span className="w-14 text-right font-mono text-sm tabular">{x.hour}/30</span>
                  </div>
                </TableCell>
                <TableCell className="font-mono tabular">{x.sent}</TableCell>
                <TableCell className={`font-mono tabular ${x.denied ? "text-blocked" : ""}`}>{x.denied}</TableCell>
                <TableCell className={`font-mono tabular ${x.alerts ? "text-signal-ink" : ""}`}>{x.alerts}</TableCell>
                <TableCell className="font-mono text-sm tabular">{fmtHora(x.last)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">Funcionarios sintéticos: con una sola sesión de demo (#16 pendiente) el equipo real tendría una persona.</p>
    </div>
  );
}

// ---------------------------------------------------------------- alertas e incidentes

function AttendDialog({ a, onClose }: { a: AlertItem | null; onClose: () => void }) {
  const [note, setNote] = useState("");
  return (
    <Dialog open={Boolean(a)} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cerrar la alerta con una nota</DialogTitle>
          <DialogDescription>{a ? alertTitle(a) : ""}. La nota queda en esta sesión; el endpoint para guardarla todavía no existe.</DialogDescription>
        </DialogHeader>
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Qué se revisó y qué se decidió" rows={4} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!note.trim()}
            onClick={() => {
              if (a) attendAlert(a.id, note.trim());
              setNote("");
              onClose();
            }}
          >
            Marcar atendida
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AlertTable({ items, onOpen, onAttend }: { items: AlertItem[]; onOpen?: (a: AlertItem) => void; onAttend: (a: AlertItem) => void }) {
  if (!items.length)
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>Nada pendiente</EmptyTitle>
          <EmptyDescription>Cuando un nodo bloquee algo con alerta o registre un incidente, llega aquí y se queda hasta que alguien lo atienda.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  return (
    <div className="overflow-x-auto rounded-lg border">
      <Table className="text-[15px]">
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead>Hora</TableHead>
            <TableHead>Qué pasó</TableHead>
            <TableHead>Código</TableHead>
            <TableHead className="hidden lg:table-cell">Controles</TableHead>
            <TableHead>Estado</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((a) => (
            <TableRow key={a.id} className={`h-14 ${onOpen ? "cursor-pointer" : ""}`} onClick={() => onOpen?.(a)}>
              <TableCell className="font-mono tabular">{fmtHora(a.at)}</TableCell>
              <TableCell>
                <span className="font-medium">{alertTitle(a)}</span>
                {a.note && <span className="block text-sm text-muted-foreground">Nota: {a.note}</span>}
              </TableCell>
              <TableCell className="font-mono text-xs">{a.code}</TableCell>
              <TableCell className="hidden lg:table-cell">
                <span className="flex gap-1">
                  {a.iso.map((c) => (
                    <Tooltip key={c}>
                      <TooltipTrigger render={<span />}>
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {c}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>{isoLabel(c)}</TooltipContent>
                    </Tooltip>
                  ))}
                </span>
              </TableCell>
              <TableCell onClick={(e) => e.stopPropagation()}>
                {a.attended ? (
                  <span className="text-muted-foreground">Atendida</span>
                ) : (
                  <Button size="sm" className="bg-signal text-brand hover:bg-signal/85" onClick={() => onAttend(a)}>
                    Atender
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function AlertasView() {
  const s = usePanelState();
  const [tab, setTab] = useState("abiertas");
  const [attending, setAttending] = useState<AlertItem | null>(null);
  const items = s.alerts.filter((a) => a.type === "alerta" && (tab === "todas" || !a.attended));
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead kicker={`SEJUVE · ${s.role === "dpo" ? "Oficial de Protección de Datos" : "Supervisora de área"}`} title="Alertas del área" lead="Un rechazo con alerta llega de los dos lados; aquí cuenta una sola vez. El toast se va; esto se queda." />
      <Tabs value={tab} onValueChange={(v) => setTab(String(v))} className="mb-3">
        <TabsList>
          <TabsTrigger value="abiertas">Sin atender</TabsTrigger>
          <TabsTrigger value="todas">Todas</TabsTrigger>
        </TabsList>
      </Tabs>
      <AlertTable items={items} onAttend={setAttending} />
      <AttendDialog a={attending} onClose={() => setAttending(null)} />
    </div>
  );
}

export function IncidentesView({ technical = false }: { technical?: boolean }) {
  const s = usePanelState();
  const [open, setOpen] = useState<AlertItem | null>(null);
  const [attending, setAttending] = useState<AlertItem | null>(null);
  const items = technical ? s.alerts.filter((a) => a.type === "incidente") : s.alerts;
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead
        kicker={technical ? "SEJUVE · Admin de nodo" : "SEJUVE · Oficial de Protección de Datos"}
        title={technical ? "Incidentes técnicos" : "Bitácora de vulneraciones"}
        lead={technical ? "Firmas inválidas, nodos desconocidos y problemas con la configuración firmada. Sin consultas ni seudónimos." : "Artículo 33: cada incidente con lo que registró cada lado. Base del aviso del artículo 34 si toca datos personales."}
      />
      <AlertTable items={items} onOpen={technical ? undefined : setOpen} onAttend={setAttending} />
      <AttendDialog a={attending} onClose={() => setAttending(null)} />
      <Sheet open={Boolean(open)} onOpenChange={(v) => !v && setOpen(null)}>
        <SheetContent className="w-full sm:max-w-lg">
          {open && (
            <>
              <SheetHeader className="border-b">
                <p className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">{open.type === "alerta" ? "Consulta bloqueada con alerta" : "Incidente de seguridad"}</p>
                <SheetTitle className="text-xl">{alertTitle(open)}</SheetTitle>
                <SheetDescription>
                  {reasonLabel(open.code)} · <span className="font-mono">{open.code}</span>
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-4 px-4 text-[15px]">
                <p>
                  <strong>{nodeLabel(open.node)}</strong> lo registró{open.peer ? ` y también ${nodeLabel(open.peer)}` : ""}
                  {open.tx_id ? ", con el mismo tx_id: se pueden conciliar." : "."}
                </p>
                {open.tx_id && <p className="font-mono text-xs break-all">tx {open.tx_id}</p>}
                <p className="border-l-4 border-border pl-3 text-sm text-muted-foreground">
                  {open.type === "alerta" ? "No se leyó ningún dato personal: la consulta se detuvo antes. Seudónimos afectados: ninguno." : "No hay datos personales involucrados: el sobre se rechazó antes de abrirse."}
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ---------------------------------------------------------------- políticas

const POLICIES = [
  {
    id: "POL-SEJUVE-RC-001",
    custodian: "registro_civil",
    pregunta: "¿Tiene entre 18 y 29 años?",
    campos: "CURP",
    fundamento: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II; Convenio SEJUVE-RC (art. 60)",
  },
  {
    id: "POL-SEJUVE-CEA-001",
    custodian: "cea",
    pregunta: "¿Su cuenta está activa en un municipio de Querétaro?",
    campos: "Cuenta CEA",
    fundamento: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II; Convenio SEJUVE-CEA (art. 60)",
  },
];

export function PoliticasView() {
  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <PageHead kicker="Directorio · configuración firmada v1" title="Pólizas vigentes" lead="Quién puede preguntar qué, a quién y con qué fundamento. Se cofirman fuera de línea: aquí no se editan." />
      <div className="overflow-x-auto rounded-lg border">
        <Table className="text-[15px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Póliza</TableHead>
              <TableHead>Pregunta</TableHead>
              <TableHead>A quién</TableHead>
              <TableHead>Recibe el custodio</TableHead>
              <TableHead className="hidden xl:table-cell">Fundamento</TableHead>
              <TableHead>Cuota</TableHead>
              <TableHead>Firmas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {POLICIES.map((p) => (
              <TableRow key={p.id} className="h-16 align-top">
                <TableCell className="font-mono text-xs">{p.id}</TableCell>
                <TableCell className="font-medium">{p.pregunta}</TableCell>
                <TableCell>{nodeLabel(p.custodian)}</TableCell>
                <TableCell>Solo {p.campos}</TableCell>
                <TableCell className="hidden max-w-sm text-sm whitespace-normal text-muted-foreground xl:table-cell">{p.fundamento}</TableCell>
                <TableCell className="font-mono text-sm">30/h por persona</TableCell>
                <TableCell>
                  <span className="font-medium">2 de 3 · válida</span>
                  <span className="block text-xs text-muted-foreground">STI ✓ · DPO SEJUVE ✓ · DPO {p.custodian === "cea" ? "CEA" : "RC"} pendiente</span>
                </TableCell>
              </TableRow>
            ))}
            <TableRow className="h-14">
              <TableCell className="font-mono text-xs text-muted-foreground">—</TableCell>
              <TableCell className="font-medium">¿Debe predial?</TableCell>
              <TableCell>Finanzas</TableCell>
              <TableCell colSpan={4} className="font-medium text-blocked">
                No hay póliza: cualquier consulta de SEJUVE a Finanzas se bloquea y queda registrada.
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">Vigencia de la configuración: 27-nov-2026 → 4-dic-2026. Lo que no está aquí no se puede preguntar.</p>
    </div>
  );
}
