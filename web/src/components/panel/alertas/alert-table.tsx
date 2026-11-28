"use client";
/**
 * Bandeja de alertas e incidentes y el diálogo para cerrarlos con nota. Lo usan Alertas (Lote A) e
 * Incidentes (Lote B). Contrato congelado: `AlertTable({ items, onOpen?, onAttend })` y
 * `AttendDialog({ a, onClose })`. La nota se guarda solo en la pestaña (`<Desfase id="nota-local">`).
 */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { alertTitle } from "../lib/alerts";
import { fmtHora } from "../lib/hooks";
import { attendAlert, type AlertItem } from "../lib/panel-state";
import { Desfase } from "../shell/desfase";

export function AttendDialog({ a, onClose }: { a: AlertItem | null; onClose: () => void }) {
  const [note, setNote] = useState("");
  return (
    <Dialog open={Boolean(a)} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cerrar la alerta con una nota</DialogTitle>
          <DialogDescription>{a ? alertTitle(a) : ""}</DialogDescription>
        </DialogHeader>
        <Desfase id="nota-local" />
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

export function AlertTable({ items, onOpen, onAttend }: { items: AlertItem[]; onOpen?: (a: AlertItem) => void; onAttend: (a: AlertItem) => void }) {
  if (!items.length)
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>Nada pendiente</EmptyTitle>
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
              <TableCell onClick={(e) => e.stopPropagation()}>
                {a.attended ? (
                  <span className="text-muted-foreground">Atendida</span>
                ) : (
                  <Button size="sm" className="bg-signal text-signal-foreground hover:brightness-110" onClick={() => onAttend(a)}>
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
