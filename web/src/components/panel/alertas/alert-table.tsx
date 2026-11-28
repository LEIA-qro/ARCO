"use client";
/**
 * Bandeja de alertas e incidentes y el diálogo para cerrarlos con nota. Lo usan Alertas (supervisor)
 * e Incidentes (DPO, admin, ciberseguridad). Cada fila es un `AlertRow` (`useAlertRows`): una alerta o
 * una ráfaga de alertas iguales que se atiende de una vez. En pantallas angostas la tabla pasa a
 * tarjetas apiladas con "Atender" siempre a la vista. La nota vive en memoria y se pierde al recargar
 * (`<Desfase id="nota-memoria">`).
 *
 * Vocabulario: alerta = consulta bloqueada que alguien debe revisar; incidente = falla técnica.
 */
import { Check } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { alertTitle, nombreDe, type AlertRow } from "../lib/alerts";
import { fmtHora } from "../lib/hooks";
import { attendAlerts } from "../lib/panel-state";
import { Desfase } from "../shell/desfase";

/** Lleva el foco al botón "Atender" visible de la fila `key` (o a `fallback`) tras cerrar el diálogo. */
export function enfocarTrasAtender(key: string | null, fallback: () => HTMLElement | null) {
  const intentar = () => {
    const btn = key ? [...document.querySelectorAll<HTMLElement>(`[data-atender="${CSS.escape(key)}"]`)].find((b) => b.offsetParent !== null) : null;
    const el = btn ?? fallback();
    if (el && document.activeElement !== el) el.focus();
  };
  // el diálogo termina de cerrarse (y de soltar el foco) en unos cuadros
  requestAnimationFrame(intentar);
  setTimeout(intentar, 250);
}

export function AttendDialog({ row, onClose, onAttended }: { row: AlertRow | null; onClose: () => void; onAttended?: (r: AlertRow) => void }) {
  const [note, setNote] = useState("");
  const atendida = useRef(false);
  useEffect(() => {
    if (row) atendida.current = false;
  }, [row]);
  // el borrador no sobrevive a Cancelar/Esc ni pasa a la siguiente alerta
  const close = () => {
    setNote("");
    onClose();
  };
  const n = row?.items.length ?? 1;
  return (
    <Dialog open={Boolean(row)} onOpenChange={(v) => !v && close()}>
      {/* al marcar atendida, el foco lo coloca la vista (la siguiente pendiente); al cancelar, vuelve a donde estaba */}
      <DialogContent finalFocus={() => !atendida.current}>
        <DialogHeader>
          <DialogTitle>{row ? `Cerrar ${nombreDe(row)} con una nota` : ""}</DialogTitle>
          <DialogDescription>
            {row ? alertTitle(row.a) : ""}
            {n > 1 && ` (${n} veces)`}
          </DialogDescription>
        </DialogHeader>
        <Desfase id="nota-memoria" />
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Qué se revisó y qué se decidió" rows={4} className="max-h-[40vh] overflow-y-auto" />
        <DialogFooter>
          <Button variant="outline" onClick={close}>
            Cancelar
          </Button>
          <Button
            disabled={!note.trim()}
            onClick={() => {
              if (row) {
                atendida.current = true;
                attendAlerts(
                  row.items.map((x) => x.id),
                  note.trim(),
                );
                onAttended?.(row);
              }
              close();
            }}
          >
            {n > 1 ? "Marcar atendidas" : "Marcar atendida"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Veces({ r }: { r: AlertRow }) {
  if (r.items.length < 2) return null;
  return (
    <Badge variant="secondary" className="font-mono tabular" aria-label={`${r.items.length} veces`}>
      ×{r.items.length}
    </Badge>
  );
}

function Tipo({ r }: { r: AlertRow }) {
  return (
    <Badge variant="outline" className="text-muted-foreground">
      {r.a.type === "incidente" ? "Incidente" : "Alerta"}
    </Badge>
  );
}

function Estado({ r, onAttend }: { r: AlertRow; onAttend: (r: AlertRow) => void }) {
  if (r.a.attended)
    return (
      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
        <Check className="size-4" aria-hidden /> {r.items.length > 1 ? "Atendidas" : "Atendida"}
      </span>
    );
  return (
    <Button size="sm" data-atender={r.key} className="bg-signal text-signal-foreground hover:brightness-110" onClick={() => onAttend(r)}>
      Atender
    </Button>
  );
}

export function AlertTable({
  rows,
  onOpen,
  onAttend,
  vacio,
  funcionario = true,
  tipo = false,
  openHint,
}: {
  rows: AlertRow[];
  onOpen?: (r: AlertRow) => void;
  onAttend: (r: AlertRow) => void;
  /** texto del estado vacío */
  vacio: string;
  /** columna Funcionario (officer_ref) */
  funcionario?: boolean;
  /** marca Alerta/Incidente (la bandeja de Incidentes mezcla las dos) */
  tipo?: boolean;
  /** qué pasa al abrir la fila (title) */
  openHint?: string;
}) {
  if (!rows.length)
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>{vacio}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  const abrible = (r: AlertRow) =>
    onOpen
      ? {
          onClick: () => onOpen(r),
          tabIndex: 0,
          title: openHint,
          onKeyDown: (k: KeyboardEvent<HTMLElement>) => k.target === k.currentTarget && (k.key === "Enter" || k.key === " ") && (k.preventDefault(), onOpen(r)),
        }
      : {};
  const foco = onOpen ? "cursor-pointer outline-none hover:bg-muted/50 focus-visible:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring" : "";
  const nota = (r: AlertRow) => r.a.note && <span className="block text-sm break-words whitespace-normal text-muted-foreground">Nota: {r.a.note}</span>;
  return (
    <>
      {/* 390 px: tarjetas apiladas, todo a la vista y "Atender" sin desplazar */}
      <ul className="space-y-2 sm:hidden">
        {rows.map((r) => (
          <li key={r.key} className={`rounded-lg border p-3 text-[15px] ${foco}`} {...abrible(r)}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              <span className="font-mono tabular">{fmtHora(r.a.at)}</span>
              {funcionario && r.officer && <span className="font-mono">{r.officer}</span>}
              {tipo && <Tipo r={r} />}
              <Veces r={r} />
            </div>
            <p className="mt-1 font-medium">{alertTitle(r.a)}</p>
            {nota(r)}
            <div className="mt-3 w-fit" onClick={(e) => e.stopPropagation()}>
              <Estado r={r} onAttend={onAttend} />
            </div>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto rounded-lg border sm:block">
        <Table className="text-[15px]">
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Hora</TableHead>
              {funcionario && <TableHead>Funcionario</TableHead>}
              <TableHead>Qué pasó</TableHead>
              <TableHead>Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.key} className={`h-14 ${foco}`} {...abrible(r)}>
                <TableCell className="font-mono tabular">{fmtHora(r.a.at)}</TableCell>
                {funcionario && <TableCell className="font-mono">{r.officer ?? <span className="text-muted-foreground">—</span>}</TableCell>}
                <TableCell className="whitespace-normal">
                  <span className="flex flex-wrap items-center gap-2">
                    {tipo && <Tipo r={r} />}
                    <span className="font-medium">{alertTitle(r.a)}</span>
                    <Veces r={r} />
                  </span>
                  {nota(r)}
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Estado r={r} onAttend={onAttend} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
