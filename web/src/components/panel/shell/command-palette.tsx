"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "@/components/ui/command";
import { setRole, usePanelState } from "../lib/panel-state";
import { DEMO_NAV, ROLE_ORDER, ROLES } from "../lib/roles";
import { runScene, SCENES } from "../lib/scenes";
import { getPanelStore } from "../lib/source";

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const s = usePanelState();
  const [q, setQ] = useState("");
  const role = ROLES[s.role];
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  const hex = q.trim().toLowerCase();
  const isTx = /^[0-9a-f]{6,32}$/.test(hex);
  const isFolio = /^[A-Z]{3}-\d{4}-/i.test(q.trim());

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Buscar o ir a" description="Vistas, transacciones, folios y escenas de demo">
      <CommandInput placeholder="Vista, tx_id, folio o escena…" value={q} onValueChange={setQ} />
      <CommandList>
        <CommandEmpty>Nada con ese texto.</CommandEmpty>
        {isTx && s.demo && (
          <CommandGroup heading="Transacción">
            <CommandItem value={`tx ${hex}`} onSelect={() => go(`/panel/red?tx=${hex}`)}>
              Abrir la transacción <span className="font-mono">{hex.slice(0, 12)}…</span> en la red
            </CommandItem>
          </CommandGroup>
        )}
        {isFolio && (
          <CommandGroup heading="Folio">
            <CommandItem value={`folio ${q}`} onSelect={() => go(`/panel/tramites`)}>
              Buscar el folio <span className="font-mono">{q.trim()}</span> en Mis trámites
            </CommandItem>
          </CommandGroup>
        )}
        <CommandGroup heading={`Vistas de ${role.nombre}`}>
          {role.nav.map((n) => (
            <CommandItem key={n.href} value={n.label} onSelect={() => go(n.href)}>
              <n.icon /> {n.label}
            </CommandItem>
          ))}
        </CommandGroup>
        {s.demo && (
          <>
            <CommandGroup heading="Modo demo">
              {DEMO_NAV.map((n) => (
                <CommandItem key={n.href} value={n.label} onSelect={() => go(n.href)}>
                  <n.icon /> {n.label}
                </CommandItem>
              ))}
              {ROLE_ORDER.filter((r) => r !== s.role).map((r) => (
                <CommandItem
                  key={r}
                  value={`Entrar como ${ROLES[r].nombre}`}
                  onSelect={() => {
                    setRole(r);
                    go(ROLES[r].home);
                  }}
                >
                  Entrar como {ROLES[r].nombre}
                </CommandItem>
              ))}
            </CommandGroup>
            {getPanelStore().source === "mock" && (
              <CommandGroup heading="Escenas para preguntas y respuestas">
                {SCENES.map((sc) => (
                  <CommandItem
                    key={sc.id}
                    value={`Escena ${sc.label}`}
                    onSelect={() => {
                      runScene(sc.id);
                      onOpenChange(false);
                    }}
                  >
                    Escena: {sc.label}
                    <CommandShortcut className="max-w-48 truncate">{sc.hint}</CommandShortcut>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
