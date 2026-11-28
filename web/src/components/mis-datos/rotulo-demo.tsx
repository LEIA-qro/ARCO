import { Info } from "lucide-react";
import { cn } from "cn";
import { T } from "@/lib/rastreador/textos";

/** Rótulo honesto: el servicio aún no está conectado (issue #26). Discreto, sin alarma. */
export function RotuloDemo({ className }: { className?: string }) {
  return (
    <p className={cn("flex items-start gap-2 text-sm leading-snug text-muted-foreground", className)}>
      <Info className="mt-px size-4 shrink-0 text-signal-ink" aria-hidden="true" />
      <span>{T.demo}</span>
    </p>
  );
}
