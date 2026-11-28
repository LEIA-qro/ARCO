import Link from "next/link";
import { ArcoGlyph } from "@/components/brand/logo";
import { VolverAlAcceso } from "@/components/mis-datos/volver";
import { T } from "@/lib/rastreador/textos";

/**
 * Marco de la superficie del ciudadano: sin el shell del panel, sin barra lateral ni paleta. Lo usa
 * el layout de `/mis-datos` (y el pitch, para montar la página completa dentro del lienzo).
 */
export function MarcoMisDatos({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-[17px] text-foreground selection:bg-signal/35">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-xl items-center gap-3 px-4 sm:px-6">
          {/* el logo lleva a la portada; sin prefetch: la portada precarga fuente y CSS del mapa que aquí no se usan */}
          <Link
            href="/"
            prefetch={false}
            aria-label="ARCO, ir al inicio"
            className="-m-1.5 rounded-md p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ArcoGlyph aria-hidden="true" className="size-8 text-brand dark:text-foreground" />
          </Link>
          <span className="text-[17px] font-semibold tracking-[-0.01em]">{T.marca}</span>
          <VolverAlAcceso />
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">{children}</main>
    </div>
  );
}
