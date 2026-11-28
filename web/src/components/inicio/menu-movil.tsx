"use client";
import Link from "next/link";
import { Menu } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

/** Los enlaces que la cabecera esconde en pantallas angostas (#94). Mismo orden que en escritorio. */
export const ENLACES_MOVIL = [
  { href: "/faq/", texto: "FAQ" },
  { href: "/pitch/", texto: "Presentación" },
  { href: "/mis-datos/", texto: "¿Quién consultó mis datos?" },
] as const;

/** Menú de la cabecera de la landing por debajo de `sm` (640 px), donde los enlaces no caben. */
export function MenuMovil() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menú"
        className="inline-flex size-11 items-center justify-center rounded-md text-foreground/80 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:hidden"
      >
        <Menu className="size-5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        {ENLACES_MOVIL.map((e) => (
          <DropdownMenuItem key={e.href} render={<Link href={e.href} />} className="h-11 text-base">
            {e.texto}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
