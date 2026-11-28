import Link from "next/link";
import { ArcoLockup } from "@/components/brand/logo";

const ENLACE =
  "rounded-sm text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** Pie de la landing. `atribucion` es la fuente del mapa (INEGI) y debe quedar visible. */
export function Pie({ atribucion }: { atribucion: string }) {
  return (
    <footer className="w-full bg-background">
      <div className="mx-auto flex max-w-[120rem] flex-col gap-6 px-4 py-10 md:flex-row md:items-end md:justify-between md:px-8 md:py-12">
        <div className="flex flex-col gap-3">
          <ArcoLockup className="h-8 w-auto self-start text-brand dark:text-foreground" />
          <p className="text-sm text-muted-foreground md:text-base">
            Equipo Overfitters · Hackathon Querétaro Digital 2026
          </p>
          <p className="text-sm text-muted-foreground md:text-base">Simulación con datos sintéticos.</p>
        </div>
        <div className="flex flex-col gap-3 md:items-end">
          <nav aria-label="Pie" className="flex flex-wrap gap-x-6 gap-y-2 text-sm md:text-base">
            <Link href="/acceso/" className={ENLACE}>Entrar</Link>
            <Link href="/pitch/" className={ENLACE}>Presentación</Link>
            <Link href="/mis-datos/" className={ENLACE}>¿Quién consultó mis datos?</Link>
          </nav>
          <p className="text-sm text-muted-foreground md:text-base">{atribucion}</p>
        </div>
      </div>
    </footer>
  );
}
