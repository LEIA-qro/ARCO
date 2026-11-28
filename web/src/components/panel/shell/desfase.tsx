import { cn } from "@/lib/utils";
import { DESFASES } from "@/lib/permisos/matriz";
import type { DesfaseId } from "@/lib/permisos/tipos";

/**
 * Rótulo de desfase (ESPEC §2.6): donde el backend no hace lo que pide la matriz, la UI lo dice en
 * una línea gris con borde izquierdo. Sin icono y sin tooltip. El texto sale de `DESFASES`.
 */
export function Desfase({ id, className }: { id: DesfaseId; className?: string }) {
  return (
    <p data-desfase={id} className={cn("border-l-2 border-border pl-3 text-sm leading-snug text-muted-foreground", className)}>
      {DESFASES[id].texto}
    </p>
  );
}
