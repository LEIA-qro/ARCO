"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArcoLockup } from "@/components/brand/logo";

const DESTINO = "/pitch/laboratorio/";

// Redirección automática: con `replace`, para que Atrás no rebote aquí.
export function IrAlLaboratorio() {
  const router = useRouter();
  useEffect(() => {
    router.replace(DESTINO);
  }, [router]);

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-6">
      <div className="flex flex-col items-center gap-6 text-center">
        <ArcoLockup className="h-20 w-auto text-brand dark:text-foreground md:h-28" />
        <Link
          href={DESTINO}
          className="rounded-sm text-base font-medium text-foreground underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Abrir las escenas de la presentación
        </Link>
      </div>
    </main>
  );
}
