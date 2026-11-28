import type { Metadata } from "next";
import Link from "next/link";
import { ArcoLockup } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Presentación · ARCO",
  description: "La presentación de ARCO está en preparación.",
};

// Marcador: el pitch (escenas y beats) se construye aparte.
export default function PitchPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="flex flex-col items-center gap-6 text-center">
        <ArcoLockup className="h-20 w-auto text-brand dark:text-foreground md:h-28" />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">Presentación en preparación</h1>
        <Link
          href="/"
          className="rounded-sm text-base font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Volver al inicio
        </Link>
      </div>
    </main>
  );
}
