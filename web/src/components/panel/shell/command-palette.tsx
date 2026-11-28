"use client";
/**
 * ⌘K: las vistas del rol (las de su menú y, en demo, las del grupo Demo), saltar a una transacción
 * o a un folio si el rol tiene dónde verlos, y las escenas de simulación solo en el escenario y en
 * Ataques. En Ataques no salen las de la operadora (CEA no responde, límite…): solo "Restablecer".
 */
import { defaultFilter } from "cmdk";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { menuDe, menuDemo, normalizarRuta } from "@/lib/permisos/derivar";
import { useSesion } from "@/lib/sesion/sesion";
import { runScene, SCENES } from "../lib/scenes";
import { getPanelStore } from "../lib/source";

const CON_ESCENAS = new Set(["/panel/demo", "/panel/ataques"]);

/** Sin acentos ni mayúsculas, sin espacios a los lados: "bitacora " encuentra "Bitácora". */
const llano = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const filtro = (value: string, search: string, keywords?: string[]) => defaultFilter(llano(value), llano(search), keywords?.map(llano));

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const router = useRouter();
  const pathname = normalizarRuta(usePathname());
  const sesion = useSesion();
  const [q, setQ] = useState("");
  // cada vez que se abre empieza vacía (el componente no se desmonta al cerrarse)
  const [abierta, setAbierta] = useState(open);
  if (open !== abierta) {
    setAbierta(open);
    if (open) setQ("");
  }
  if (!sesion) return null;
  const menu = menuDe(sesion.rol);
  const demo = menuDemo(sesion);
  const tiene = (ruta: string) => menu.some((v) => v.ruta === ruta);
  const go = (href: string) => {
    onOpenChange(false);
    router.push(href);
  };
  const hex = q.trim().toLowerCase();
  const folio = q.trim().toUpperCase();
  const isTx = /^[0-9a-f]{6,32}$/.test(hex);
  // también un folio a medias ("SEJ-2026"): Mis trámites filtra por lo que contiene
  const isFolio = /^[A-Z]{3}-\d{4}(-|$)/.test(folio);
  // dónde se ve una transacción: la bitácora (DPO, Ciberseguridad) o los eventos (Admin)
  const txHref = tiene("/panel/bitacora") ? `/panel/bitacora?q=${hex}` : tiene("/panel/eventos") ? `/panel/eventos?tx=${hex}` : null;
  const escenas = CON_ESCENAS.has(pathname) && getPanelStore().source === "mock" ? SCENES.filter((sc) => pathname !== "/panel/ataques" || !sc.operador) : [];
  const busca = ["Vistas", txHref && "transacciones", tiene("/panel/tramites") && "folios"].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " y $1");

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title="Buscar o ir a" description={busca}>
      {/* CommandDialog no trae el <Command filter={filtro}> raíz: sin él cmdk no tiene store y truena al montar */}
      <Command filter={filtro}>
        <CommandInput placeholder={txHref ? "Vista o tx_id…" : tiene("/panel/tramites") ? "Vista o folio…" : "Vista…"} value={q} onValueChange={setQ} />
        <CommandList>
          <CommandEmpty>Nada con ese texto.</CommandEmpty>
          {isTx && txHref && (
            <CommandGroup heading="Transacción">
              <CommandItem value={`tx ${hex}`} onSelect={() => go(txHref)}>
                Transacción <span className="font-mono">{hex.length > 12 ? `${hex.slice(0, 12)}…` : hex}</span>
              </CommandItem>
            </CommandGroup>
          )}
          {isFolio && tiene("/panel/tramites") && (
            <CommandGroup heading="Folio">
              <CommandItem value={`folio ${folio}`} onSelect={() => go(`/panel/tramites?folio=${encodeURIComponent(folio)}`)}>
                Folio <span className="font-mono">{folio}</span> en Mis trámites
              </CommandItem>
            </CommandGroup>
          )}
          {menu.length > 0 && (
            <CommandGroup heading="Vistas">
              {menu.map((v) => (
                <CommandItem key={v.ruta} value={v.titulo} onSelect={() => go(v.ruta)}>
                  <v.icono /> {v.titulo}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {demo.length > 0 && (
            <CommandGroup heading="Demo">
              {demo.map((v) => (
                <CommandItem key={v.ruta} value={v.titulo} onSelect={() => go(v.ruta)}>
                  <v.icono /> {v.titulo}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {escenas.length > 0 && (
            <CommandGroup heading="Escenas">
              {escenas.map((sc) => (
                <CommandItem
                  key={sc.id}
                  value={`Escena ${sc.label}`}
                  onSelect={() => {
                    runScene(sc.id);
                    onOpenChange(false);
                  }}
                >
                  {sc.label}
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
